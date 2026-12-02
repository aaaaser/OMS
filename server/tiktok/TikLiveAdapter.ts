import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Stream from "effect/Stream";
import { LiveConnection, type LiveEvent } from "tiklive/core";

export type TikLiveGiftEvent = Extract<LiveEvent, { type: "gift" }>;

export interface TikLiveStreamCallbacks {
  onConnected: (info: {
    roomId: string;
    isLive: boolean;
    wsHost: string;
  }) => void;
  onGift: (giftEvent: TikLiveGiftEvent) => void;
  onStreamEnd: (reason: "streamEnd" | "offline") => void;
  onDisconnected: (detail?: string) => void;
  onError: (err: unknown) => void;
}

export interface TikLiveAdapterHandle {
  stop: () => Promise<void>;
}

const sharedLiveLayer = LiveConnection.layer();

export function startTikLiveStream(
  username: string,
  callbacks: TikLiveStreamCallbacks
): TikLiveAdapterHandle {
  let stopped = false;
  let settled = false;
  let sawNetworkDisconnect = false;

  const connectOptions = {
    includeHistory: false,
    reconnect: false as const,
  };

  console.log(`[TIKLIVE] Starting stream for @${username}`, {
    username,
    includeHistory: connectOptions.includeHistory,
    reconnect: connectOptions.reconnect,
  });

  const handleEvent = (event: LiveConnection.ConnectionEvent): void => {
    if (stopped) return;

    switch (event._tag) {
      case "Connected": {
        const isLive = event.room ? event.room.isLive : true;
        callbacks.onConnected({
          roomId: event.roomId,
          isLive,
          wsHost: event.wsHost,
        });
        break;
      }

      case "Event": {
        if (event.event.type === "gift") {
          callbacks.onGift(event.event);
        }
        break;
      }

      case "Disconnected": {
        if (event.reason === "streamEnd" || event.reason === "offline") {
          settled = true;
          callbacks.onStreamEnd(event.reason);
        } else {
          sawNetworkDisconnect = true;
          callbacks.onDisconnected(event.detail);
        }
        break;
      }

      case "Raw":
        break;
    }
  };

  const program = LiveConnection.connect(username, connectOptions).pipe(
    Stream.runForEach((event) =>
      Effect.sync(() => {
        handleEvent(event);
      })
    ),
    Effect.provide(sharedLiveLayer),
    Effect.onExit((exit) =>
      Effect.sync(() => {
        if (stopped || settled) return;
        settled = true;

        if (Exit.isSuccess(exit)) {
          callbacks.onStreamEnd("streamEnd");
          return;
        }

        if (Cause.hasInterruptsOnly(exit.cause)) {
          return;
        }

        const squashed = Cause.squash(exit.cause);
        if (
          sawNetworkDisconnect &&
          squashed &&
          typeof squashed === "object" &&
          "_tag" in squashed &&
          (squashed as { _tag?: string })._tag === "ReconnectFailed"
        ) {
          return;
        }

        callbacks.onError(squashed);
      })
    ),
    Effect.ignore
  );

  const fiber = Effect.runFork(program);

  return {
    stop: async () => {
      if (stopped) return;
      stopped = true;
      settled = true;
      try {
        await Effect.runPromise(Fiber.interrupt(fiber));
      } catch {
        // Ignore interruption cleanup errors
      }
    },
  };
}
