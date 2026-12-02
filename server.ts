import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { omsEventBus } from "./server/events/OMSEventBus.ts";
import {
  attachBrokerToHttpServer,
  createStandaloneWsServer,
  RealtimeBroker,
} from "./server/realtimeServer.ts";
import { TikTokLiveService } from "./server/tiktok/TikTokConnector.ts";
import { normalizeGiftEvent } from "./server/tiktok/TikTokEventNormalizer.ts";
import type { OMSGiftEvent } from "./src/types/tiktok.ts";

// Load .env.local first if present, then .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envLocalPath = path.resolve(__dirname, ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config();

const MAX_RECENT_GIFT_EVENTS = 20;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;
  const wsPort = Number(process.env.VITE_WS_PORT) || 3001;
  const wsHost = process.env.WS_HOST || "127.0.0.1";
  const tikTokEnabled = process.env.TIKTOK_CONNECTOR_ENABLED !== "false";

  // Single shared RealtimeBroker serving both /ws on port 3000 and standalone WS port 3001
  const broker = new RealtimeBroker();
  attachBrokerToHttpServer(broker, httpServer, "/ws");
  createStandaloneWsServer(broker, wsPort, wsHost);

  // Stage 1: TikTok Connector -> OMSEventNormalizer -> OMSEventBus -> Logger & Dashboard ONLY (not Overlays)
  const tikTokService = new TikTokLiveService(omsEventBus, tikTokEnabled);
  const recentGiftEvents: OMSGiftEvent[] = [];

  tikTokService.onStatusChange((state) => {
    broker.broadcastTikTokStatus(state);
  });

  omsEventBus.on("gift", (event) => {
    recentGiftEvents.unshift(event);
    if (recentGiftEvents.length > MAX_RECENT_GIFT_EVENTS) {
      recentGiftEvents.length = MAX_RECENT_GIFT_EVENTS;
    }

    const timeLabel = new Date(event.timestamp).toLocaleTimeString("en-GB", {
      hour12: false,
    });
    console.log(
      [
        `[TIKTOK GIFT] (${timeLabel}) [${event.source}]`,
        `User: @${event.username}`,
        `Gift: ${event.giftName}`,
        `Quantity: ${event.quantity}`,
      ].join("\n")
    );

    broker.broadcastDashboardEvent(event);
  });

  // Local API routes for TikTok LIVE Connector management & Test Gift
  app.get("/api/tiktok/status", (_req, res) => {
    res.json({
      state: tikTokService.getState(),
      recentEvents: recentGiftEvents,
    });
  });

  app.post("/api/tiktok/connect", async (req, res) => {
    const rawUsername =
      req.body && typeof req.body.username === "string"
        ? req.body.username
        : "";
    if (!rawUsername.trim() || rawUsername.length > 64) {
      res.status(400).json({
        error: "Please enter a valid TikTok username.",
        state: tikTokService.getState(),
      });
      return;
    }

    const state = await tikTokService.connect(rawUsername);
    res.json({ state });
  });

  app.post("/api/tiktok/disconnect", async (_req, res) => {
    const state = await tikTokService.disconnect();
    res.json({ state });
  });

  app.post("/api/tiktok/test-gift", (req, res) => {
    const rawUser =
      req.body && typeof req.body.username === "string" && req.body.username.trim()
        ? req.body.username.trim().slice(0, 32)
        : "TestUser";
    const rawGift =
      req.body && typeof req.body.giftName === "string" && req.body.giftName.trim()
        ? req.body.giftName.trim().slice(0, 40)
        : "Rose";
    const rawQty =
      req.body &&
      typeof req.body.quantity === "number" &&
      Number.isFinite(req.body.quantity) &&
      req.body.quantity > 0
        ? Math.min(999, Math.round(req.body.quantity))
        : 1;

    const testEvent = normalizeGiftEvent(
      {
        uniqueId: rawUser,
        giftName: rawGift,
        quantity: rawQty,
      },
      "test"
    );

    omsEventBus.emit(testEvent);
    res.json({
      event: testEvent,
      state: tikTokService.getState(),
    });
  });

  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true" ? { server: httpServer } : false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(
      `[Oh My Stream] App server listening on http://localhost:${port} (http://oms.local:${port})`
    );
  });
}

startServer().catch((err) => {
  console.error("[Oh My Stream] Failed to start server:", err);
  process.exit(1);
});
