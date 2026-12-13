import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface OmsUserDataPaths {
  userDataDir: string;
  workspaceDir: string;
  draftsDir: string;
  backupsDir: string;
  stylesDir: string;
  configDir: string;
  songRequestDir: string;
  songRequestBackupsDir: string;
  isExternalToAppRoot: boolean;
}

function canWriteDirectory(targetDir: string): boolean {
  try {
    fs.mkdirSync(targetDir, { recursive: true });
    const probeFile = path.join(targetDir, `.oms-write-test-${process.pid}`);
    fs.writeFileSync(probeFile, "ok", "utf8");
    fs.unlinkSync(probeFile);
    return true;
  } catch {
    return false;
  }
}

export function resolveOmsUserDataDir(appRoot: string): string {
  const candidates: string[] = [];

  const envOverride = process.env.OMS_DATA_DIR?.trim();
  if (envOverride) {
    candidates.push(path.resolve(envOverride));
  }

  if (process.platform === "win32") {
    const appData =
      process.env.APPDATA?.trim() ||
      path.join(os.homedir(), "AppData", "Roaming");
    candidates.push(path.join(appData, "OhMyStream"));
    if (process.env.LOCALAPPDATA?.trim()) {
      candidates.push(path.join(process.env.LOCALAPPDATA.trim(), "OhMyStream"));
    }
  } else if (process.platform === "darwin") {
    candidates.push(
      path.join(os.homedir(), "Library", "Application Support", "OhMyStream")
    );
  } else {
    const xdgDataHome = process.env.XDG_DATA_HOME?.trim();
    if (xdgDataHome) {
      candidates.push(path.join(xdgDataHome, "OhMyStream"));
    }
    candidates.push(path.join(os.homedir(), ".local", "share", "OhMyStream"));
  }

  candidates.push(path.join(os.tmpdir(), "OhMyStream"));

  for (const candidate of candidates) {
    if (canWriteDirectory(candidate)) {
      return candidate;
    }
  }

  const fallback = path.join(appRoot, ".oms-user-data");
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

export function resolveOmsUserDataPaths(appRoot: string): OmsUserDataPaths {
  const userDataDir = resolveOmsUserDataDir(appRoot);
  const workspaceDir = path.join(userDataDir, "workspace");
  const draftsDir = path.join(workspaceDir, "drafts");
  const backupsDir = path.join(workspaceDir, "backups");
  const stylesDir = path.join(userDataDir, "styles");
  const configDir = path.join(userDataDir, "config");
  const songRequestDir = path.join(userDataDir, "data", "song-request");
  const songRequestBackupsDir = path.join(songRequestDir, "backups");

  for (const dir of [
    userDataDir,
    workspaceDir,
    draftsDir,
    backupsDir,
    stylesDir,
    configDir,
    songRequestDir,
    songRequestBackupsDir,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const resolvedAppRoot = path.resolve(appRoot);
  const resolvedUserDir = path.resolve(userDataDir);
  const isExternalToAppRoot =
    resolvedUserDir !== resolvedAppRoot &&
    !resolvedUserDir.startsWith(resolvedAppRoot + path.sep);

  return {
    userDataDir: resolvedUserDir,
    workspaceDir,
    draftsDir,
    backupsDir,
    stylesDir,
    configDir,
    songRequestDir,
    songRequestBackupsDir,
    isExternalToAppRoot,
  };
}
