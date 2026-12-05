import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const INCLUDE_ENTRIES = [
  "index.html",
  "404.html",
  "robots.txt",
  "sitemap.xml",
  "vercel.json",
  "features",
  "styles",
  "download",
  "docs",
  "changelog",
  "about",
  "assets",
  "config",
  "css",
  "js",
  "downloads",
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
  const rel = cleanPath.replace(/^\/+/, "");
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

function validateBuild() {
  const errors = [];
  const requiredFiles = ["index.html", "404.html", "robots.txt", "sitemap.xml"];
  for (const reqFile of requiredFiles) {
    if (!fs.existsSync(path.join(distDir, reqFile))) {
      errors.push(`Missing required root file: ${reqFile}`);
    }
  }

  const htmlFiles = collectHtmlFiles(distDir);
  if (htmlFiles.length === 0) {
    errors.push("No HTML files found in dist/.");
  }

  const attrRegex = /(?<![-\w])(?:href|src)=["']([^"']+)["']/gi;
  for (const file of htmlFiles) {
    const relFile = path.relative(distDir, file);
    const html = fs.readFileSync(file, "utf8");

    if (!/<title>[^<]{5,}<\/title>/i.test(html)) {
      errors.push(`${relFile}: missing or too short <title>`);
    }
    if (!/<meta\s+name=["']description["']\s+content=["'][^"']{20,}["']/i.test(html)) {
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

  if (errors.length > 0) {
    console.error("[website:build] Verification failed:\n - " + errors.join("\n - "));
    process.exit(1);
  }

  console.log(
    `[website:build] Verified ${htmlFiles.length} HTML pages, SEO files, and local asset paths -> ${distDir}`
  );
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const entry of INCLUDE_ENTRIES) {
  const srcPath = path.join(rootDir, entry);
  if (!fs.existsSync(srcPath)) {
    console.error(`[website:build] Missing expected entry: ${entry}`);
    process.exit(1);
  }
  copyRecursive(srcPath, path.join(distDir, entry));
}

validateBuild();
