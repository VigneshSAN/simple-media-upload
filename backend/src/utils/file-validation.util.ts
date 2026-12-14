import fs from "node:fs";
import path from "node:path";

export type MediaType = "PHOTO" | "VIDEO";

const PHOTO_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".gif"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".mkv", ".webm"]);

export function classifyFilename(filename: string): MediaType | null {
  const extension = path.extname(filename).toLowerCase();
  if (PHOTO_EXTENSIONS.has(extension)) return "PHOTO";
  if (VIDEO_EXTENSIONS.has(extension)) return "VIDEO";
  return null;
}

export function validateMediaFile(file: Express.Multer.File): string | null {
  const type = classifyFilename(file.originalname);
  if (!type) return "Unsupported file type";

  const descriptor = fs.openSync(file.path, "r");
  const signature = Buffer.alloc(12);
  fs.readSync(descriptor, signature, 0, signature.length, 0);
  fs.closeSync(descriptor);
  if (type === "PHOTO") {
    const jpeg = signature[0] === 0xff && signature[1] === 0xd8;
    const png = signature.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const gif = signature.subarray(0, 3).toString("ascii").startsWith("GIF");
    const webp = signature.subarray(0, 4).toString("ascii") === "RIFF" &&
      signature.subarray(8, 12).toString("ascii") === "WEBP";
    const heif = signature.subarray(4, 12).toString("ascii").includes("HEIC") ||
      signature.subarray(4, 12).toString("ascii").includes("HEIF") ||
      signature.subarray(4, 12).toString("ascii").includes("MIF1");
    if (!jpeg && !png && !gif && !webp && !heif) return "File content does not match a supported photo format";
  } else {
    const mp4 = signature.subarray(4, 8).toString("ascii") === "ftyp";
    const webm = signature.subarray(0, 4).toString("hex") === "1a45dfa3";
    const mkv = webm;
    const mov = mp4;
    if (!mp4 && !webm && !mkv && !mov) return "File content does not match a supported video format";
  }
  return null;
}
