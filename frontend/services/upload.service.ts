import { UploadResponse } from "../types/upload.types";

export function uploadMedia(
  files: File[],
  onProgress: (percentage: number | null, bytesPerSecond: number | null) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file, file.name));

    let startedAt: number;
    xhr.upload.onprogress = (event) => {
      const elapsedSeconds = (performance.now() - startedAt) / 1000;
      const speed = elapsedSeconds > 0 ? event.loaded / elapsedSeconds : null;
      const percentage = event.lengthComputable && event.total > 0
        ? Math.min(event.loaded < event.total ? 99 : 100, Math.round((event.loaded / event.total) * 100))
        : null;
      onProgress(percentage, speed);
    };
    xhr.upload.onload = () => onProgress(null, null);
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
    startedAt = performance.now();
    xhr.send(formData);
  });
}
