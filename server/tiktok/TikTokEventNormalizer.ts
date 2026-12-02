import crypto from "node:crypto";
import type { OMSEventSource, OMSGiftEvent } from "../../src/types/tiktok.ts";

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
  source: OMSEventSource = "tiktok"
): OMSGiftEvent {
  const msg = asRecord(raw);
  const user = asRecord(msg.user);
  const common = asRecord(msg.common);
  const eventMeta = asRecord(msg.event);
  const gift = asRecord(msg.gift);
  const giftDetails = asRecord(msg.giftDetails);
  const extendedGiftInfo = asRecord(msg.extendedGiftInfo);

  const rawUsername =
    pickString(
      user.uniqueId,
      msg.uniqueId,
      user.nickname,
      msg.nickname,
      msg.username
    ) ?? "unknown_user";
  const username = rawUsername.replace(/^@+/, "");

  const giftName =
    pickString(
      extendedGiftInfo.name,
      gift.name,
      giftDetails.giftName,
      msg.giftName
    ) ?? "Gift";

  const quantity =
    pickNumber(msg.repeatCount, msg.comboCount, msg.quantity) ?? 1;

  const rawMsgId = pickString(
    common.msgId,
    eventMeta.msgId,
    msg.msgId,
    msg.id
  );
  const uniqueSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const id = rawMsgId
    ? `evt_${rawMsgId}_${quantity}`
    : `evt_${uniqueSuffix}`;

  const timestamp = Date.now();

  return {
    id,
    type: "gift",
    username,
    giftName,
    quantity,
    timestamp,
    source,
  };
}
