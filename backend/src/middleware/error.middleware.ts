import multer from "multer";
import { ErrorRequestHandler } from "express";

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "A file exceeds the maximum allowed size"
      : "Invalid multipart upload";
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    res.status(status).json({ success: false, message, uploadedFiles: [], failedFiles: [] });
    return;
  }
  if (error instanceof Error && (
    error.message === "Unexpected end of form"
    || error.message === "Request aborted"
  )) {
    res.status(400).json({
      success: false,
      message: "Upload interrupted before it completed. Please retry.",
      uploadedFiles: [],
      failedFiles: [],
    });
    return;
  }
  if (error instanceof Error && "code" in error && error.code === "ENOSPC") {
    console.error("Upload failed: disk is full.", error);
    res.status(507).json({ success: false, message: "Not enough free disk space for this upload.", uploadedFiles: [], failedFiles: [] });
    return;
  }
  console.error("Upload request failed:", error);
  res.status(500).json({ success: false, message: "Server error", uploadedFiles: [], failedFiles: [] });
};
