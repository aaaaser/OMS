import type { OmsTextItem } from "../types/workspace";

function generateTextItemId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `txt-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `txt-${Math.random().toString(36).slice(2, 10)}`;
}

export function createTextItem(
  text: string,
  overrides?: Partial<OmsTextItem>
): OmsTextItem {
  return {
    id: overrides?.id?.trim() || generateTextItemId(),
    text,
    ...(overrides?.fontFamily ? { fontFamily: overrides.fontFamily } : {}),
    ...(typeof overrides?.fontSize === "number"
      ? { fontSize: overrides.fontSize }
      : {}),
    ...(typeof overrides?.fontWeight === "number"
      ? { fontWeight: overrides.fontWeight }
      : {}),
    ...(overrides?.color ? { color: overrides.color } : {}),
    ...(typeof overrides?.opacity === "number"
      ? { opacity: overrides.opacity }
      : {}),
    ...(typeof overrides?.positionX === "number"
      ? { positionX: overrides.positionX }
      : {}),
    ...(typeof overrides?.positionY === "number"
      ? { positionY: overrides.positionY }
      : {}),
    ...(typeof overrides?.shadowEnabled === "boolean"
      ? { shadowEnabled: overrides.shadowEnabled }
      : {}),
    ...(typeof overrides?.glowEnabled === "boolean"
      ? { glowEnabled: overrides.glowEnabled }
      : {}),
    ...(overrides?.glowColor ? { glowColor: overrides.glowColor } : {}),
    updatedAt: overrides?.updatedAt ?? new Date().toISOString(),
  };
}

export function ensureTextItems(
  items: string[],
  existing?: OmsTextItem[]
): { items: string[]; textItems: OmsTextItem[] } {
  const safeStrings = items.slice(0, 10);
  const existingList = Array.isArray(existing) ? existing : [];
  const usedIds = new Set<string>();

  const textItems: OmsTextItem[] = safeStrings.map((text, idx) => {
    const prev = existingList[idx];
    let id =
      prev && typeof prev.id === "string" && prev.id.trim()
        ? prev.id.trim()
        : generateTextItemId();
    if (usedIds.has(id)) {
      id = generateTextItemId();
    }
    usedIds.add(id);

    return createTextItem(text, {
      ...prev,
      id,
      text,
    });
  });

  return {
    items: textItems.map((entry) => entry.text),
    textItems,
  };
}

export function editTextItemById(
  list: OmsTextItem[],
  id: string,
  patch: Partial<OmsTextItem>
): { items: string[]; textItems: OmsTextItem[] } {
  const now = new Date().toISOString();
  const next = list.map((item) =>
    item.id === id
      ? {
          ...item,
          ...patch,
          id: item.id,
          updatedAt: now,
        }
      : item
  );
  return {
    items: next.map((entry) => entry.text),
    textItems: next,
  };
}

export function addTextItemToList(
  list: OmsTextItem[],
  text = "NEW TEXT ITEM",
  maxItems = 10
): { items: string[]; textItems: OmsTextItem[] } {
  if (list.length >= maxItems) {
    return {
      items: list.map((entry) => entry.text),
      textItems: list,
    };
  }
  const next = [...list, createTextItem(text)];
  return {
    items: next.map((entry) => entry.text),
    textItems: next,
  };
}

export function removeTextItemById(
  list: OmsTextItem[],
  id: string,
  minItems = 3
): { items: string[]; textItems: OmsTextItem[] } {
  if (list.length <= minItems) {
    return {
      items: list.map((entry) => entry.text),
      textItems: list,
    };
  }
  const next = list.filter((item) => item.id !== id);
  return {
    items: next.map((entry) => entry.text),
    textItems: next,
  };
}

export function moveTextItemById(
  list: OmsTextItem[],
  id: string,
  delta: -1 | 1
): { items: string[]; textItems: OmsTextItem[] } {
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) {
    return {
      items: list.map((entry) => entry.text),
      textItems: list,
    };
  }
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= list.length) {
    return {
      items: list.map((entry) => entry.text),
      textItems: list,
    };
  }
  const next = [...list];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return {
    items: next.map((entry) => entry.text),
    textItems: next,
  };
}
