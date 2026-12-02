import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  attachBrokerToHttpServer,
  createStandaloneWsServer,
  RealtimeBroker,
} from "./server/realtimeServer.ts";

// Load .env.local first if present, then .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envLocalPath = path.resolve(__dirname, ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;
  const wsPort = Number(process.env.VITE_WS_PORT) || 3001;
  const wsHost = process.env.WS_HOST || "127.0.0.1";

  // Single shared RealtimeBroker serving both /ws on port 3000 and standalone WS port 3001
  const broker = new RealtimeBroker();
  attachBrokerToHttpServer(broker, httpServer, "/ws");
  createStandaloneWsServer(broker, wsPort, wsHost);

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
