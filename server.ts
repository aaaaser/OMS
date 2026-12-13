import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { WebSocketServer } from "ws";
import {
  loadOmsConfig,
  resolveAppRoot,
  saveOmsConfigPatch,
} from "./server/config/omsConfig.ts";
import { registerAlertEngine } from "./server/events/AlertEngine.ts";
import { omsEventBus } from "./server/events/OMSEventBus.ts";
import {
  attachBrokerToHttpServer,
  createStandaloneWsServer,
  isAllowedLocalOrigin,
  RealtimeBroker,
} from "./server/realtimeServer.ts";
import {
  SongRequestError,
  SongRequestManager,
} from "./server/songRequest/SongRequestManager.ts";
import { OmsWorkspaceStore } from "./server/storage/workspaceStore.ts";
import { OmsStyleManager } from "./server/styles/styleManager.ts";
import { TikTokLiveService } from "./server/tiktok/TikTokConnector.ts";
import {
  normalizeCommentEvent,
  normalizeFollowEvent,
  normalizeGiftEvent,
  normalizeLikeEvent,
  normalizeShareEvent,
  normalizeSubscribeEvent,
} from "./server/tiktok/TikTokEventNormalizer.ts";
import { OmsFileLogger } from "./server/utils/logger.ts";
import {
  startVirtualHostProxy,
  type VirtualHostHandle,
} from "./server/vhost/virtualHostServer.ts";
import type {
  OMSCommentEvent,
  OMSEvent,
  OMSEventType,
  OMSGiftEvent,
} from "./src/types/tiktok.ts";
import {
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_SECTION_KEYS,
  type WorkspaceSectionKey,
} from "./src/types/workspace.ts";

const appRoot = resolveAppRoot(import.meta.url);
const envLocalPath = path.resolve(appRoot, ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path.resolve(appRoot, ".env") });

const MAX_RECENT_GIFT_EVENTS = 20;

function listenWithFallback(
  server: http.Server,
  host: string,
  startPort: number,
  maxAttempts: number
): Promise<number> {
  return new Promise((resolve, reject) => {
    let attempt = 0;

    const tryPort = (candidatePort: number) => {
      const onError = (err: NodeJS.ErrnoException) => {
        server.off("listening", onListening);
        if (err.code === "EADDRINUSE" && attempt + 1 < maxAttempts) {
          attempt += 1;
          tryPort(candidatePort + 1);
          return;
        }
        reject(err);
      };

      const onListening = () => {
        server.off("error", onError);
        const addr = server.address();
        const bound =
          addr && typeof addr === "object" ? addr.port : candidatePort;
        resolve(bound);
      };

      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(candidatePort, host);
    };

    tryPort(startPort);
  });
}

async function startServer() {
  const config = loadOmsConfig(appRoot);
  const logger = new OmsFileLogger(appRoot);
  logger.init();

  const workspaceStore = new OmsWorkspaceStore(appRoot);
  logger.info(
    `[WORKSPACE] Persistent storage initialized at: ${workspaceStore.paths.workspaceDir}`
  );

  const styleManager = new OmsStyleManager(
    appRoot,
    workspaceStore.paths.stylesDir
  );
  styleManager.ensureDirectories();

  const songRequestManager = new SongRequestManager(appRoot);
  logger.info(
    `[SONG REQUEST] Local JSON storage ready at: ${songRequestManager.store.songRequestDir}`
  );

  const extraAllowedOrigins = process.env.APP_URL ? [process.env.APP_URL] : [];
  const runtimeFilePath = path.join(appRoot, "logs", "oms.runtime.json");

  const app = express();
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");

    const origin = req.headers.origin;
    const allowedOrigin = isAllowedLocalOrigin(origin, extraAllowedOrigins);

    if (origin && allowedOrigin) {
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
      );
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }

    if (req.method === "OPTIONS") {
      res.status(allowedOrigin ? 204 : 403).end();
      return;
    }

    if (
      req.path.startsWith("/api/") &&
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
      origin &&
      !allowedOrigin
    ) {
      res.status(403).json({
        error: "Cross-origin state-changing API requests are not permitted.",
      });
      return;
    }

    next();
  });

  // Styles & Workspace APIs handle rich workspace snapshots / media packages
  app.use("/api/styles", express.json({ limit: "2500kb" }));
  app.use("/api/workspace", express.json({ limit: "2048kb" }));
  app.use(express.json({ limit: "32kb" }));

  const httpServer = http.createServer(app);
  const tikTokEnabled = process.env.TIKTOK_CONNECTOR_ENABLED !== "false";

  // Single shared RealtimeBroker serving same-origin /ws (and standalone WS port in dev)
  const broker = new RealtimeBroker();
  broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages());
  const wss = attachBrokerToHttpServer(
    broker,
    httpServer,
    "/ws",
    extraAllowedOrigins
  );
  let standaloneWss: WebSocketServer | null = null;
  if (config.mode === "development" && !config.isCloudRuntime) {
    standaloneWss = createStandaloneWsServer(
      broker,
      config.wsPort,
      config.wsHost,
      extraAllowedOrigins
    );
  }

  // Register AlertEngine once so TikTok LIVE & test events flow to matching WebSocket overlays
  // Song Request chat commands (!sr ...) are suppressed from regular Comment Alert overlays
  const unsubAlertEngine = registerAlertEngine(omsEventBus, broker, {
    shouldSuppressComment: (event) =>
      event.type === "comment" &&
      songRequestManager.isSongRequestCommand(event.comment),
  });

  broker.seedSongRequestState(
    songRequestManager.getSnapshot(),
    songRequestManager.getOverlaySnapshot(),
    false
  );
  const unsubSongRequestBroadcast = songRequestManager.subscribe((snapshot) => {
    broker.seedSongRequestState(
      snapshot,
      songRequestManager.getOverlaySnapshot(),
      true
    );
  });

  const unsubSongRequestComments = omsEventBus.on<OMSCommentEvent>(
    "comment",
    (event) => {
      if (event.type !== "comment") return;
      if (!songRequestManager.isSongRequestCommand(event.comment)) return;
      const result = songRequestManager.handleLiveCommentCommand(event);
      if (result.accepted && result.item) {
        logger.info(
          `[SONG REQUEST] Queued "${result.item.title}" requested by @${result.item.requesterUsername}`
        );
      } else if (result.reason) {
        logger.info(
          `[SONG REQUEST] Rejected command from @${event.username}: ${result.reason}`
        );
      }
    }
  );

  const tikTokService = new TikTokLiveService(omsEventBus, tikTokEnabled);
  const recentGiftEvents: OMSGiftEvent[] = [];
  let boundPort = config.port;
  let vhostHandle: VirtualHostHandle | null = null;
  let previousTikTokStatus = tikTokService.getStatus();

  tikTokService.onStatusChange((state) => {
    broker.broadcastTikTokStatus(state);
    if (
      (previousTikTokStatus === "LIVE" || previousTikTokStatus === "Connected") &&
      state.status === "Offline"
    ) {
      songRequestManager.handleStreamEnded();
    }
    previousTikTokStatus = state.status;
  });

  const unsubGiftLog = omsEventBus.on<OMSGiftEvent>("gift", (event) => {
    if (event.type !== "gift") return;
    recentGiftEvents.unshift(event);
    if (recentGiftEvents.length > MAX_RECENT_GIFT_EVENTS) {
      recentGiftEvents.length = MAX_RECENT_GIFT_EVENTS;
    }

    const timeLabel = new Date(event.timestamp).toLocaleTimeString("en-GB", {
      hour12: false,
    });
    logger.info(
      `[TIKTOK GIFT] (${timeLabel}) [${event.source}] User: @${event.username} | Gift: ${event.giftName} x${event.quantity}`
    );

    broker.broadcastDashboardEvent(event);
  });

  // Health & Local Server Configuration Routes
  app.get("/health", (_req, res) => {
    const primaryUrl = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
    res.json({
      status: "ok",
      app: "Oh My Stream",
      version: "0.1.0",
      mode: config.mode,
      host: config.host,
      port: boundPort,
      url: primaryUrl,
      virtualHost: vhostHandle
        ? {
            enabled: true,
            active: true,
            hostname: vhostHandle.hostname,
            port: vhostHandle.port,
            url: vhostHandle.url,
            boundHosts: vhostHandle.boundHosts,
          }
        : {
            enabled: config.virtualHost.enabled,
            active: false,
            hostname: "oms.local",
            port: boundPort,
            url: primaryUrl,
          },
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/config", (_req, res) => {
    const latest = loadOmsConfig(appRoot);
    const primaryUrl = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
    res.json({
      config: {
        host: latest.host,
        port: latest.port,
        autoOpenBrowser: latest.autoOpenBrowser,
        allowLan: latest.allowLan,
        virtualHost: latest.virtualHost,
      },
      activePort: boundPort,
      virtualHostUrl: primaryUrl,
      mode: latest.mode,
      logPath: "logs/oms.log",
    });
  });

  app.patch("/api/config", (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (
      body.port !== undefined &&
      (typeof body.port !== "number" ||
        !Number.isInteger(body.port) ||
        body.port < 1024 ||
        body.port > 65535)
    ) {
      res.status(400).json({
        error: "Port must be an integer between 1024 and 65535.",
      });
      return;
    }

    const updated = saveOmsConfigPatch(appRoot, {
      ...(typeof body.port === "number" ? { port: body.port } : {}),
      ...(typeof body.autoOpenBrowser === "boolean"
        ? { autoOpenBrowser: body.autoOpenBrowser }
        : {}),
      ...(typeof body.allowLan === "boolean"
        ? { allowLan: body.allowLan }
        : {}),
      ...(typeof body.host === "string" ? { host: body.host } : {}),
    });

    logger.info(
      `Updated local server configuration: port=${updated.port}, autoOpenBrowser=${updated.autoOpenBrowser}`
    );

    res.json({
      config: updated,
      activePort: boundPort,
      restartRequired: updated.port !== boundPort,
    });
  });

  // Persistent Workspace & Auto-Save Routes
  const validSectionSet = new Set<string>(WORKSPACE_SECTION_KEYS);

  app.get("/api/workspace", (_req, res) => {
    res.json(workspaceStore.getHydrationPayload());
  });

  app.get("/api/workspace/overlay/:id", (req, res) => {
    const resolved = workspaceStore.resolveOverlayForRenderer(req.params.id);
    if (!resolved.instance && !resolved.alertFallback) {
      res.status(404).json({ error: "Overlay instance not found." });
      return;
    }
    res.json(resolved);
  });

  app.put("/api/workspace/section/:section", (req, res) => {
    const section = req.params.section;
    if (!validSectionSet.has(section)) {
      res.status(400).json({ error: `Unknown workspace section: ${section}` });
      return;
    }
    try {
      const payload =
        req.body && typeof req.body === "object" && "data" in req.body
          ? (req.body as Record<string, unknown>).data
          : req.body;
      workspaceStore.updateSection(section as WorkspaceSectionKey, payload);
      if (section === "overlay-settings" || section === "alert-settings") {
        broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      }
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : "Failed to persist workspace section.",
      });
    }
  });

  app.post("/api/workspace/flush", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const sections =
        body.sections && typeof body.sections === "object"
          ? body.sections
          : body;
      workspaceStore.flushBatch(sections);

      if (Array.isArray(body.clearDraftKeys)) {
        for (const key of body.clearDraftKeys) {
          if (typeof key === "string" && key.trim()) {
            workspaceStore.clearDraft(key);
          }
        }
      }

      broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : "Failed to flush workspace batch.",
      });
    }
  });

  app.put("/api/workspace/draft/:editorKey", (req, res) => {
    try {
      const payload =
        req.body && typeof req.body === "object" && "payload" in req.body
          ? (req.body as Record<string, unknown>).payload
          : req.body;
      const entry = workspaceStore.saveDraft(req.params.editorKey, payload);
      res.json({ draft: entry });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to save editor draft.",
      });
    }
  });

  app.delete("/api/workspace/draft/:editorKey", (req, res) => {
    workspaceStore.clearDraft(req.params.editorKey);
    res.json({ cleared: true });
  });

  app.get("/api/workspace/backups", (_req, res) => {
    res.json({
      backups: workspaceStore.listBackups(),
      userDataDir: workspaceStore.paths.userDataDir,
    });
  });

  app.post("/api/workspace/backups", (_req, res) => {
    try {
      const backup = workspaceStore.createBackup("manual");
      logger.info(`[WORKSPACE] Created manual backup: ${backup.filename}`);
      res.status(201).json({
        backup,
        backups: workspaceStore.listBackups(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unable to create backup.",
      });
    }
  });

  app.post("/api/workspace/restore", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (typeof body.backupId === "string" && body.backupId.trim()) {
        workspaceStore.restoreBackupById(body.backupId.trim());
      } else if (body.snapshot && typeof body.snapshot === "object") {
        workspaceStore.restoreFromSnapshotPayload(body.snapshot);
      } else {
        res.status(400).json({
          error: "Provide either backupId or snapshot object to restore.",
        });
        return;
      }

      broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      logger.info("[WORKSPACE] Restored workspace snapshot from backup.");
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : "Failed to restore workspace backup.",
      });
    }
  });

  app.get("/api/workspace/export", (_req, res) => {
    const snapshot = workspaceStore.getSnapshot();
    const envelope = {
      format: "oms-workspace-backup/1.0",
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      workspace: snapshot,
    };
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="oms-workspace-backup-${stamp}.json"`
    );
    res.send(JSON.stringify(envelope, null, 2));
  });

  // .omsstyle Local Management Routes
  app.get("/api/styles", (_req, res) => {
    res.json(styleManager.listAll());
  });

  app.post("/api/styles/custom", (req, res) => {
    try {
      const saved = styleManager.saveCustomStyle(req.body);
      logger.info(`Saved custom .omsstyle: ${saved.package.manifest.id}`);
      res.status(201).json({ style: saved });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : "Invalid .omsstyle package.",
      });
    }
  });

  app.post("/api/styles/import", (req, res) => {
    try {
      const imported = styleManager.importStyle(req.body);
      logger.info(`Imported .omsstyle package: ${imported.package.manifest.id}`);
      res.status(201).json({ style: imported });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : "Unable to import .omsstyle file.",
      });
    }
  });

  app.get("/api/styles/export/:id", (req, res) => {
    const pkg = styleManager.exportStyleById(req.params.id);
    if (!pkg) {
      res.status(404).json({ error: "Style package not found." });
      return;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${pkg.manifest.id}.omsstyle"`
    );
    res.send(JSON.stringify(pkg, null, 2));
  });

  app.delete("/api/styles/:bucket/:id", (req, res) => {
    const bucket = req.params.bucket;
    if (bucket !== "custom" && bucket !== "imported") {
      res.status(400).json({ error: "Only custom or imported styles can be deleted." });
      return;
    }
    try {
      const removed = styleManager.deleteStyle(bucket, req.params.id);
      if (!removed) {
        res.status(404).json({ error: "Style package not found." });
        return;
      }
      logger.info(`Deleted ${bucket} .omsstyle: ${req.params.id}`);
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid delete request.",
      });
    }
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

    workspaceStore.setLastTikTokUsername(rawUsername);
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

  app.post("/api/tiktok/test-event", (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawType = typeof body.type === "string" ? body.type.trim() : "";
    const validTypes: OMSEventType[] = [
      "follow",
      "comment",
      "gift",
      "like",
      "share",
      "subscribe",
    ];
    if (!validTypes.includes(rawType as OMSEventType)) {
      res.status(400).json({ error: "Invalid test event type." });
      return;
    }

    const eventType = rawType as OMSEventType;
    const overlayId =
      typeof body.overlayId === "string" && body.overlayId.trim()
        ? body.overlayId.trim().slice(0, 80)
        : undefined;
    const rawUser =
      typeof body.username === "string" && body.username.trim()
        ? body.username.trim().slice(0, 32)
        : "TestUser";

    let testEvent: OMSEvent | null = null;
    switch (eventType) {
      case "gift": {
        const giftName =
          typeof body.giftName === "string" && body.giftName.trim()
            ? body.giftName.trim().slice(0, 40)
            : "Rose";
        const quantity =
          typeof body.quantity === "number" &&
          Number.isFinite(body.quantity) &&
          body.quantity > 0
            ? Math.min(999, Math.round(body.quantity))
            : 1;
        testEvent = normalizeGiftEvent(
          { uniqueId: rawUser, giftName, quantity },
          "test",
          overlayId
        );
        break;
      }
      case "comment": {
        const comment =
          typeof body.comment === "string" && body.comment.trim()
            ? body.comment.trim().slice(0, 240)
            : "Mantap stream-nya!";
        testEvent = normalizeCommentEvent(
          { uniqueId: rawUser, comment },
          "test",
          overlayId
        );
        break;
      }
      case "follow":
        testEvent = normalizeFollowEvent(
          { uniqueId: rawUser },
          "test",
          overlayId
        );
        break;
      case "like": {
        const count =
          typeof body.count === "number" &&
          Number.isFinite(body.count) &&
          body.count > 0
            ? Math.min(9999, Math.round(body.count))
            : 25;
        testEvent = normalizeLikeEvent(
          { uniqueId: rawUser, count },
          "test",
          overlayId
        );
        break;
      }
      case "share":
        testEvent = normalizeShareEvent(
          { uniqueId: rawUser },
          "test",
          overlayId
        );
        break;
      case "subscribe": {
        const subMonth =
          typeof body.subMonth === "number" &&
          Number.isFinite(body.subMonth) &&
          body.subMonth > 0
            ? Math.min(120, Math.round(body.subMonth))
            : 1;
        testEvent = normalizeSubscribeEvent(
          { uniqueId: rawUser, subMonth },
          "test",
          overlayId
        );
        break;
      }
    }

    if (!testEvent) {
      res.status(400).json({ error: "Unable to create test event." });
      return;
    }

    omsEventBus.emit(testEvent);
    res.json({
      event: testEvent,
      state: tikTokService.getState(),
    });
  });

  // Song Request System Routes (Local JSON storage, YouTube oEmbed + IFrame)
  const handleSongRequestError = (res: express.Response, err: unknown) => {
    if (err instanceof SongRequestError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan pada sistem Song Request.",
    });
  };

  app.get("/api/song-request", (_req, res) => {
    res.json(songRequestManager.getSnapshot());
  });

  app.post("/api/song-request/playlist/resolve", async (req, res) => {
    try {
      const youtubeUrl =
        req.body && typeof req.body.youtubeUrl === "string"
          ? req.body.youtubeUrl
          : "";
      const preview = await songRequestManager.resolveYouTubeUrlPreview(youtubeUrl);
      res.json({ preview });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/playlist", async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const song = await songRequestManager.addSongToPlaylist({
        youtubeUrl: typeof body.youtubeUrl === "string" ? body.youtubeUrl : "",
        title: typeof body.title === "string" ? body.title : undefined,
        channel: typeof body.channel === "string" ? body.channel : undefined,
        durationSeconds:
          typeof body.durationSeconds === "number" ? body.durationSeconds : undefined,
      });
      logger.info(`[SONG REQUEST] Added playlist song: "${song.title}" (${song.videoId})`);
      res.status(201).json({
        song,
        snapshot: songRequestManager.getSnapshot(),
      });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.put("/api/song-request/playlist/reorder", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const orderedIds = Array.isArray(body.orderedIds)
        ? body.orderedIds.filter((id): id is string => typeof id === "string")
        : [];
      songRequestManager.reorderPlaylist(orderedIds);
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.patch("/api/song-request/playlist/:id", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const song = songRequestManager.updatePlaylistSong(req.params.id, {
        title: typeof body.title === "string" ? body.title : undefined,
        channel: typeof body.channel === "string" ? body.channel : undefined,
      });
      res.json({ song, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.delete("/api/song-request/playlist/:id", (req, res) => {
    try {
      songRequestManager.deletePlaylistSong(req.params.id);
      res.json({ deleted: true, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const songId = typeof body.songId === "string" ? body.songId.trim() : "";
      const requester =
        typeof body.requesterUsername === "string" && body.requesterUsername.trim()
          ? body.requesterUsername
          : "Host";
      const item = songRequestManager.enqueueLibrarySong(songId, requester, "host");
      res.status(201).json({ item, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue/play-next", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const requestId =
        typeof body.requestId === "string" && body.requestId.trim()
          ? body.requestId.trim()
          : undefined;
      const shuffle =
        typeof body.shuffleMode === "boolean" ? body.shuffleMode : undefined;
      const current = songRequestManager.playNext(requestId, { shuffle });
      res.json({ currentSong: current, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.put("/api/song-request/queue/reorder", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const orderedIds = Array.isArray(body.orderedIds)
        ? body.orderedIds.filter((id): id is string => typeof id === "string")
        : [];
      songRequestManager.reorderQueue(orderedIds);
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue/clear", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      songRequestManager.clearQueue({
        includeCurrent: body.includeCurrent === true,
      });
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue/:requestId/approve", (req, res) => {
    try {
      const item = songRequestManager.approveRequest(req.params.requestId);
      res.json({ item, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue/:requestId/skip", (req, res) => {
    try {
      songRequestManager.skipRequest(req.params.requestId);
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/queue/:requestId/reject", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const reason =
        typeof body.reason === "string" && body.reason.trim()
          ? body.reason.trim()
          : undefined;
      songRequestManager.rejectRequest(req.params.requestId, reason);
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.delete("/api/song-request/queue/:requestId", (req, res) => {
    try {
      songRequestManager.removeQueueItem(req.params.requestId);
      res.json({ deleted: true, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.delete("/api/song-request/history", (_req, res) => {
    try {
      songRequestManager.clearHistory();
      res.json({ cleared: true, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.put("/api/song-request/settings", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const settings = songRequestManager.updateSettings(body);
      res.json({ settings, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.delete("/api/song-request/unmatched/:id", (req, res) => {
    try {
      songRequestManager.dismissUnmatchedRequest(req.params.id);
      res.json({ snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/test-command", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const username =
        typeof body.username === "string" && body.username.trim()
          ? body.username.trim().slice(0, 40)
          : "TestViewer";
      const comment =
        typeof body.comment === "string" ? body.comment.trim().slice(0, 240) : "";
      if (!comment) {
        res.status(400).json({ error: "Komentar uji tidak boleh kosong." });
        return;
      }
      const event = normalizeCommentEvent(
        { uniqueId: username, comment },
        "test"
      );
      if (!event) {
        res.status(400).json({ error: "Komentar uji tidak valid." });
        return;
      }
      omsEventBus.emit(event);
      res.json({
        event,
        snapshot: songRequestManager.getSnapshot(),
      });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/player/state", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const repeatMode =
        body.repeatMode === "one" ||
        body.repeatMode === "all" ||
        body.repeatMode === "off"
          ? body.repeatMode
          : undefined;
      const playerState = songRequestManager.reportPlayerState({
        requestId:
          typeof body.requestId === "string" ? body.requestId : undefined,
        status:
          typeof body.status === "string"
            ? (body.status as Parameters<
                typeof songRequestManager.reportPlayerState
              >[0]["status"])
            : "idle",
        currentSeconds:
          typeof body.currentSeconds === "number" ? body.currentSeconds : undefined,
        durationSeconds:
          typeof body.durationSeconds === "number"
            ? body.durationSeconds
            : undefined,
        volume: typeof body.volume === "number" ? body.volume : undefined,
        muted: typeof body.muted === "boolean" ? body.muted : undefined,
        repeatMode,
        shuffleMode:
          typeof body.shuffleMode === "boolean" ? body.shuffleMode : undefined,
        errorMessage:
          typeof body.errorMessage === "string" ? body.errorMessage : null,
      });
      res.json({ playerState, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/player/ended", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const requestId =
        typeof body.requestId === "string" && body.requestId.trim()
          ? body.requestId.trim()
          : undefined;
      const repeatMode =
        body.repeatMode === "one" ||
        body.repeatMode === "all" ||
        body.repeatMode === "off"
          ? body.repeatMode
          : undefined;
      const shuffleMode =
        typeof body.shuffleMode === "boolean" ? body.shuffleMode : undefined;
      const currentSong = songRequestManager.handleTrackEnded(requestId, {
        repeatMode,
        shuffleMode,
      });
      res.json({ currentSong, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.post("/api/song-request/player/previous", (_req, res) => {
    try {
      const currentSong = songRequestManager.playPrevious();
      res.json({ currentSong, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  app.get("/api/song-request/overlay-state", (_req, res) => {
    res.json(songRequestManager.getOverlaySnapshot());
  });

  app.put("/api/song-request/overlays", (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const overlayConfigs = songRequestManager.updateOverlayConfigs({
        ...(body.nowPlaying && typeof body.nowPlaying === "object"
          ? { nowPlaying: body.nowPlaying as Record<string, unknown> }
          : {}),
        ...(body.queue && typeof body.queue === "object"
          ? { queue: body.queue as Record<string, unknown> }
          : {}),
        ...(body.playlist && typeof body.playlist === "object"
          ? { playlist: body.playlist as Record<string, unknown> }
          : {}),
      });
      res.json({ overlayConfigs, snapshot: songRequestManager.getSnapshot() });
    } catch (err) {
      handleSongRequestError(res, err);
    }
  });

  // Prevent unmatched API routes from falling back to index.html
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  if (config.mode !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts:
          config.isCloudRuntime || extraAllowedOrigins.length > 0
            ? (true as const)
            : ["oms.local", "oms.localhost", "localhost", "127.0.0.1"],
        hmr: process.env.DISABLE_HMR !== "true" ? { server: httpServer } : false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(appRoot, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const maxPortAttempts = config.isCloudRuntime || Boolean(process.env.PORT) ? 1 : 21;
  boundPort = await listenWithFallback(
    httpServer,
    config.host,
    config.port,
    maxPortAttempts
  );

  if (config.virtualHost.enabled) {
    try {
      vhostHandle = await startVirtualHostProxy({
        hostname: config.virtualHost.hostname,
        listenPort: config.virtualHost.port,
        targetPort: boundPort,
        extraAllowedOrigins,
        onLog: (level, message) => logger.write(level, message),
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      logger.error(
        `[Oh My Stream] Failed to start local virtual host ${config.virtualHost.hostname}:${config.virtualHost.port}: ${reason}`
      );
      unsubAlertEngine();
      unsubSongRequestComments();
      unsubSongRequestBroadcast();
      unsubGiftLog();
      broker.closeAllClients();
      await tikTokService.disconnect().catch(() => {});
      await new Promise<void>((resolve) => wss.close(() => resolve()));
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
      await logger.close();
      process.exit(1);
    }
  }

  const primaryUrl = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
  try {
    fs.mkdirSync(path.dirname(runtimeFilePath), { recursive: true });
    fs.writeFileSync(
      runtimeFilePath,
      JSON.stringify(
        {
          pid: process.pid,
          host: config.host,
          port: boundPort,
          url: primaryUrl,
          internalUrl: `http://127.0.0.1:${boundPort}/`,
          virtualHost: vhostHandle
            ? {
                hostname: vhostHandle.hostname,
                port: vhostHandle.port,
                url: vhostHandle.url,
                boundHosts: vhostHandle.boundHosts,
              }
            : null,
          startedAt: new Date().toISOString(),
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
  } catch {
    // Non-fatal if runtime descriptor cannot be written
  }

  logger.info(
    `[Oh My Stream] App server listening at ${primaryUrl} (bind=${config.host}:${boundPort}, mode=${config.mode})`
  );
  console.log(
    `OMS_SERVER_READY url=${primaryUrl} port=${boundPort} vhostPort=${vhostHandle?.port ?? 0}`
  );

  let isShuttingDown = false;
  const shutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    logger.info(`[Oh My Stream] Received ${signal}. Shutting down cleanly...`);

    const forceTimer = setTimeout(() => {
      process.exit(0);
    }, 2500);
    forceTimer.unref();

    try {
      unsubAlertEngine();
      unsubSongRequestComments();
      unsubSongRequestBroadcast();
      unsubGiftLog();
      broker.closeAllClients();
      await tikTokService.disconnect().catch(() => {});

      if (vhostHandle) {
        await vhostHandle.close().catch(() => {});
        vhostHandle = null;
      }

      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });

      if (standaloneWss) {
        await new Promise<void>((resolve) => {
          standaloneWss?.close(() => resolve());
        });
      }

      await new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
      });

      try {
        if (fs.existsSync(runtimeFilePath)) {
          const raw = JSON.parse(fs.readFileSync(runtimeFilePath, "utf8")) as {
            pid?: number;
          };
          if (raw.pid === process.pid) {
            fs.unlinkSync(runtimeFilePath);
          }
        }
      } catch {
        // Ignore cleanup errors
      }

      await logger.close();
    } finally {
      clearTimeout(forceTimer);
      process.exit(0);
    }
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGHUP", () => void shutdown("SIGHUP"));
  process.on("SIGBREAK", () => void shutdown("SIGBREAK"));
}

startServer().catch((err) => {
  console.error("[Oh My Stream] Failed to start server:", err);
  process.exit(1);
});
