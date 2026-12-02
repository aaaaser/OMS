import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";
import * as Cookies from "effect/http/Cookies";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import {
  LiveConnection,
  TikTokRequestError,
  TikTokWeb,
  type LiveEvent,
} from "tiklive/core";

export type TikLiveGiftEvent = Extract<LiveEvent, { type: "gift" }>;
export type TikLiveSupportedEvent = Extract<
  LiveEvent,
  { type: "gift" | "chat" | "follow" | "like" | "share" | "subscribe" }
>;

export interface TikLiveStreamCallbacks {
  onConnected: (info: {
    roomId: string;
    isLive: boolean;
    wsHost: string;
  }) => void;
  onLiveEvent?: (event: TikLiveSupportedEvent) => void;
  onGift?: (giftEvent: TikLiveGiftEvent) => void;
  onStreamEnd: (reason: "streamEnd" | "offline") => void;
  onDisconnected: (detail?: string) => void;
  onError: (err: unknown) => void;
}

export interface TikLiveAdapterHandle {
  stop: () => Promise<void>;
}

const TTWID_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000] as const;
const MAX_TTWID_ATTEMPTS = TTWID_RETRY_DELAYS_MS.length;
const TIKTOK_LIVE_BOOTSTRAP_URL = "https://www.tiktok.com/live";

function isMissingTtwidError(err: TikTokRequestError): boolean {
  return (
    err.message.includes("ttwid") ||
    err.status === 200 ||
    err.rateLimited === true
  );
}

/**
 * Wraps tiklive's TikTokWeb service so anonymous `ttwid` cookie bootstrapping
 * retries with bounded exponential backoff when TikTok answers HTTP 200 without
 * setting `ttwid`, and uses TikTok's public `/live` page when the root page omits it.
 */
function createResilientTikTokWebLayer(): Layer.Layer<TikTokWeb.TikTokWeb> {
  return Layer.effect(
    TikTokWeb.TikTokWeb,
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient;
      const base = yield* TikTokWeb.make();
      const cachedTtwid = yield* Ref.make(Option.none<string>());
      const bootstrapInFlight = yield* Ref.make(false);

      const fetchLivePageTtwid = httpClient
        .get(TIKTOK_LIVE_BOOTSTRAP_URL, {
          headers: {
            "User-Agent": base.userAgent,
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            Referer: "https://www.tiktok.com/",
          },
        })
        .pipe(
          Effect.mapError(
            (cause) =>
              new TikTokRequestError({
                message: `Failed to load tiktok.com/live: ${cause.message}`,
              })
          ),
          Effect.flatMap((res) =>
            Option.match(Cookies.getValue(res.cookies, "ttwid"), {
              onNone: () =>
                Effect.fail(
                  new TikTokRequestError({
                    message: `TikTok did not issue a ttwid cookie (HTTP ${res.status})`,
                    status: res.status,
                    rateLimited: res.status === 429,
                  })
                ),
              onSome: (ttwid) => Effect.succeed(ttwid),
            })
          )
        );

      const attemptBootstrapTtwid = (attempt: number) =>
        attempt === 1
          ? base.getTtwid({ refresh: true })
          : fetchLivePageTtwid.pipe(
              Effect.catch(() => base.getTtwid({ refresh: true }))
            );

      const getTtwidWithRetry = (opts?: {
        readonly refresh?: boolean;
      }): Effect.Effect<string, TikTokRequestError> =>
        Effect.gen(function* () {
          const existing = yield* Ref.get(cachedTtwid);
          if (Option.isSome(existing) && !opts?.refresh) {
            console.log("[TIKTOK] Connecting WebSocket...");
            return existing.value;
          }

          const alreadyRunning = yield* Ref.getAndSet(bootstrapInFlight, true);
          if (alreadyRunning) {
            // Brief yield if another internal call just refreshed the cached cookie
            yield* Effect.sleep(Duration.millis(250));
            const settled = yield* Ref.get(cachedTtwid);
            if (Option.isSome(settled)) {
              console.log("[TIKTOK] Connecting WebSocket...");
              return settled.value;
            }
          }

          return yield* Effect.gen(function* () {
            console.log("[TIKTOK] Bootstrapping TikTok session...");
            let lastError: TikTokRequestError | null = null;

            for (let attempt = 1; attempt <= MAX_TTWID_ATTEMPTS; attempt++) {
              const result = yield* attemptBootstrapTtwid(attempt).pipe(
                Effect.result
              );

              if (result._tag === "Success") {
                yield* Ref.set(cachedTtwid, Option.some(result.success));
                console.log("[TIKTOK] ttwid acquired.");
                console.log("[TIKTOK] Connecting WebSocket...");
                return result.success;
              }

              lastError = result.failure;
              if (!isMissingTtwidError(lastError) || attempt >= MAX_TTWID_ATTEMPTS) {
                break;
              }

              const delayMs = TTWID_RETRY_DELAYS_MS[attempt - 1];
              console.log(
                `[TIKTOK] ttwid not issued by TikTok, retrying... (attempt ${attempt}/${MAX_TTWID_ATTEMPTS}, wait ${Math.round(delayMs / 1000)}s)`
              );
              yield* Effect.sleep(Duration.millis(delayMs));
            }

            return yield* Effect.fail(
              lastError ??
                new TikTokRequestError({
                  message: "TikTok did not issue a ttwid cookie",
                })
            );
          }).pipe(
            Effect.ensuring(Ref.set(bootstrapInFlight, false))
          );
        });

      return TikTokWeb.TikTokWeb.of({
        ...base,
        getTtwid: getTtwidWithRetry,
      });
    })
  ).pipe(Layer.provide(FetchHttpClient.layer));
}

const sharedLiveLayer = Layer.mergeAll(
  createResilientTikTokWebLayer(),
  LiveConnection.layerWebSocketGlobal
);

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
    connectTimeout: Duration.seconds(25),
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
        const liveEvent = event.event;
        if (
          liveEvent.type === "gift" ||
          liveEvent.type === "chat" ||
          liveEvent.type === "follow" ||
          liveEvent.type === "like" ||
          liveEvent.type === "share" ||
          liveEvent.type === "subscribe"
        ) {
          callbacks.onLiveEvent?.(liveEvent);
          if (liveEvent.type === "gift") {
            callbacks.onGift?.(liveEvent);
          }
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
