import os from "node:os";
import path from "node:path";

export const PORT = Number(process.env.PORT || 4000);
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(os.homedir(), "MediaUploads");
export const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE || 2 * 1024 * 1024 * 1024);
