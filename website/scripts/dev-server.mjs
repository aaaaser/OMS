import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const useDist = process.argv.includes("--dist");
const serveRoot = useDist ? path.join(rootDir, "dist") : rootDir;
const port = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".omsstyle": "application/json; charset=utf-8",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]).replace(/\/+$/, "") || "/";
  if (clean === "/") {
    return path.join(serveRoot, "index.html");
  }
  const rel = clean.replace(/^\/+/, "");
  const safePath = path.resolve(serveRoot, rel);
  if (!safePath.startsWith(serveRoot + path.sep) && safePath !== serveRoot) {
    return null;
  }

  if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
    return safePath;
  }

  const indexCandidate = path.join(safePath, "index.html");
  if (fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) {
    return indexCandidate;
  }

  const htmlCandidate = `${safePath}.html`;
  if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
    return htmlCandidate;
  }

  return null;
}

const server = http.createServer((req, res) => {
  const resolved = resolveFile(req.url || "/");
  if (resolved) {
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    fs.createReadStream(resolved).pipe(res);
    return;
  }

  const notFoundPage = path.join(serveRoot, "404.html");
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
  if (fs.existsSync(notFoundPage)) {
    fs.createReadStream(notFoundPage).pipe(res);
  } else {
    res.end("404 Not Found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(
    `[OMS Website] Serving ${serveRoot} at http://127.0.0.1:${port}/`
  );
});
