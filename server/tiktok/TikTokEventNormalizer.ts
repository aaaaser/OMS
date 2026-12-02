import crypto from "node:crypto";
import type {
  OMSCommentEvent,
  OMSEvent,
  OMSEventSource,
  OMSEventType,
  OMSFollowEvent,
  OMSGiftEvent,
  OMSLikeEvent,
  OMSShareEvent,
  OMSSubscribeEvent,
} from "../../src/types/tiktok.ts";

const USERNAME_PATTERN = /^[a-zA-Z0-9._]{1,32}$/;

export function normalizeTikTokUsername(rawInput: string): string {
  const trimmed = rawInput.trim().replace(/^@+/, "");
  if (!trimmed || !USERNAME_PATTERN.test(trimmed)) {
    throw new Error(
      "Invalid TikTok username. Use only letters, numbers, underscores, or periods."
    );
  }
  return trimmed;
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === "object" ? (val as Record<string, unknown>) : {};
}

function pickString(...values: unknown[]): string | null {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function pickNumber(...values: unknown[]): number | null {
  for (const val of values) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      return val;
    }
  }
  return null;
}

function extractUsername(msg: Record<string, unknown>): string {
  const user = asRecord(msg.user);
  const rawUsername =
    pickString(
      user.uniqueId,
      msg.uniqueId,
      user.nickname,
      msg.nickname,
      msg.username
    ) ?? "unknown_user";
  return rawUsername.replace(/^@+/, "");
}

function extractEventId(
  type: OMSEventType,
  msg: Record<string, unknown>,
  suffix?: string | number
): string {
  const common = asRecord(msg.common);
  const eventMeta = asRecord(msg.event);
  const rawMsgId = pickString(
    common.msgId,
    eventMeta.msgId,
    msg.msgId,
    msg.id
  );
  if (rawMsgId) {
    return suffix !== undefined
      ? `evt_${type}_${rawMsgId}_${suffix}`
      : `evt_${type}_${rawMsgId}`;
  }
  const uniqueSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  return `evt_${type}_${uniqueSuffix}`;
}

export function shouldEmitGiftEvent(raw: unknown): boolean {
  const msg = asRecord(raw);

  // tiklive GiftEvent exposes `streaking: boolean` (only emit final streak event)
  if (typeof msg.streaking === "boolean") {
    return !msg.streaking;
  }

  const gift = asRecord(msg.gift);
  const giftDetails = asRecord(msg.giftDetails);
  const extendedGiftInfo = asRecord(msg.extendedGiftInfo);

  const giftType =
    pickNumber(gift.type, giftDetails.giftType, extendedGiftInfo.type, msg.giftType) ??
    0;

  // TikTok streakable gifts (type === 1) emit intermediate ticks while repeatEnd is 0/false
  if (giftType === 1 && msg.repeatEnd !== undefined) {
    return msg.repeatEnd === true || msg.repeatEnd === 1;
  }

  return true;
}

export function normalizeGiftEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSGiftEvent {
  const msg = asRecord(raw);
  const gift = asRecord(msg.gift);
  const giftDetails = asRecord(msg.giftDetails);
  const extendedGiftInfo = asRecord(msg.extendedGiftInfo);

  const username = extractUsername(msg);
  const giftName =
    pickString(
      extendedGiftInfo.name,
      gift.name,
      giftDetails.giftName,
      msg.giftName
    ) ?? "Gift";

  const quantity =
    pickNumber(msg.repeatCount, msg.comboCount, msg.quantity) ?? 1;

  return {
    id: extractEventId("gift", msg, quantity),
    type: "gift",
    username,
    giftName,
    quantity,
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeCommentEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSCommentEvent | null {
  const msg = asRecord(raw);
  const comment = pickString(msg.comment, msg.message, msg.text);
  if (!comment) return null;

  return {
    id: extractEventId("comment", msg),
    type: "comment",
    username: extractUsername(msg),
    comment,
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeFollowEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSFollowEvent {
  const msg = asRecord(raw);
  return {
    id: extractEventId("follow", msg),
    type: "follow",
    username: extractUsername(msg),
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeLikeEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSLikeEvent {
  const msg = asRecord(raw);
  const count = pickNumber(msg.likeCount, msg.count) ?? 1;
  return {
    id: extractEventId("like", msg, count),
    type: "like",
    username: extractUsername(msg),
    count,
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeShareEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSShareEvent {
  const msg = asRecord(raw);
  return {
    id: extractEventId("share", msg),
    type: "share",
    username: extractUsername(msg),
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeSubscribeEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSSubscribeEvent {
  const msg = asRecord(raw);
  const subMonth = pickNumber(msg.subMonth, msg.months) ?? 1;
  return {
    id: extractEventId("subscribe", msg, subMonth),
    type: "subscribe",
    username: extractUsername(msg),
    subMonth,
    timestamp: Date.now(),
    source,
    ...(targetOverlayId ? { targetOverlayId } : {}),
  };
}

export function normalizeTikLiveEvent(
  raw: unknown,
  source: OMSEventSource = "tiktok",
  targetOverlayId?: string
): OMSEvent | null {
  const msg = asRecord(raw);
  const rawType = typeof msg.type === "string" ? msg.type : "";

  switch (rawType) {
    case "gift":
      if (!shouldEmitGiftEvent(raw)) return null;
      return normalizeGiftEvent(raw, source, targetOverlayId);
    case "chat":
    case "comment":
      return normalizeCommentEvent(raw, source, targetOverlayId);
    case "follow":
      return normalizeFollowEvent(raw, source, targetOverlayId);
    case "like":
      return normalizeLikeEvent(raw, source, targetOverlayId);
    case "share":
      return normalizeShareEvent(raw, source, targetOverlayId);
    case "subscribe":
      return normalizeSubscribeEvent(raw, source, targetOverlayId);
    default:
      return null;
  }
}
