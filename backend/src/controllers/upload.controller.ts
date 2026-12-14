import { Request, Response } from "express";
import { processUploadedFiles } from "../services/upload.service";

export function uploadFiles(req: Request, res: Response): void {
  const files = req.files as Express.Multer.File[] | undefined;
  if (!files || files.length === 0) {
    res.status(400).json({ success: false, message: "No files were provided", uploadedFiles: [], failedFiles: [] });
    return;
  }

  const result = processUploadedFiles(files);
  const success = result.failedFiles.length === 0;
  res.status(success ? 200 : 207).json({
    success,
    message: success
      ? "Files uploaded successfully"
      : result.uploadedFiles.length > 0
        ? "Some files uploaded successfully"
        : "Files could not be uploaded",
    uploadedFiles: result.uploadedFiles,
    failedFiles: result.failedFiles,
  });
}
