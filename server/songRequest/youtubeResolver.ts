export interface ParsedYouTubeUrl {
  valid: true;
  videoId: string;
  canonicalUrl: string;
  thumbnail: string;
}

export interface InvalidYouTubeUrl {
  valid: false;
  error: string;
}

export interface ResolvedYouTubeMetadata {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channel: string;
  thumbnail: string;
  durationSeconds: number | null;
  metadataAvailable: boolean;
  offlineFallbackReason?: string;
}

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function isValidYouTubeVideoId(videoId: unknown): videoId is string {
  return typeof videoId === "string" && YOUTUBE_VIDEO_ID_REGEX.test(videoId.trim());
}

export function parseYouTubeUrl(rawInput: string): ParsedYouTubeUrl | InvalidYouTubeUrl {
  if (typeof rawInput !== "string" || !rawInput.trim()) {
    return { valid: false, error: "Masukkan URL YouTube yang valid." };
  }

  let trimmed = rawInput.trim();
  if (/^(youtube\.com|www\.youtube\.com|m\.youtube\.com|music\.youtube\.com|youtu\.be)\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Format URL YouTube tidak valid." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, error: "URL harus menggunakan protokol http atau https." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      valid: false,
      error: "Hanya URL resmi YouTube (youtube.com atau youtu.be) yang diizinkan.",
    };
  }

  let videoId = "";
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    videoId = segments[0] ?? "";
  } else if (parsed.pathname === "/watch" || parsed.pathname === "/watch/") {
    videoId = parsed.searchParams.get("v") ?? "";
  } else if (
    segments.length >= 2 &&
    (segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live")
  ) {
    videoId = segments[1] ?? "";
  } else if (parsed.searchParams.get("v")) {
    videoId = parsed.searchParams.get("v") ?? "";
  }

  videoId = videoId.trim();
  if (!YOUTUBE_VIDEO_ID_REGEX.test(videoId)) {
    return {
      valid: false,
      error:
        "Video ID YouTube tidak ditemukan. Gunakan format youtube.com/watch?v=..., youtu.be/..., atau youtube.com/shorts/...",
    };
  }

  return {
    valid: true,
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export async function resolveYouTubeMetadata(
  rawUrl: string,
  options?: { fetchImpl?: typeof fetch; timeoutMs?: number }
): Promise<ResolvedYouTubeMetadata> {
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed.valid) {
    throw new Error(parsed.error);
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 3500;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    parsed.canonicalUrl
  )}&format=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(oembedUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        videoId: parsed.videoId,
        canonicalUrl: parsed.canonicalUrl,
        title: `YouTube Track (${parsed.videoId})`,
        channel: "YouTube",
        thumbnail: parsed.thumbnail,
        durationSeconds: null,
        metadataAvailable: false,
        offlineFallbackReason: `Metadata YouTube tidak tersedia (HTTP ${response.status}). Judul dapat diubah manual.`,
      };
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const rawTitle =
      typeof payload.title === "string"
        ? payload.title.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 160)
        : "";
    const rawAuthor =
      typeof payload.author_name === "string"
        ? payload.author_name.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80)
        : "";

    return {
      videoId: parsed.videoId,
      canonicalUrl: parsed.canonicalUrl,
      title: rawTitle || `YouTube Track (${parsed.videoId})`,
      channel: rawAuthor || "YouTube",
      thumbnail: parsed.thumbnail,
      durationSeconds: null,
      metadataAvailable: Boolean(rawTitle),
    };
  } catch {
    return {
      videoId: parsed.videoId,
      canonicalUrl: parsed.canonicalUrl,
      title: `YouTube Track (${parsed.videoId})`,
      channel: "YouTube",
      thumbnail: parsed.thumbnail,
      durationSeconds: null,
      metadataAvailable: false,
      offlineFallbackReason:
        "Mode offline atau koneksi YouTube lambat. Anda tetap bisa menyimpan lagu dengan judul manual.",
    };
  } finally {
    clearTimeout(timer);
  }
}
