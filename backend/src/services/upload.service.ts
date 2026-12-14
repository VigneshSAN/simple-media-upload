import fs from "node:fs";
import path from "node:path";
import { classifyFilename, validateMediaFile } from "../utils/file-validation.util";
import { isDiskSpaceAvailable, uniqueDestination } from "../utils/storage.util";

export interface UploadedFileResult {
  filename: string;
  originalName: string;
  type: "PHOTO" | "VIDEO";
  size: number;
  status: "SUCCESS";
  path: string;
}

export interface FailedFileResult {
  filename: string;
  type: "PHOTO" | "VIDEO" | "UNKNOWN";
  size: number;
  status: "FAILED";
  error: string;
}

export function processUploadedFiles(files: Express.Multer.File[]) {
  const uploadedFiles: UploadedFileResult[] = [];
  const failedFiles: FailedFileResult[] = [];

  for (const file of files) {
    const type = classifyFilename(file.originalname);
    try {
      if (!type) throw new Error("Unsupported file type");
      if (!isDiskSpaceAvailable(file.size)) throw new Error("Insufficient disk space");
      const validationError = validateMediaFile(file);
      if (validationError) throw new Error(validationError);

      const destination = uniqueDestination(file.path, file.originalname, type);
      fs.renameSync(file.path, destination);
      uploadedFiles.push({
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
