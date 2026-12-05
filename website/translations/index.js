import {
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES,
  SUPPORTED_LANGUAGES,
} from "./languages.js";
import { ID_TRANSLATIONS } from "./id.js";
import { EN_TRANSLATIONS } from "./en.js";

export const STORAGE_KEY = "oms_website_lang";

export const TRANSLATION_DICTIONARIES = {
  id: ID_TRANSLATIONS,
  en: EN_TRANSLATIONS,
};

export function isSupportedLanguage(code) {
  return typeof code === "string" && LANGUAGE_CODES.includes(code);
}

export function getLanguageMeta(code) {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ||
    SUPPORTED_LANGUAGES[0]
  );
}

export function getDictionary(code) {
  return TRANSLATION_DICTIONARIES[code] || TRANSLATION_DICTIONARIES[DEFAULT_LANGUAGE];
}

export function getLocaleFromPath(pathname) {
  const clean = (pathname || "/").replace(/^\/+/, "");
  const firstSegment = clean.split("/")[0]?.toLowerCase();
  return isSupportedLanguage(firstSegment) ? firstSegment : null;
}

export function stripLocalePrefix(pathname) {
  const clean = pathname || "/";
  const locale = getLocaleFromPath(clean);
  if (!locale) return clean.startsWith("/") ? clean : `/${clean}`;
  const stripped = clean.replace(new RegExp(`^/${locale}(?=/|$)`, "i"), "");
  return stripped || "/";
}

export function getLocalizedPath(pathname, targetLang) {
  const lang = isSupportedLanguage(targetLang) ? targetLang : DEFAULT_LANGUAGE;
  let routePart = stripLocalePrefix(pathname);

  // Normalize alias paths to canonical localized paths
  if (routePart === "/docs" || routePart === "/docs/") {
    routePart = "/documentation/";
  }

  if (routePart === "/" || routePart === "/index.html") {
    return `/${lang}/`;
  }

  const normalized = routePart.startsWith("/") ? routePart : `/${routePart}`;
  return `/${lang}${normalized.endsWith("/") ? normalized : `${normalized}/`}`;
}

export function getSavedLanguage() {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isSupportedLanguage(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveLanguagePreference(lang) {
  if (typeof window === "undefined" || !isSupportedLanguage(lang)) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function detectBrowserLanguage() {
  if (typeof navigator === "undefined") return DEFAULT_LANGUAGE;
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language];

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const base = raw.toLowerCase().split("-")[0];
    if (isSupportedLanguage(base)) {
      return base;
    }
  }
  return DEFAULT_LANGUAGE;
}

/**
 * Resolves visitor's preferred language:
 * 1. Explicit stored manual preference always wins (never overridden by browser language).
 * 2. Otherwise checks browser language if supported.
 * 3. Falls back to Indonesian ("id").
 */
export function resolvePreferredLanguage() {
  const saved = getSavedLanguage();
  if (saved) return saved;
  return detectBrowserLanguage();
}
