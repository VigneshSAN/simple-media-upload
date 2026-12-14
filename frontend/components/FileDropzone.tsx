"use client";

import { ImagePlus, UploadCloud } from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";

interface Props {
  onFiles: (files: File[]) => void;
  onSelectingChange: (selecting: boolean) => void;
  disabled: boolean;
}

export default function FileDropzone({ onFiles, onSelectingChange, disabled }: Props) {
  const combinedRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const inputs = [combinedRef.current, photoRef.current, videoRef.current];
    const handleCancel = () => onSelectingChange(false);
    inputs.forEach((input) => input?.addEventListener("cancel", handleCancel));
    return () => inputs.forEach((input) => input?.removeEventListener("cancel", handleCancel));
  }, [onSelectingChange]);

  const acceptFiles = (files: FileList | null) => {
    if (files) onFiles(Array.from(files));
  };

  const chooseFiles = (input: HTMLInputElement | null) => {
    if (!input) return;
    onSelectingChange(true);
    input.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    try {
      acceptFiles(event.currentTarget.files);
    } finally {
      event.currentTarget.value = "";
      onSelectingChange(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) acceptFiles(event.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 border-dashed px-5 py-7 text-center transition-all duration-200 sm:px-8 sm:py-9 ${
        dragging ? "border-indigo-500 bg-indigo-50 shadow-inner" : "border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-white to-cyan-50"
      } ${disabled ? "opacity-60" : ""}`}
    >
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-600 shadow-md shadow-indigo-100">
        <UploadCloud className="h-7 w-7" strokeWidth={1.8} />
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => chooseFiles(combinedRef.current)}
        className="mt-4 min-h-11 rounded-lg px-2 text-sm font-bold text-slate-800 transition hover:text-indigo-700 disabled:cursor-not-allowed sm:text-base"
      >
        Choose photos or videos
      </button>
      <p className="mt-1 text-xs leading-5 text-slate-500">JPG, PNG, HEIC, GIF, MP4, MOV, MKV, WebM</p>
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" disabled={disabled} onClick={() => chooseFiles(photoRef.current)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-indigo-100 bg-white/90 px-3 text-xs font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50">
          <ImagePlus className="h-4 w-4" /> Photos
        </button>
        <button type="button" disabled={disabled} onClick={() => chooseFiles(videoRef.current)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-indigo-100 bg-white/90 px-3 text-xs font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50">
          <UploadCloud className="h-4 w-4" /> Videos
        </button>
      </div>
      <input ref={combinedRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,video/mp4,video/quicktime,video/x-matroska,video/webm,.jpg,.jpeg,.png,.webp,.heic,.heif,.gif,.mp4,.mov,.mkv,.webm" multiple className="hidden" onChange={handleChange} />
      <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,.jpg,.jpeg,.png,.webp,.heic,.heif,.gif" multiple className="hidden" onChange={handleChange} />
      <input ref={videoRef} type="file" accept="video/mp4,video/quicktime,video/x-matroska,video/webm,.mp4,.mov,.mkv,.webm" multiple className="hidden" onChange={handleChange} />
    </div>
  );
}
