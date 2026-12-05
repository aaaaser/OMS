import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OMS_SITE_CONFIG } from "../config/site-config.js";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../translations/languages.js";
import { TRANSLATION_DICTIONARIES } from "../translations/index.js";
import {
  PAGE_DEFINITIONS,
  render404Page,
  renderLegacyRouteRedirect,
  renderLocaleAliasRedirect,
  renderLocalizedPage,
  renderMultilingualSitemap,
  renderRobotsTxt,
  renderRootRedirectPage,
} from "./render-pages.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const STATIC_ENTRIES = [
  "assets",
  "config",
  "css",
  "downloads",
  "js",
  "translations",
  "vercel.json",
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function writeOut(relPath, content) {
  const fullPath = path.join(distDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function validateDictionaryParity() {
  const errors = [];
  const base = TRANSLATION_DICTIONARIES[DEFAULT_LANGUAGE];

  function compareShape(refNode, targetNode, keyPath, targetLang) {
    if (refNode === null || refNode === undefined) return;

    if (typeof refNode === "string") {
      if (typeof targetNode !== "string" || targetNode.trim().length === 0) {
        errors.push(`[i18n:${targetLang}] Missing or empty string at "${keyPath}"`);
      }
      return;
    }

    if (typeof refNode === "boolean" || typeof refNode === "number") {
      if (typeof targetNode !== typeof refNode) {
        errors.push(`[i18n:${targetLang}] Type mismatch at "${keyPath}"`);
      }
      return;
    }

    if (Array.isArray(refNode)) {
      if (!Array.isArray(targetNode) || targetNode.length !== refNode.length) {
        errors.push(
          `[i18n:${targetLang}] Array length mismatch at "${keyPath}" (expected ${refNode.length}, got ${
            Array.isArray(targetNode) ? targetNode.length : typeof targetNode
          })`
        );
        return;
      }
      for (let i = 0; i < refNode.length; i += 1) {
        compareShape(refNode[i], targetNode[i], `${keyPath}[${i}]`, targetLang);
      }
      return;
    }

    if (typeof refNode === "object") {
      if (!targetNode || typeof targetNode !== "object" || Array.isArray(targetNode)) {
        errors.push(`[i18n:${targetLang}] Missing object at "${keyPath}"`);
        return;
      }
      for (const key of Object.keys(refNode)) {
        if (!(key in targetNode)) {
          errors.push(`[i18n:${targetLang}] Missing key "${keyPath}.${key}"`);
          continue;
        }
        compareShape(refNode[key], targetNode[key], `${keyPath}.${key}`, targetLang);
      }
      for (const extraKey of Object.keys(targetNode)) {
        if (!(extraKey in refNode)) {
          errors.push(`[i18n:${targetLang}] Unexpected extra key "${keyPath}.${extraKey}"`);
        }
      }
    }
  }

  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = TRANSLATION_DICTIONARIES[lang.code];
    if (!dict) {
      errors.push(`Missing translation dictionary for "${lang.code}"`);
      continue;
    }
    if (lang.code !== DEFAULT_LANGUAGE) {
      compareShape(base, dict, "root", lang.code);
    }
  }

  return errors;
}

function collectHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      collectHtmlFiles(full, out);
    } else if (entry.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function resolveRouteOrAsset(cleanPath) {
  if (!cleanPath || cleanPath === "/") {
    return fs.existsSync(path.join(distDir, "index.html"));
  }
  const rel = cleanPath.replace(/^\/+/, "").replace(/\/+$/, "");
  const direct = path.join(distDir, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return true;
  }
  const dirIndex = path.join(distDir, rel, "index.html");
  if (fs.existsSync(dirIndex)) {
    return true;
  }
  const htmlFile = path.join(distDir, `${rel}.html`);
  if (fs.existsSync(htmlFile)) {
    return true;
  }
  return false;
}

function validateBuildOutput() {
  const errors = [];
  const siteUrl = OMS_SITE_CONFIG.siteUrl.replace(/\/+$/, "");

  const requiredFiles = ["index.html", "404.html", "robots.txt", "sitemap.xml"];
  for (const reqFile of requiredFiles) {
    if (!fs.existsSync(path.join(distDir, reqFile))) {
      errors.push(`Missing required root file: ${reqFile}`);
    }
  }

  // Validate all localized pages
  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = TRANSLATION_DICTIONARIES[lang.code];
    for (const page of PAGE_DEFINITIONS) {
      const relOut = page.routeSegment
        ? path.join(lang.code, page.routeSegment, "index.html")
        : path.join(lang.code, "index.html");
      const fullPath = path.join(distDir, relOut);
      if (!fs.existsSync(fullPath)) {
        errors.push(`Missing localized page: ${relOut}`);
        continue;
      }

      const html = fs.readFileSync(fullPath, "utf8");
      if (!new RegExp(`<html\\s+lang="${lang.code}"`, "i").test(html)) {
        errors.push(`${relOut}: missing or mismatched <html lang="${lang.code}">`);
      }

      const expectedRoute = page.routeSegment
        ? `/${lang.code}/${page.routeSegment}/`
        : `/${lang.code}/`;
      const expectedCanonical = `${siteUrl}${expectedRoute}`;
      if (!html.includes(`<link rel="canonical" href="${expectedCanonical}" />`)) {
        errors.push(`${relOut}: missing canonical ${expectedCanonical}`);
      }

      if (!html.includes(`hreflang="x-default"`)) {
        errors.push(`${relOut}: missing hreflang="x-default"`);
      }
      for (const alt of SUPPORTED_LANGUAGES) {
        if (!html.includes(`hreflang="${alt.hreflang}"`)) {
          errors.push(`${relOut}: missing hreflang="${alt.hreflang}"`);
        }
      }

      if (!html.includes(`<meta property="og:locale" content="${lang.ogLocale}" />`)) {
        errors.push(`${relOut}: missing og:locale ${lang.ogLocale}`);
      }

      // Guard against mixed-language nav leakage
      const navMatch = html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/i);
      const navMarkup = navMatch ? navMatch[0] : "";
      if (!navMarkup.includes(`>${dict.nav.features}</a>`)) {
        errors.push(`${relOut}: desktop nav missing localized features label`);
      }
      if (!navMarkup.includes(`>${dict.nav.documentation}</a>`)) {
        errors.push(`${relOut}: desktop nav missing localized documentation label`);
      }
      for (const other of SUPPORTED_LANGUAGES) {
        if (other.code === lang.code) continue;
        const otherDict = TRANSLATION_DICTIONARIES[other.code];
        if (navMarkup.includes(`>${otherDict.nav.features}</a>`)) {
          errors.push(`${relOut}: mixed-language nav leak (${otherDict.nav.features})`);
        }
        if (navMarkup.includes(`>${otherDict.nav.documentation}</a>`)) {
          errors.push(`${relOut}: mixed-language nav leak (${otherDict.nav.documentation})`);
        }
      }
    }
  }

  // Validate all HTML files for title, description, and valid local refs
  const htmlFiles = collectHtmlFiles(distDir);
  const attrRegex = /(?<![-\w])(?:href|src)=["']([^"']+)["']/gi;

  for (const file of htmlFiles) {
    const relFile = path.relative(distDir, file);
    const html = fs.readFileSync(file, "utf8");

    if (!/<title>[^<]{5,}<\/title>/i.test(html)) {
      errors.push(`${relFile}: missing or too short <title>`);
    }
    if (!/<meta\s+name=["']description["']\s+content=["'][^"']{15,}["']/i.test(html)) {
      errors.push(`${relFile}: missing or too short meta description`);
    }

    let match;
    while ((match = attrRegex.exec(html)) !== null) {
      const target = match[1].trim();
      if (
        !target ||
        target.startsWith("#") ||
        target.startsWith("http://") ||
        target.startsWith("https://") ||
        target.startsWith("mailto:") ||
        target.startsWith("data:")
      ) {
        continue;
      }

      if (!target.startsWith("/")) {
        errors.push(`${relFile}: non-root-relative path detected (${target})`);
        continue;
      }

      const [pathPart] = target.split(/[?#]/);
      if (!resolveRouteOrAsset(pathPart)) {
        errors.push(`${relFile}: broken local reference "${target}"`);
      }
    }
  }

  return { errors, pageCount: htmlFiles.length };
}

export function buildWebsite({ silent = false } = {}) {
  const parityErrors = validateDictionaryParity();
  if (parityErrors.length > 0) {
    console.error("[website:build] Translation parity check failed:\n - " + parityErrors.join("\n - "));
    process.exit(1);
  }

  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  for (const entry of STATIC_ENTRIES) {
    const srcPath = path.join(rootDir, entry);
    if (!fs.existsSync(srcPath)) {
      console.error(`[website:build] Missing expected entry: ${entry}`);
      process.exit(1);
    }
    copyRecursive(srcPath, path.join(distDir, entry));
  }

  // Generate localized HTML pages for each supported language
  for (const lang of SUPPORTED_LANGUAGES) {
    for (const page of PAGE_DEFINITIONS) {
      const outPath = page.routeSegment
        ? path.join(lang.code, page.routeSegment, "index.html")
        : path.join(lang.code, "index.html");
      const html = renderLocalizedPage({
        locale: lang.code,
        pageKey: page.key,
        routeSegment: page.routeSegment,
        ogImage: page.ogImage,
      });
      writeOut(outPath, html);
    }

    // Alias /<lang>/docs/ -> /<lang>/documentation/
    writeOut(
      path.join(lang.code, "docs", "index.html"),
      renderLocaleAliasRedirect(lang.code, "documentation")
    );
  }

  // Root & legacy unprefixed redirects honoring saved preference -> browser lang -> id
  writeOut("index.html", renderRootRedirectPage());
  for (const page of PAGE_DEFINITIONS) {
    if (!page.routeSegment) continue;
    writeOut(
      path.join(page.routeSegment, "index.html"),
      renderLegacyRouteRedirect(page.routeSegment)
    );
  }
  writeOut(path.join("docs", "index.html"), renderLegacyRouteRedirect("documentation"));

  // Custom localized 404, multilingual sitemap, and robots.txt
  writeOut("404.html", render404Page());
  writeOut("sitemap.xml", renderMultilingualSitemap());
  writeOut("robots.txt", renderRobotsTxt());

  const { errors, pageCount } = validateBuildOutput();
  if (errors.length > 0) {
    console.error("[website:build] Output verification failed:\n - " + errors.join("\n - "));
    process.exit(1);
  }

  if (!silent) {
    console.log(
      `[website:build] Verified ${pageCount} HTML pages across ${SUPPORTED_LANGUAGES.length} languages (${SUPPORTED_LANGUAGES.map(
        (l) => l.code
      ).join(", ")}), multilingual sitemap, and local assets -> ${distDir}`
    );
  }
}

const isCliRun =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCliRun) {
  buildWebsite();
}
