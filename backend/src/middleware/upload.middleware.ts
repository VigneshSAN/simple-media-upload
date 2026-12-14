import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { MAX_FILE_SIZE, UPLOAD_DIR } from "../config/environment";

const tempDirectory = path.join(UPLOAD_DIR, "Temp");
fs.mkdirSync(tempDirectory, { recursive: true });

export const uploadMiddleware = multer({
  dest: tempDirectory,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 100,
  },
});
