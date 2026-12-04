import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ALL_OVERLAY_STYLES } from "../../src/data/overlayStyles.ts";
import type { OverlayEventType, OverlayStyleVariant } from "../../src/types/stream.ts";

export type StyleBucket = "built-in" | "custom" | "imported";

export interface OmsStyleManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  eventType: OverlayEventType;
  description: string;
  createdAt: string;
}

export interface OmsStyleMediaAsset {
  filename: string;
  mimeType: string;
  dataBase64: string;
}

export interface OmsStylePackage {
  format: "omsstyle/1.0";
  manifest: OmsStyleManifest;
  config: {
    variant: OverlayStyleVariant;
    accentColor: string;
    defaultBgColor: string;
    typography?: {
      fontFamily?: string;
      fontSize?: number;
      fontWeight?: string;
      color?: string;
    };
    background?: {
      enabled?: boolean;
      color?: string;
      opacity?: number;
    };
    animation?: {
      entrance?: string;
      exit?: string;
      duration?: number;
    };
  };
  preview?: {
    mimeType: "image/png" | "image/webp" | "image/jpeg";
    dataBase64: string;
  };
  assets?: {
    image?: OmsStyleMediaAsset;
    audio?: OmsStyleMediaAsset;
  };
}

export interface ListedOmsStyle {
  bucket: StyleBucket;
  package: OmsStylePackage;
  filename?: string;
}

const VALID_EVENT_TYPES = new Set<OverlayEventType>([
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
]);

const VALID_VARIANTS = new Set<OverlayStyleVariant>([
  "minimal",
  "neon",
  "gaming",
  "elegant",
  "pop",
  "bubble",
  "social",
  "celebration",
  "premium",
  "explosion",
  "cute",
  "hearts",
  "royal",
]);

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/webp",
  "image/jpeg",
  "image/gif",
]);

const ALLOWED_PREVIEW_MIMES = new Set([
  "image/png",
  "image/webp",
  "image/jpeg",
]);

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
]);

const FORBIDDEN_SCRIPT_PATTERN =
  /<\s*script|javascript:|vbscript:|data:text\/html|on\w+\s*=/i;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/=]+$/;
const SAFE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{1,62}$/;
const SAFE_FILENAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,60}$/;

function cleanText(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!trimmed || FORBIDDEN_SCRIPT_PATTERN.test(trimmed)) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeSlug(raw: unknown, fallbackPrefix: string): string {
  if (typeof raw === "string") {
    const normalized = raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 56);
    if (SAFE_ID_PATTERN.test(normalized)) {
      return normalized;
    }
  }
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  return `${fallbackPrefix}-${suffix}`;
}

function validateBase64Asset(
  raw: unknown,
  allowedMimes: Set<string>,
  requireFilename: boolean
): OmsStyleMediaAsset | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const mimeType = typeof obj.mimeType === "string" ? obj.mimeType.trim().toLowerCase() : "";
  if (!allowedMimes.has(mimeType)) {
    throw new Error(`Unsupported or unsafe asset MIME type: ${mimeType || "unknown"}`);
  }

  const dataBase64 =
    typeof obj.dataBase64 === "string" ? obj.dataBase64.replace(/\s+/g, "") : "";
  if (
    !dataBase64 ||
    dataBase64.length > 1_400_000 ||
    !BASE64_PATTERN.test(dataBase64)
  ) {
    throw new Error("Invalid or oversized base64 asset data.");
  }

  const rawFilename =
    typeof obj.filename === "string" ? obj.filename.trim() : "asset";
  if (requireFilename && !SAFE_FILENAME_PATTERN.test(rawFilename)) {
    throw new Error("Invalid asset filename.");
  }

  return {
    filename: SAFE_FILENAME_PATTERN.test(rawFilename) ? rawFilename : "asset",
    mimeType,
    dataBase64,
  };
}

export function validateOmsStylePackage(rawInput: unknown): OmsStylePackage {
  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    throw new Error("Invalid .omsstyle file: expected JSON object.");
  }

  const serializedCheck = JSON.stringify(rawInput);
  if (serializedCheck.length > 2 * 1024 * 1024) {
    throw new Error(".omsstyle package exceeds 2 MB safety limit.");
  }
  if (FORBIDDEN_SCRIPT_PATTERN.test(serializedCheck)) {
    throw new Error(
      "Rejected .omsstyle package: scripts or executable payloads are not allowed."
    );
  }

  const input = rawInput as Record<string, unknown>;
  const manifestRaw =
    input.manifest && typeof input.manifest === "object"
      ? (input.manifest as Record<string, unknown>)
      : {};
  const configRaw =
    input.config && typeof input.config === "object"
      ? (input.config as Record<string, unknown>)
      : {};

  const eventTypeRaw = manifestRaw.eventType;
  if (
    typeof eventTypeRaw !== "string" ||
    !VALID_EVENT_TYPES.has(eventTypeRaw as OverlayEventType)
  ) {
    throw new Error("Invalid .omsstyle manifest: missing or invalid eventType.");
  }
  const eventType = eventTypeRaw as OverlayEventType;

  const variantRaw =
    typeof configRaw.variant === "string" &&
    VALID_VARIANTS.has(configRaw.variant as OverlayStyleVariant)
      ? (configRaw.variant as OverlayStyleVariant)
      : "neon";

  const accentColor =
    typeof configRaw.accentColor === "string" &&
    HEX_COLOR_PATTERN.test(configRaw.accentColor)
      ? configRaw.accentColor
      : "#7C5CFF";

  const defaultBgColor =
    typeof configRaw.defaultBgColor === "string" &&
    HEX_COLOR_PATTERN.test(configRaw.defaultBgColor)
      ? configRaw.defaultBgColor
      : "#11131B";

  let preview: OmsStylePackage["preview"];
  if (input.preview !== undefined) {
    const validatedPreview = validateBase64Asset(
      input.preview,
      ALLOWED_PREVIEW_MIMES,
      false
    );
    if (validatedPreview) {
      preview = {
        mimeType: validatedPreview.mimeType as
          | "image/png"
          | "image/webp"
          | "image/jpeg",
        dataBase64: validatedPreview.dataBase64,
      };
    }
  }

  let assets: OmsStylePackage["assets"];
  if (input.assets && typeof input.assets === "object" && !Array.isArray(input.assets)) {
    const rawAssets = input.assets as Record<string, unknown>;
    const imageAsset = rawAssets.image
      ? validateBase64Asset(rawAssets.image, ALLOWED_IMAGE_MIMES, true)
      : undefined;
    const audioAsset = rawAssets.audio
      ? validateBase64Asset(rawAssets.audio, ALLOWED_AUDIO_MIMES, true)
      : undefined;
    if (imageAsset || audioAsset) {
      assets = {
        ...(imageAsset ? { image: imageAsset } : {}),
        ...(audioAsset ? { audio: audioAsset } : {}),
      };
    }
  }

  const manifest: OmsStyleManifest = {
    id: sanitizeSlug(manifestRaw.id, "style"),
    name: cleanText(manifestRaw.name, 60, "Custom Style"),
    version: cleanText(manifestRaw.version, 20, "1.0.0"),
    author: cleanText(manifestRaw.author, 60, "OMS Creator"),
    eventType,
    description: cleanText(
      manifestRaw.description,
      240,
      "Custom Oh My Stream overlay style package."
    ),
    createdAt:
      typeof manifestRaw.createdAt === "string" &&
      !Number.isNaN(Date.parse(manifestRaw.createdAt))
        ? manifestRaw.createdAt
        : new Date().toISOString(),
  };

  const typographyRaw =
    configRaw.typography && typeof configRaw.typography === "object"
      ? (configRaw.typography as Record<string, unknown>)
      : undefined;
  const backgroundRaw =
    configRaw.background && typeof configRaw.background === "object"
      ? (configRaw.background as Record<string, unknown>)
      : undefined;
  const animationRaw =
    configRaw.animation && typeof configRaw.animation === "object"
      ? (configRaw.animation as Record<string, unknown>)
      : undefined;

  return {
    format: "omsstyle/1.0",
    manifest,
    config: {
      variant: variantRaw,
      accentColor,
      defaultBgColor,
      ...(typographyRaw
        ? {
            typography: {
              fontFamily: cleanText(typographyRaw.fontFamily, 40, "Plus Jakarta Sans"),
              fontSize:
                typeof typographyRaw.fontSize === "number"
                  ? Math.max(12, Math.min(120, Math.round(typographyRaw.fontSize)))
                  : 26,
              fontWeight: cleanText(typographyRaw.fontWeight, 20, "Bold"),
              color:
                typeof typographyRaw.color === "string" &&
                HEX_COLOR_PATTERN.test(typographyRaw.color)
                  ? typographyRaw.color
                  : "#FFFFFF",
            },
          }
        : {}),
      ...(backgroundRaw
        ? {
            background: {
              enabled:
                typeof backgroundRaw.enabled === "boolean"
                  ? backgroundRaw.enabled
                  : true,
              color:
                typeof backgroundRaw.color === "string" &&
                HEX_COLOR_PATTERN.test(backgroundRaw.color)
                  ? backgroundRaw.color
                  : defaultBgColor,
              opacity:
                typeof backgroundRaw.opacity === "number"
                  ? Math.max(0, Math.min(100, Math.round(backgroundRaw.opacity)))
                  : 90,
            },
          }
        : {}),
      ...(animationRaw
        ? {
            animation: {
              entrance: cleanText(animationRaw.entrance, 30, "Slide Up"),
              exit: cleanText(animationRaw.exit, 30, "Fade"),
              duration:
                typeof animationRaw.duration === "number"
                  ? Math.max(1, Math.min(15, Math.round(animationRaw.duration)))
                  : 5,
            },
          }
        : {}),
    },
    ...(preview ? { preview } : {}),
    ...(assets ? { assets } : {}),
  };
}

export class OmsStyleManager {
  private stylesDir: string;
  private legacyCustomDir: string;
  private legacyImportedDir: string;
  private userStylesDir: string;
  private buckets: Record<StyleBucket, string>;
  private migrated = false;

  constructor(appRoot: string, userStylesDir?: string) {
    this.stylesDir = path.join(appRoot, "styles");
    this.legacyCustomDir = path.join(this.stylesDir, "custom");
    this.legacyImportedDir = path.join(this.stylesDir, "imported");
    this.userStylesDir = userStylesDir ? path.resolve(userStylesDir) : this.stylesDir;
    this.buckets = {
      "built-in": path.join(this.stylesDir, "built-in"),
      custom: path.join(this.userStylesDir, "custom"),
      imported: path.join(this.userStylesDir, "imported"),
    };
  }

  private migrateLegacyBucket(sourceDir: string, targetDir: string): void {
    if (path.resolve(sourceDir) === path.resolve(targetDir)) return;
    if (!fs.existsSync(sourceDir)) return;
    let files: string[] = [];
    try {
      files = fs.readdirSync(sourceDir).filter((f) => f.endsWith(".omsstyle"));
    } catch {
      return;
    }
    for (const filename of files) {
      const srcPath = path.join(sourceDir, filename);
      const destPath = path.join(targetDir, filename);
      if (!fs.existsSync(destPath)) {
        try {
          fs.copyFileSync(srcPath, destPath);
        } catch {
          // Non-fatal if migration copy fails
        }
      }
    }
  }

  ensureDirectories(): void {
    for (const dir of Object.values(this.buckets)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!this.migrated) {
      this.migrated = true;
      this.migrateLegacyBucket(this.legacyCustomDir, this.buckets.custom);
      this.migrateLegacyBucket(this.legacyImportedDir, this.buckets.imported);
    }
  }

  private resolveSafeBucketFile(bucket: "custom" | "imported", styleId: string): string {
    if (!SAFE_ID_PATTERN.test(styleId)) {
      throw new Error("Invalid style ID.");
    }
    const baseDir = path.resolve(this.buckets[bucket]);
    const targetPath = path.resolve(baseDir, `${styleId}.omsstyle`);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      throw new Error("Invalid style file path.");
    }
    return targetPath;
  }

  private readBucketPackages(bucket: StyleBucket): ListedOmsStyle[] {
    this.ensureDirectories();
    const dir = this.buckets[bucket];
    let entries: string[] = [];
    try {
      entries = fs.readdirSync(dir).filter((f) => f.endsWith(".omsstyle"));
    } catch {
      return [];
    }

    const items: ListedOmsStyle[] = [];
    for (const filename of entries) {
      const baseDir = path.resolve(dir);
      const resolved = path.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path.sep)) continue;
      try {
        const raw = fs.readFileSync(resolved, "utf8");
        const parsed = validateOmsStylePackage(JSON.parse(raw));
        items.push({ bucket, package: parsed, filename });
      } catch {
        // Skip corrupted or invalid style packages gracefully
      }
    }
    return items;
  }

  listAll(): {
    builtIn: ListedOmsStyle[];
    custom: ListedOmsStyle[];
    imported: ListedOmsStyle[];
  } {
    const builtInFromDisk = this.readBucketPackages("built-in");
    const diskIds = new Set(builtInFromDisk.map((item) => item.package.manifest.id));

    const builtInFromCode: ListedOmsStyle[] = ALL_OVERLAY_STYLES.filter(
      (s) => !diskIds.has(s.id)
    ).map((style) => ({
      bucket: "built-in",
      package: {
        format: "omsstyle/1.0",
        manifest: {
          id: style.id,
          name: style.name,
          version: "1.0.0",
          author: "Oh My Stream",
          eventType: style.eventType,
          description: style.description,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        config: {
          variant: style.variant,
          accentColor: style.accentColor,
          defaultBgColor: style.defaultBgColor,
        },
      },
    }));

    return {
      builtIn: [...builtInFromDisk, ...builtInFromCode],
      custom: this.readBucketPackages("custom"),
      imported: this.readBucketPackages("imported"),
    };
  }

  saveCustomStyle(rawPackage: unknown): ListedOmsStyle {
    this.ensureDirectories();
    const validated = validateOmsStylePackage(rawPackage);
    const targetPath = this.resolveSafeBucketFile("custom", validated.manifest.id);
    fs.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "custom",
      package: validated,
      filename: path.basename(targetPath),
    };
  }

  importStyle(rawPackage: unknown): ListedOmsStyle {
    this.ensureDirectories();
    const validated = validateOmsStylePackage(rawPackage);
    const targetPath = this.resolveSafeBucketFile("imported", validated.manifest.id);
    fs.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "imported",
      package: validated,
      filename: path.basename(targetPath),
    };
  }

  exportStyleById(styleId: string): OmsStylePackage | null {
    if (!SAFE_ID_PATTERN.test(styleId)) return null;
    const all = this.listAll();
    const combined = [...all.custom, ...all.imported, ...all.builtIn];
    const match = combined.find((item) => item.package.manifest.id === styleId);
    return match ? match.package : null;
  }

  deleteStyle(bucket: "custom" | "imported", styleId: string): boolean {
    const targetPath = this.resolveSafeBucketFile(bucket, styleId);
    if (!fs.existsSync(targetPath)) {
      return false;
    }
    fs.unlinkSync(targetPath);
    return true;
  }
}
