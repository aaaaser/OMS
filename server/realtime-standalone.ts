import "dotenv/config";
import {
  createStandaloneWsServer,
  RealtimeBroker,
} from "./realtimeServer.ts";

const wsPort = Number(process.env.VITE_WS_PORT) || 3001;
const wsHost = process.env.WS_HOST || "127.0.0.1";

const broker = new RealtimeBroker();
createStandaloneWsServer(broker, wsPort, wsHost);
