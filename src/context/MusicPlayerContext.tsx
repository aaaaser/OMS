import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { subscribeDashboardFeed } from "../services/overlayRealtime";
import { songRequestService } from "../services/songRequestService";
import type {
  PlayerRuntimeStatus,
  RepeatMode,
  SongLibraryItem,
  SongRequestQueueItem,
  SongRequestStateSnapshot,
} from "../types/songRequest";
import { useStreamWorkspace } from "./StreamWorkspaceContext";

interface YouTubePlayerInstance {
  loadVideoById(videoId: string): void;
  cueVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
}

interface YouTubeNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      height?: string;
      width?: string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YouTubePlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface StoredPlayerPrefs {
  volume: number;
  muted: boolean;
  repeatMode: RepeatMode;
  shuffleMode: boolean;
}

const PREFS_STORAGE_KEY = "oms:music-player-prefs";
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

let ytApiPromise: Promise<YouTubeNamespace> | null = null;

function loadStoredPrefs(): StoredPlayerPrefs {
  if (typeof window === "undefined") {
    return { volume: 80, muted: false, repeatMode: "off", shuffleMode: false };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return { volume: 80, muted: false, repeatMode: "off", shuffleMode: false };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPlayerPrefs>;
    const volume =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : 80;
    const muted = Boolean(parsed.muted);
    const repeatMode: RepeatMode =
      parsed.repeatMode === "one" || parsed.repeatMode === "all"
        ? parsed.repeatMode
        : "off";
    const shuffleMode = Boolean(parsed.shuffleMode);
    return { volume, muted, repeatMode, shuffleMode };
  } catch {
    return { volume: 80, muted: false, repeatMode: "off", shuffleMode: false };
  }
}

function saveStoredPrefs(prefs: StoredPlayerPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode error
  }
}

function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser runtime unavailable"));
  }
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      ytApiPromise = null;
      reject(
        new Error(
          "YouTube IFrame API timeout (mode offline atau koneksi diblokir)."
        )
      );
    }, 8000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (typeof prevReady === "function") {
        prevReady();
      }
      if (window.YT && typeof window.YT.Player === "function") {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error("YouTube IFrame API gagal diinisialisasi."));
      }
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        reject(
          new Error(
            "Tidak dapat memuat YouTube IFrame API (periksa koneksi internet)."
          )
        );
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function mapYouTubeErrorCode(code: number): string {
  switch (code) {
    case 2:
      return "ID video YouTube tidak valid.";
    case 5:
      return "Terjadi kesalahan pemutaran HTML5 di browser.";
    case 100:
      return "Video tidak ditemukan atau bersifat pribadi.";
    case 101:
    case 150:
      return "Pemilik video menonaktifkan pemutaran tersemat (embed).";
    default:
      return `Pemutaran YouTube gagal (kode ${code}).`;
  }
}

export interface MusicPlayerContextValue {
  snapshot: SongRequestStateSnapshot | null;
  setSnapshot: (snapshot: SongRequestStateSnapshot) => void;
  refreshSnapshot: () => Promise<void>;
  loading: boolean;
  loadError: string | null;
  playlist: SongLibraryItem[];
  currentSong: SongRequestQueueItem | null;
  queue: SongRequestQueueItem[];
  pendingCount: number;
  playbackStatus: PlayerRuntimeStatus;
  apiError: string | null;
  errorMessage: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  repeatMode: RepeatMode;
  shuffleMode: boolean;
  togglePlayPause: () => void;
  playSongFromQueue: (requestId?: string) => Promise<void>;
  startQueue: () => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setVolume: (nextVol: number) => void;
  toggleMute: () => void;
  cycleRepeatMode: () => void;
  toggleShuffleMode: () => void;
  registerPlayerStage: (element: HTMLElement | null) => void;
}

const MusicPlayerContext = createContext<MusicPlayerContextValue | null>(null);

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const { showToast } = useStreamWorkspace();
  const initialPrefs = useMemo(() => loadStoredPrefs(), []);

  const [snapshot, setSnapshotState] = useState<SongRequestStateSnapshot | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [playbackStatus, setPlaybackStatus] =
    useState<PlayerRuntimeStatus>("idle");
  const [apiError, setApiError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(initialPrefs.volume);
  const [muted, setMutedState] = useState(initialPrefs.muted);
  const [repeatMode, setRepeatModeState] = useState<RepeatMode>(
    initialPrefs.repeatMode
  );
  const [shuffleMode, setShuffleModeState] = useState(
    initialPrefs.shuffleMode
  );

  // Single global iframe DOM host (never re-parented across routes)
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytMountRef = useRef<HTMLDivElement | null>(null);
  const [stageElement, setStageElement] = useState<HTMLElement | null>(null);

  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const playerReadyRef = useRef(false);
  const activeVideoKeyRef = useRef<string | null>(null);
  const initialHydrationDoneRef = useRef(false);
  const recoveredRequestIdRef = useRef<string | null>(null);
  const lastNoticeIdRef = useRef<string | null>(null);
  const autoplayTimerRef = useRef<number | null>(null);

  // Refs for fresh closures inside YouTube callbacks
  const currentSongRef = useRef<SongRequestQueueItem | null>(null);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const repeatModeRef = useRef(repeatMode);
  const shuffleModeRef = useRef(shuffleMode);

  volumeRef.current = volume;
  mutedRef.current = muted;
  repeatModeRef.current = repeatMode;
  shuffleModeRef.current = shuffleMode;

  const currentSong = snapshot?.currentSong ?? null;
  currentSongRef.current = currentSong;

  const clearAutoplayTimer = useCallback(() => {
    if (autoplayTimerRef.current !== null) {
      window.clearTimeout(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
  }, []);

  const applySnapshot = useCallback(
    (nextSnapshot: SongRequestStateSnapshot, showNoticeToast = false) => {
      setSnapshotState(nextSnapshot);
      setLoading(false);
      setLoadError(null);
      if (
        showNoticeToast &&
        nextSnapshot.recentNotice?.id &&
        nextSnapshot.recentNotice.id !== lastNoticeIdRef.current
      ) {
        lastNoticeIdRef.current = nextSnapshot.recentNotice.id;
        showToast(nextSnapshot.recentNotice.message);
      } else if (nextSnapshot.recentNotice?.id) {
        lastNoticeIdRef.current = nextSnapshot.recentNotice.id;
      }
    },
    [showToast]
  );

  const setSnapshot = useCallback(
    (nextSnapshot: SongRequestStateSnapshot) => {
      applySnapshot(nextSnapshot, false);
    },
    [applySnapshot]
  );

  const refreshSnapshot = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await songRequestService.getState();
      if (!initialHydrationDoneRef.current) {
        initialHydrationDoneRef.current = true;
        if (data.currentSong) {
          // On page reload recovery, cue honestly in paused state rather than faking active autoplay
          recoveredRequestIdRef.current = data.currentSong.requestId;
        }
      }
      applySnapshot(data, false);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data Song Request."
      );
      setLoading(false);
    }
  }, [applySnapshot]);

  // Initial hydrate & single dashboard WS subscription
  useEffect(() => {
    void refreshSnapshot();
    const unsub = subscribeDashboardFeed({
      onSongRequestState: (liveSnapshot) => {
        if (!initialHydrationDoneRef.current) {
          initialHydrationDoneRef.current = true;
        }
        applySnapshot(liveSnapshot, true);
      },
    });
    return unsub;
  }, [applySnapshot, refreshSnapshot]);

  // Persist lightweight player preferences in localStorage
  useEffect(() => {
    saveStoredPrefs({ volume, muted, repeatMode, shuffleMode });
  }, [volume, muted, repeatMode, shuffleMode]);

  const reportStateToServer = useCallback(
    async (input: {
      requestId?: string | null;
      status: PlayerRuntimeStatus;
      currentSeconds?: number;
      durationSeconds?: number;
      errorMessage?: string | null;
    }) => {
      try {
        await songRequestService.reportPlayerState({
          ...input,
          volume: volumeRef.current,
          muted: mutedRef.current,
          repeatMode: repeatModeRef.current,
          shuffleMode: shuffleModeRef.current,
        });
      } catch {
        // Non-fatal state sync failure
      }
    },
    []
  );

  // Initialize official YouTube IFrame API once for the dashboard lifetime
  useEffect(() => {
    // Safety guard: never initialize audio player on standalone overlay pages
    if (
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/overlay")
    ) {
      return;
    }

    let cancelled = false;

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled) return;
        const mountEl = ytMountRef.current;
        if (!mountEl) return;
        mountEl.innerHTML = "";

        const song = currentSongRef.current;
        const validInitialId =
          song && YOUTUBE_ID_REGEX.test(song.videoId) ? song.videoId : undefined;

        playerRef.current = new YT.Player(mountEl, {
          width: "100%",
          height: "100%",
          ...(validInitialId ? { videoId: validInitialId } : {}),
          playerVars: {
            autoplay: 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: ({ target }) => {
              if (cancelled) return;
              playerReadyRef.current = true;
              target.setVolume(mutedRef.current ? 0 : volumeRef.current);

              const activeSong = currentSongRef.current;
              if (activeSong && YOUTUBE_ID_REGEX.test(activeSong.videoId)) {
                const trackKey = `${activeSong.requestId}:${activeSong.videoId}`;
                activeVideoKeyRef.current = trackKey;
                const isReloadRecovery =
                  recoveredRequestIdRef.current === activeSong.requestId;
                if (isReloadRecovery) {
                  setDuration(activeSong.durationSeconds ?? 0);
                  setPlaybackStatus("paused");
                  target.cueVideoById(activeSong.videoId);
                } else {
                  setPlaybackStatus("loading");
                  target.loadVideoById(activeSong.videoId);
                }
              }
            },
            onStateChange: ({ data, target }) => {
              if (cancelled) return;
              const songItem = currentSongRef.current;
              const d = Number(target.getDuration?.() ?? 0);
              const t = Number(target.getCurrentTime?.() ?? 0);
              if (Number.isFinite(d) && d > 0) setDuration(Math.round(d));
              if (Number.isFinite(t) && t >= 0) setCurrentTime(Math.round(t));

              if (data === 1) {
                // PLAYING — only set "playing" after YouTube confirms it!
                clearAutoplayTimer();
                recoveredRequestIdRef.current = null;
                setPlaybackStatus("playing");
                setErrorMessage(null);
                void reportStateToServer({
                  requestId: songItem?.requestId ?? null,
                  status: "playing",
                  currentSeconds: Math.round(t),
                  durationSeconds: Math.round(d),
                  errorMessage: null,
                });
              } else if (data === 2) {
                // PAUSED
                clearAutoplayTimer();
                setPlaybackStatus("paused");
                void reportStateToServer({
                  requestId: songItem?.requestId ?? null,
                  status: "paused",
                  currentSeconds: Math.round(t),
                  durationSeconds: Math.round(d),
                });
              } else if (data === 3) {
                // BUFFERING
                setPlaybackStatus("loading");
              } else if (data === 0) {
                // ENDED
                clearAutoplayTimer();
                setPlaybackStatus("ended");

                if (repeatModeRef.current === "one" && songItem) {
                  // Replay immediately in single-player instance without gap
                  try {
                    target.seekTo(0, true);
                    target.playVideo();
                  } catch {
                    // Fallback via server notify
                  }
                  void songRequestService
                    .notifyTrackEnded(songItem.requestId, {
                      repeatMode: "one",
                      shuffleMode: shuffleModeRef.current,
                    })
                    .then(({ snapshot: nextSnap }) => {
                      if (!cancelled) applySnapshot(nextSnap, false);
                    })
                    .catch(() => {});
                  return;
                }

                void songRequestService
                  .notifyTrackEnded(songItem?.requestId, {
                    repeatMode: repeatModeRef.current,
                    shuffleMode: shuffleModeRef.current,
                  })
                  .then(({ snapshot: nextSnap }) => {
                    if (!cancelled) applySnapshot(nextSnap, false);
                  })
                  .catch(() => {});
              }
            },
            onError: ({ data }) => {
              if (cancelled) return;
              clearAutoplayTimer();
              const msg = mapYouTubeErrorCode(data);
              setPlaybackStatus("error");
              setErrorMessage(msg);
              void reportStateToServer({
                requestId: currentSongRef.current?.requestId ?? null,
                status: "error",
                errorMessage: msg,
              });
            },
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(
            err instanceof Error
              ? err.message
              : "Pemutar YouTube tidak tersedia saat ini."
          );
          setPlaybackStatus("error");
        }
      });

    const handleBeforeUnload = () => {
      clearAutoplayTimer();
      try {
        playerRef.current?.stopVideo();
      } catch {
        // Ignore unload errors
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      cancelled = true;
      clearAutoplayTimer();
      window.removeEventListener("beforeunload", handleBeforeUnload);
      playerReadyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo();
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      }
      if (ytMountRef.current) {
        ytMountRef.current.innerHTML = "";
      }
    };
  }, [applySnapshot, clearAutoplayTimer, reportStateToServer]);

  // Synchronize newly selected track to the single global YouTube player
  useEffect(() => {
    clearAutoplayTimer();
    if (!currentSong) {
      activeVideoKeyRef.current = null;
      recoveredRequestIdRef.current = null;
      setPlaybackStatus("idle");
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      if (playerReadyRef.current && playerRef.current) {
        try {
          playerRef.current.stopVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    if (!YOUTUBE_ID_REGEX.test(currentSong.videoId)) {
      setPlaybackStatus("error");
      setErrorMessage("Video ID YouTube tidak valid.");
      return;
    }

    const trackKey = `${currentSong.requestId}:${currentSong.videoId}`;
    if (activeVideoKeyRef.current === trackKey) {
      return;
    }

    activeVideoKeyRef.current = trackKey;
    setCurrentTime(0);
    setDuration(currentSong.durationSeconds ?? 0);
    setErrorMessage(null);

    const isReloadRecovery =
      recoveredRequestIdRef.current === currentSong.requestId;

    if (isReloadRecovery) {
      setPlaybackStatus("paused");
      if (playerReadyRef.current && playerRef.current) {
        try {
          playerRef.current.cueVideoById(currentSong.videoId);
        } catch {
          // Ignore transient cue error
        }
      }
      return;
    }

    setPlaybackStatus("loading");
    if (playerReadyRef.current && playerRef.current) {
      try {
        playerRef.current.loadVideoById(currentSong.videoId);
      } catch {
        setPlaybackStatus("error");
        setErrorMessage("Gagal memuat video ke YouTube IFrame Player.");
        return;
      }
    }

    // Honest browser autoplay-block detection after 2.8s if playback never reached PLAYING/BUFFERING
    autoplayTimerRef.current = window.setTimeout(() => {
      const player = playerRef.current;
      const state = player?.getPlayerState?.();
      if (
        state !== 1 &&
        state !== 3 &&
        currentSongRef.current?.requestId === currentSong.requestId
      ) {
        setPlaybackStatus("autoplay-blocked");
        void reportStateToServer({
          requestId: currentSong.requestId,
          status: "autoplay-blocked",
        });
      }
    }, 2800);
  }, [clearAutoplayTimer, currentSong, reportStateToServer]);

  // Lightweight local progress ticker while actively playing (no disk writes)
  useEffect(() => {
    if (playbackStatus !== "playing") return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const t = Number(player.getCurrentTime?.() ?? 0);
        const d = Number(player.getDuration?.() ?? 0);
        if (Number.isFinite(t) && t >= 0) setCurrentTime(Math.round(t));
        if (Number.isFinite(d) && d > 0) setDuration(Math.round(d));
      } catch {
        // Ignore transient poll error
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [playbackStatus]);

  // Keep the single YouTube iframe cleanly aligned to the mounted Player stage (without re-parenting!)
  useEffect(() => {
    const hostEl = playerHostRef.current;
    if (!hostEl) return;

    const parkOffscreen = () => {
      hostEl.style.left = "-9999px";
      hostEl.style.top = "0px";
      hostEl.style.width = "320px";
      hostEl.style.height = "180px";
      hostEl.style.opacity = "0";
      hostEl.style.pointerEvents = "none";
      hostEl.style.zIndex = "-1";
    };

    if (!stageElement || !currentSong || Boolean(apiError)) {
      parkOffscreen();
      return;
    }

    let rafId = 0;
    const syncRect = () => {
      rafId = 0;
      const rect = stageElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        parkOffscreen();
        return;
      }
      hostEl.style.left = `${Math.round(rect.left)}px`;
      hostEl.style.top = `${Math.round(rect.top)}px`;
      hostEl.style.width = `${Math.round(rect.width)}px`;
      hostEl.style.height = `${Math.round(rect.height)}px`;
      hostEl.style.opacity = "1";
      hostEl.style.pointerEvents = "auto";
      hostEl.style.zIndex = "25";
    };

    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncRect);
    };

    syncRect();

    const resizeObserver = new ResizeObserver(scheduleSync);
    resizeObserver.observe(stageElement);
    window.addEventListener("resize", scheduleSync);
    window.addEventListener("scroll", scheduleSync, true);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("scroll", scheduleSync, true);
      parkOffscreen();
    };
  }, [stageElement, currentSong, apiError]);

  const registerPlayerStage = useCallback((element: HTMLElement | null) => {
    setStageElement(element);
  }, []);

  const startQueue = useCallback(async () => {
    recoveredRequestIdRef.current = null;
    try {
      const { snapshot: nextSnap } = await songRequestService.playNext(
        undefined,
        { shuffleMode: shuffleModeRef.current }
      );
      applySnapshot(nextSnap, false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memulai antrean lagu"
      );
    }
  }, [applySnapshot, showToast]);

  const playSongFromQueue = useCallback(
    async (requestId?: string) => {
      recoveredRequestIdRef.current = null;
      try {
        const { snapshot: nextSnap } = await songRequestService.playNext(
          requestId,
          { shuffleMode: shuffleModeRef.current }
        );
        applySnapshot(nextSnap, false);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Gagal memutar lagu berikutnya"
        );
      }
    },
    [applySnapshot, showToast]
  );

  const nextTrack = useCallback(async () => {
    recoveredRequestIdRef.current = null;
    try {
      if (currentSongRef.current) {
        const { snapshot: nextSnap } = await songRequestService.skipRequest(
          currentSongRef.current.requestId
        );
        applySnapshot(nextSnap, false);
      } else {
        const { snapshot: nextSnap } = await songRequestService.playNext(
          undefined,
          { shuffleMode: shuffleModeRef.current }
        );
        applySnapshot(nextSnap, false);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memutar lagu berikutnya"
      );
    }
  }, [applySnapshot, showToast]);

  const previousTrack = useCallback(async () => {
    recoveredRequestIdRef.current = null;
    try {
      const { snapshot: nextSnap } = await songRequestService.playPrevious();
      applySnapshot(nextSnap, false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Belum ada lagu sebelumnya"
      );
    }
  }, [applySnapshot, showToast]);

  const togglePlayPause = useCallback(() => {
    recoveredRequestIdRef.current = null;
    const player = playerRef.current;
    const song = currentSongRef.current;

    if (!song) {
      void startQueue();
      return;
    }

    if (!player || !playerReadyRef.current) return;
    clearAutoplayTimer();

    if (playbackStatus === "playing") {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  }, [clearAutoplayTimer, playbackStatus, startQueue]);

  const seekTo = useCallback((seconds: number) => {
    const player = playerRef.current;
    if (!player || !playerReadyRef.current || !currentSongRef.current) return;
    const clamped = Math.max(0, Math.round(seconds));
    player.seekTo(clamped, true);
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    setVolumeState(clamped);
    const nextMuted = clamped === 0;
    setMutedState(nextMuted);
    if (playerReadyRef.current && playerRef.current) {
      playerRef.current.setVolume(nextMuted ? 0 : clamped);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    setMutedState(nextMuted);
    if (playerReadyRef.current && playerRef.current) {
      playerRef.current.setVolume(nextMuted ? 0 : volumeRef.current);
    }
  }, []);

  const cycleRepeatMode = useCallback(() => {
    const nextMode: RepeatMode =
      repeatModeRef.current === "off"
        ? "all"
        : repeatModeRef.current === "all"
          ? "one"
          : "off";
    setRepeatModeState(nextMode);
    repeatModeRef.current = nextMode;
    void reportStateToServer({
      requestId: currentSongRef.current?.requestId ?? null,
      status: playbackStatus,
    });
  }, [playbackStatus, reportStateToServer]);

  const toggleShuffleMode = useCallback(() => {
    const nextShuffle = !shuffleModeRef.current;
    setShuffleModeState(nextShuffle);
    shuffleModeRef.current = nextShuffle;
    void reportStateToServer({
      requestId: currentSongRef.current?.requestId ?? null,
      status: playbackStatus,
    });
  }, [playbackStatus, reportStateToServer]);

  const playlist = snapshot?.playlist ?? [];
  const queue = snapshot?.queue ?? [];
  const pendingCount = useMemo(
    () => queue.filter((q) => q.status === "Pending").length,
    [queue]
  );

  const value = useMemo<MusicPlayerContextValue>(
    () => ({
      snapshot,
      setSnapshot,
      refreshSnapshot,
      loading,
      loadError,
      playlist,
      currentSong,
      queue,
      pendingCount,
      playbackStatus,
      apiError,
      errorMessage,
      currentTime,
      duration,
      volume,
      muted,
      repeatMode,
      shuffleMode,
      togglePlayPause,
      playSongFromQueue,
      startQueue,
      nextTrack,
      previousTrack,
      seekTo,
      setVolume,
      toggleMute,
      cycleRepeatMode,
      toggleShuffleMode,
      registerPlayerStage,
    }),
    [
      snapshot,
      setSnapshot,
      refreshSnapshot,
      loading,
      loadError,
      playlist,
      currentSong,
      queue,
      pendingCount,
      playbackStatus,
      apiError,
      errorMessage,
      currentTime,
      duration,
      volume,
      muted,
      repeatMode,
      shuffleMode,
      togglePlayPause,
      playSongFromQueue,
      startQueue,
      nextTrack,
      previousTrack,
      seekTo,
      setVolume,
      toggleMute,
      cycleRepeatMode,
      toggleShuffleMode,
      registerPlayerStage,
    ]
  );

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}

      {/* Single Persistent YouTube IFrame Host mounted once at dashboard root */}
      <div
        ref={playerHostRef}
        data-oms-global-player="true"
        className="fixed -left-[9999px] top-0 h-[180px] w-[320px] overflow-hidden rounded-xl bg-black opacity-0 pointer-events-none"
      >
        <div ref={ytMountRef} className="h-full w-full" />
      </div>
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer(): MusicPlayerContextValue {
  const ctx = useContext(MusicPlayerContext);
  if (!ctx) {
    throw new Error("useMusicPlayer must be used within MusicPlayerProvider");
  }
  return ctx;
}
