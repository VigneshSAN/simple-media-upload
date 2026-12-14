import fs from "node:fs";
import path from "node:path";
import { classifyFilename, validateMediaFile } from "../utils/file-validation.util";
import { uniqueDestination } from "../utils/storage.util";

export interface UploadedFileResult {
  index: number;
  filename: string;
  originalName: string;
  type: "PHOTO" | "VIDEO";
  size: number;
  status: "SUCCESS";
  path: string;
}

export interface FailedFileResult {
  index: number;
  filename: string;
  type: "PHOTO" | "VIDEO" | "UNKNOWN";
  size: number;
  status: "FAILED";
  error: string;
}

export function processUploadedFiles(files: Express.Multer.File[]) {
  const uploadedFiles: UploadedFileResult[] = [];
  const failedFiles: FailedFileResult[] = [];

  for (const [index, file] of files.entries()) {
    const type = classifyFilename(file.originalname);
    try {
      if (!type) throw new Error("Unsupported file type");
      const validationError = validateMediaFile(file);
      if (validationError) throw new Error(validationError);

      const destination = uniqueDestination(file.path, file.originalname, type);
      fs.renameSync(file.path, destination);
      uploadedFiles.push({
        index,
        filename: path.basename(destination),
        originalName: file.originalname,
        type,
        size: file.size,
        status: "SUCCESS",
        path: destination,
      });
    } catch (error) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      failedFiles.push({
        index,
        filename: file.originalname,
        type: type || "UNKNOWN",
        size: file.size,
        status: "FAILED",
        error: error instanceof Error ? error.message : "Upload failed",
      });
    }
  }
  return { uploadedFiles, failedFiles };
}
