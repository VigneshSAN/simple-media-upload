import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

function defaultUploadDirectory(): string {
  if (process.platform !== "win32") {
    return path.join(os.homedir(), "Downloads", "MediaUploads");
  }

  let downloads: string;
  try {
    downloads = execFileSync("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $folder = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads'); if ($null -eq $folder) { throw 'Downloads folder not found' }; $folder.Self.Path",
    ], { encoding: "utf8", windowsHide: true }).trim();
  } catch (error) {
    throw new Error("Could not locate the Windows Downloads folder. Set UPLOAD_DIR to a writable folder.", { cause: error });
  }
  if (!downloads) {
    throw new Error("Could not locate the Windows Downloads folder. Set UPLOAD_DIR to a writable folder.");
  }
  return path.join(downloads, "MediaUploads");
}

export const PORT = Number(process.env.PORT || 4000);
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : defaultUploadDirectory();

function maxFileSize(): number {
  if (process.env.MAX_FILE_SIZE === undefined) return Infinity;
  const size = Number(process.env.MAX_FILE_SIZE);
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error("MAX_FILE_SIZE must be a positive whole number of bytes.");
  }
  return size;
}

export const MAX_FILE_SIZE = maxFileSize();
