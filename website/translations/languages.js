/**
 * Supported Website Languages Registry
 *
 * Add new languages by appending an entry here and adding a matching
 * dictionary file in `website/translations/<code >.js`.
 */

export const DEFAULT_LANGUAGE = "id";

export const SUPPORTED_LANGUAGES = [
  {
    code: "id",
    hreflang: "id-ID",
    ogLocale: "id_ID",
    flag: "🇮🇩",
    nativeName: "Bahasa Indonesia",
    shortCode: "ID",
  },
  {
    code: "en",
    hreflang: "en",
    ogLocale: "en_US",
    flag: "🇬🇧",
    nativeName: "English",
    shortCode: "EN",
  },
];

export const LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((lang) => lang.code);
