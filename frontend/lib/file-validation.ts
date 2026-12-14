const photoExtensions = ["jpg", "jpeg", "png", "webp", "heic", "heif", "gif"];
const videoExtensions = ["mp4", "mov", "mkv", "webm"];

export function isSupportedMedia(file: File): boolean {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  return photoExtensions.includes(extension) || videoExtensions.includes(extension);
}
