#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";

const TARGET_IP = "127.0.0.1";
const TARGET_HOST = "oms.local";

function getHostsFilePath() {
  if (process.platform === "win32") {
    const systemRoot = process.env.SystemRoot || "C:\\Windows";
    return `${systemRoot}\\System32\\drivers\\etc\\hosts`;
  }
  return "/etc/hosts";
}

function parseActiveHostMapping(content, targetHostname) {
  const lines = content.split(/\r?\n/);
  const lowerTarget = targetHostname.toLowerCase();

  for (const rawLine of lines) {
    const commentIndex = rawLine.indexOf("#");
    const cleanLine = (
      commentIndex === -1 ? rawLine : rawLine.slice(0, commentIndex)
    ).trim();

    if (!cleanLine) continue;

    const parts = cleanLine.split(/\s+/);
    if (parts.length < 2) continue;

    const ip = parts[0];
    const hostnames = parts.slice(1).map((h) => h.toLowerCase());
    if (hostnames.includes(lowerTarget)) {
      return { found: true, ip };
    }
  }

  return { found: false, ip: null };
}

function run() {
  const hostsPath = getHostsFilePath();
  console.log(`[Oh My Stream] Checking hosts file: ${hostsPath}`);

  let content = "";
  try {
    content = fs.readFileSync(hostsPath, "utf8");
  } catch (err) {
    console.error(`[Oh My Stream] Failed to read hosts file: ${err.message}`);
    process.exit(1);
  }

  const existing = parseActiveHostMapping(content, TARGET_HOST);

  if (existing.found) {
    if (existing.ip === TARGET_IP) {
      console.log(
        `[Oh My Stream] OK: "${TARGET_HOST}" is already mapped to ${TARGET_IP}. No changes made.`
      );
      process.exit(0);
    }

    console.warn(
      `[Oh My Stream] Warning: "${TARGET_HOST}" is already mapped to ${existing.ip} instead of ${TARGET_IP}.`
    );
    console.warn(
      "[Oh My Stream] Existing entry was left untouched. Please review your hosts file manually if needed."
    );
    process.exit(1);
  }

  const lineEnding = content.includes("\r\n") ? "\r\n" : os.EOL;
  const needsLeadingNewline =
    content.length > 0 && !content.endsWith("\n") && !content.endsWith("\r");
  const entry = `${needsLeadingNewline ? lineEnding : ""}${TARGET_IP} ${TARGET_HOST}${lineEnding}`;

  try {
    fs.appendFileSync(hostsPath, entry, "utf8");
    console.log(
      `[Oh My Stream] Success: Added "${TARGET_IP} ${TARGET_HOST}" to ${hostsPath}.`
    );
    console.log(
      "[Oh My Stream] You can now access Oh My Stream at http://oms.local:5173"
    );
  } catch (err) {
    if (err && (err.code === "EACCES" || err.code === "EPERM")) {
      console.error(
        `[Oh My Stream] Permission denied when updating ${hostsPath}.`
      );
      if (process.platform === "win32") {
        console.error(
          "[Oh My Stream] Administrator permission is required. Please open Command Prompt or PowerShell as Administrator and run:"
        );
        console.error("  npm run setup:host");
      } else {
        console.error(
          "[Oh My Stream] Elevated permission is required. Please run with sudo:"
        );
        console.error("  sudo node scripts/setup-local-host.js");
      }
      process.exit(1);
    }

    console.error(`[Oh My Stream] Failed to update hosts file: ${err.message}`);
    process.exit(1);
  }
}

run();
