import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { MAX_FILE_SIZE, UPLOAD_DIR } from "../config/environment";
import { RequestHandler } from "express";
import { isDiskSpaceAvailable } from "../utils/storage.util";

const tempDirectory = path.join(UPLOAD_DIR, "Temp");
fs.mkdirSync(tempDirectory, { recursive: true });

export const checkUploadSpace: RequestHandler = (req, res, next) => {
  const length = req.get("content-length");
  if (length && /^\d+$/.test(length)) {
    const bytes = Number(length);
    if (!Number.isSafeInteger(bytes) || !isDiskSpaceAvailable(bytes)) {
      req.resume();
      res.status(507).json({
        success: false,
        message: "Not enough free disk space for this upload.",
        uploadedFiles: [],
        failedFiles: [],
      });
      return;
    }
  }
  next();
};

export const uploadMiddleware = multer({
  dest: tempDirectory,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 100,
  },
});
