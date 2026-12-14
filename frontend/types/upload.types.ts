export type UploadStatus = "READY" | "UPLOADING" | "SUCCESS" | "FAILED";

export interface SelectedMedia {
  id: string;
  file: File;
  previewUrl: string | null;
  status: UploadStatus;
  error?: string;
}

export interface UploadedFile {
  filename: string;
  originalName?: string;
  type: "PHOTO" | "VIDEO";
  size: number;
  status: "SUCCESS";
}

export interface FailedFile {
  filename: string;
  type: "PHOTO" | "VIDEO" | "UNKNOWN";
  size: number;
  status: "FAILED";
  error: string;
}

export interface UploadResponse {
  success: boolean;
  message: string;
  uploadedFiles: UploadedFile[];
  failedFiles: FailedFile[];
}
