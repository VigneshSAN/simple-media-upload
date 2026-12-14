import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { UPLOAD_DIR } from "../config/environment";
import { MediaType } from "./file-validation.util";

export function ensureStorageDirectories(): void {
  for (const directory of [
    UPLOAD_DIR,
    path.join(UPLOAD_DIR, "Photos"),
    path.join(UPLOAD_DIR, "Videos"),
    path.join(UPLOAD_DIR, "Temp"),
  ]) fs.mkdirSync(directory, { recursive: true });
}

export function isDiskSpaceAvailable(requiredBytes: number): boolean {
  try {
    const stats = fs.statfsSync(UPLOAD_DIR);
    const available = stats.bavail * stats.bsize;
    return available > requiredBytes + 128 * 1024 * 1024;
  } catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOSYS" || error.code === "ENOTSUP")) {
      console.warn("Disk-space checks are unavailable on this filesystem.");
      return true;
    }
    throw error;
  }
}

export function safeBaseName(filename: string): string {
  const base = path.basename(filename).replace(/[\u0000-\u001f<>:"/\\|?*]/g, "_").trim();
  return base || "media";
}

export function uniqueDestination(tempPath: string, originalName: string, type: MediaType): string {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const folder = type === "PHOTO" ? "Photos" : "Videos";
  const destinationDirectory = path.join(UPLOAD_DIR, folder, year, month);
  fs.mkdirSync(destinationDirectory, { recursive: true });

  const safeName = safeBaseName(originalName);
  const extension = path.extname(safeName);
  const stem = path.basename(safeName, extension);
  let candidate = path.join(destinationDirectory, safeName);
  let index = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(destinationDirectory, `${stem}-${index}${extension}`);
    index += 1;
  }
  return candidate;
}

export function getLanIpv4(): string | null {
  const interfaces = os.networkInterfaces();
  for (const values of Object.values(interfaces)) {
    for (const address of values || []) {
      if (address.family === "IPv4" && !address.internal) return address.address;
    }
  }
  return null;
}
