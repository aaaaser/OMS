import type {
  TikTokConnectionState,
  TikTokConnectionStatus,
} from "../../src/types/tiktok.ts";

export interface TikTokConnector {
  connect(username: string): Promise<TikTokConnectionState>;
  disconnect(): Promise<TikTokConnectionState>;
  getStatus(): TikTokConnectionStatus;
  getState(): TikTokConnectionState;
}

export type TikTokStatusListener = (state: TikTokConnectionState) => void;
