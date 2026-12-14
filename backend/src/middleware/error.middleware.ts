import multer from "multer";
import { ErrorRequestHandler } from "express";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "A file exceeds the maximum allowed size"
      : "Invalid multipart upload";
    res.status(413).json({ success: false, message, uploadedFiles: [], failedFiles: [] });
    return;
  }
  const message = error instanceof Error ? error.message : "An unexpected server error occurred";
  res.status(500).json({ success: false, message: "Server error", uploadedFiles: [], failedFiles: [] });
  void message;
};
