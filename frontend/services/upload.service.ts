import { UploadResponse } from "../types/upload.types";

export function uploadMedia(
  files: File[],
  onProgress: (percentage: number) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file, file.name));

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let response: UploadResponse;
      try {
        response = JSON.parse(xhr.responseText) as UploadResponse;
      } catch {
        reject(new Error(`The upload server returned an unexpected response (HTTP ${xhr.status}).`));
        return;
      }
      if (!response || typeof response !== "object") {
        reject(new Error("The upload server returned an invalid response."));
      } else if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(response.message || `Upload failed (HTTP ${xhr.status}).`));
      } else if (!Array.isArray(response.uploadedFiles) || !Array.isArray(response.failedFiles)) {
        reject(new Error("The upload server returned an invalid response."));
      } else resolve(response);
    };
    xhr.onerror = () => reject(new Error("Network interruption. Check that the laptop server is running."));
    xhr.onabort = () => reject(new Error("The upload was interrupted."));
    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  });
}
