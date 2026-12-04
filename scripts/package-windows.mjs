import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const outDir = path.join(appRoot, "release", "OMS-win64");

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

const serverBundle = path.join(appRoot, "dist-server", "server.mjs");
const distDir = path.join(appRoot, "dist");

if (!fs.existsSync(serverBundle) || !fs.existsSync(distDir)) {
  console.error(
    "[package:win] Missing dist/ or dist-server/server.mjs. Run `npm run build:prod` first."
  );
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(
  path.join(appRoot, "Start OMS.bat"),
  path.join(outDir, "Start OMS.bat")
);
fs.mkdirSync(path.join(outDir, "scripts"), { recursive: true });
fs.copyFileSync(
  path.join(appRoot, "scripts", "launch-oms.mjs"),
  path.join(outDir, "scripts", "launch-oms.mjs")
);

copyRecursive(distDir, path.join(outDir, "dist"));
copyRecursive(path.join(appRoot, "dist-server"), path.join(outDir, "dist-server"));
copyRecursive(path.join(appRoot, "config"), path.join(outDir, "config"));
copyRecursive(path.join(appRoot, "styles"), path.join(outDir, "styles"));
fs.mkdirSync(path.join(outDir, "logs"), { recursive: true });
fs.writeFileSync(path.join(outDir, "logs", ".gitkeep"), "", "utf8");

// Write minimal production package.json excluding devDependencies
const rootPkg = JSON.parse(
  fs.readFileSync(path.join(appRoot, "package.json"), "utf8")
);
const prodDeps = { ...(rootPkg.dependencies ?? {}) };
delete prodDeps["@tailwindcss/vite"];
delete prodDeps["@vitejs/plugin-react"];
delete prodDeps["vite"];
delete prodDeps["@types/ws"];

const releasePkg = {
  name: "oh-my-stream",
  private: true,
  version: "0.1.0",
  type: "module",
  scripts: {
    start: "node scripts/launch-oms.mjs",
  },
  dependencies: prodDeps,
};

fs.writeFileSync(
  path.join(outDir, "package.json"),
  JSON.stringify(releasePkg, null, 2) + "\n",
  "utf8"
);

// Copy portable Windows Node runtime if placed in vendor/win-x64/node.exe
const vendorNode = path.join(appRoot, "vendor", "win-x64", "node.exe");
if (fs.existsSync(vendorNode)) {
  fs.mkdirSync(path.join(outDir, "runtime"), { recursive: true });
  fs.copyFileSync(vendorNode, path.join(outDir, "runtime", "node.exe"));
}

const readmeContent = `# Oh My Stream (Windows Local Web App)

## Cara Menjalankan
1. Pastikan Node.js LTS (>= 20) terpasang di Windows, atau letakkan \`node.exe\` ke folder \`runtime\\node.exe\`.
2. Jalankan \`npm install --omit=dev\` sekali di folder ini (jika \`node_modules\` belum disertakan), lalu jalankan \`npm run setup:host\` sebagai Administrator sekali bila \`oms.local\` belum dipetakan.
3. Klik dua kali \`Start OMS.bat\`.
4. Browser default Windows akan terbuka otomatis ke \`http://oms.local:3000/\`.
5. URL Browser Source TikTok LIVE Studio: \`http://oms.local:3000/overlay\` atau \`http://oms.local:3000/overlay/<type>/<id>\`.

## Konfigurasi & Log
- Port & auto-open browser: \`config\\oms.config.json\`
- File log error & aktivitas: \`logs\\oms.log\`
`;
fs.writeFileSync(path.join(outDir, "README.txt"), readmeContent, "utf8");

console.log(`[package:win] Packaged release folder created at: ${outDir}`);
