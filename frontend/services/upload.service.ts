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
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== XMLHttpRequest.DONE) return;
      try {
        const response = JSON.parse(xhr.responseText) as UploadResponse;
        if (xhr.status >= 200 && xhr.status < 300) resolve(response);
        else if (xhr.status === 207) resolve(response);
        else reject(new Error(response.message || "Upload failed"));
      } catch {
        reject(new Error("The server returned an invalid response"));
      }
    };
    xhr.onerror = () => reject(new Error("Network interruption. Check that the laptop server is running."));
    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  });
}
