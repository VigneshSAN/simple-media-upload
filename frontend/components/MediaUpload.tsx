"use client";

import { CloudUpload, FolderCheck, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import FileDropzone from "./FileDropzone";
import SelectedFiles from "./SelectedFiles";
import UploadProgress from "./UploadProgress";
import UploadStatus from "./UploadStatus";
import { isSupportedMedia } from "../lib/file-validation";
import { uploadMedia } from "../services/upload.service";
import { SelectedMedia } from "../types/upload.types";

export default function MediaUpload() {
  const [items, setItems] = useState<SelectedMedia[]>([]);
  const [active, setActive] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState<number | null>(null);
  const [status, setStatus] = useState<{ message: string; success: boolean | null }>({ message: "", success: null });
  const itemsRef = useRef(items);

  useEffect(() => { itemsRef.current = items; }, [items]);

  useEffect(() => () => {
    itemsRef.current.forEach((item) => { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl); });
  }, []);

  useEffect(() => {
    if (!selecting && !active && !items.some((item) => item.status !== "SUCCESS")) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [selecting, active, items]);

  const addFiles = (files: File[]) => {
    const added: SelectedMedia[] = [];
    const rejected: string[] = [];
    files.forEach((file) => {
      if (!isSupportedMedia(file)) {
        rejected.push(file.name);
        return;
      }
      const previewUrl = file.type.startsWith("image/") || file.type.startsWith("video/")
        ? URL.createObjectURL(file)
        : null;
      added.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID?.() || Math.random()}`,
        file,
        previewUrl,
        status: "READY",
      });
    });
    setItems((current) => [...current, ...added]);
    setStatus(rejected.length
      ? { message: `Skipped unsupported files: ${rejected.join(", ")}`, success: false }
      : { message: "", success: null });
  };

  const removeItem = (id: string) => {
    setItems((current) => {
      const target = current.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return current.filter((item) => item.id !== id);
    });
  };

  const clearItems = () => {
    items.forEach((item) => { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl); });
    setItems([]);
    setProgress(0);
    setUploadSpeed(null);
    setStatus({ message: "", success: null });
  };

  const performUpload = async (targets: SelectedMedia[]) => {
    if (active || targets.length === 0) return;
    setActive(true);
    setProgress(0);
    setUploadSpeed(null);
    setStatus({ message: "", success: null });
    setItems((current) => current.map((item) =>
      targets.some((target) => target.id === item.id) ? { ...item, status: "UPLOADING", error: undefined } : item,
    ));

    const batchSize = 20;
    const totalBytes = targets.reduce((total, item) => total + item.file.size, 0);
    let completedBytes = 0;
    let uploadedCount = 0;
    let failedCount = 0;

    for (let offset = 0; offset < targets.length; offset += batchSize) {
      const batch = targets.slice(offset, offset + batchSize);
      const batchBytes = batch.reduce((total, item) => total + item.file.size, 0);

      try {
        const response = await uploadMedia(batch.map((item) => item.file), (percentage, bytesPerSecond) => {
          if (percentage !== null) {
            const uploadedInBatch = batchBytes * percentage / 100;
            setProgress(totalBytes > 0
              ? Math.min(99, Math.round((completedBytes + uploadedInBatch) * 100 / totalBytes))
              : 0);
          }
          setUploadSpeed(bytesPerSecond);
        });

        uploadedCount += response.uploadedFiles.length;
        failedCount += response.failedFiles.length;
        setItems((current) => current.map((item) => {
          const index = batch.findIndex((target) => target.id === item.id);
          if (index === -1) return item;
          const uploaded = response.uploadedFiles.find((file) => file.index === index);
          if (uploaded) return { ...item, status: "SUCCESS", error: undefined };
          const failed = response.failedFiles.find((file) => file.index === index);
          return { ...item, status: "FAILED", error: failed?.error || "Upload failed" };
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed";
        failedCount += batch.length;
        setItems((current) => current.map((item) =>
          batch.some((target) => target.id === item.id) ? { ...item, status: "FAILED", error: message } : item,
        ));
      }

      completedBytes += batchBytes;
      setProgress(totalBytes > 0 ? Math.round(completedBytes * 100 / totalBytes) : 100);
    }

    setStatus({
      message: failedCount === 0
        ? `${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded successfully`
        : `${uploadedCount} uploaded · ${failedCount} failed`,
      success: failedCount === 0,
    });
    setUploadSpeed(null);
    setActive(false);
  };

  const retryFailed = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (target) void performUpload([target]);
  };

  const readyCount = items.filter((item) => item.status === "READY" || item.status === "FAILED").length;

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-[600px] flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      <section className="relative overflow-hidden rounded-[28px] border border-white/80 bg-white/90 px-4 py-6 shadow-card backdrop-blur-xl sm:px-8 sm:py-9">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400" />
        <header className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-lg shadow-indigo-200/80">
            <CloudUpload className="h-8 w-8" strokeWidth={1.7} />
          </div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-600">Local media transfer</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Media Upload</h1>
          <p className="mt-2 text-sm text-slate-500">Send photos and videos to your laptop</p>
        </header>

        <div className="mt-7">
          <FileDropzone onFiles={addFiles} onSelectingChange={setSelecting} disabled={active} />
          <SelectedFiles items={items} onRemove={removeItem} onClear={clearItems} onRetry={retryFailed} disabled={active} />
          <UploadProgress progress={progress} active={active} uploadSpeed={uploadSpeed} />
          <UploadStatus message={status.message} success={status.success} />

          <button
            type="button"
            disabled={active || readyCount === 0}
            onClick={() => void performUpload(items.filter((item) => item.status === "READY" || item.status === "FAILED"))}
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 px-4 text-sm font-bold text-white shadow-[0_12px_24px_rgba(79,70,229,0.22)] transition duration-200 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_16px_30px_rgba(79,70,229,0.28)] disabled:cursor-not-allowed disabled:from-slate-300 disabled:via-slate-300 disabled:to-slate-300 disabled:text-slate-600 disabled:shadow-none"
          >
            {active ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Upload className="h-5 w-5" />}
            {active ? "Uploading..." : "Upload files"}
          </button>
          {items.length === 0 && (
            <p className="mt-2 text-center text-xs text-slate-500">Choose photos or videos above to enable uploading.</p>
          )}
        </div>

        <footer className="mt-7 space-y-2 border-t border-slate-100 pt-5 text-center text-xs text-slate-400">
          <div className="flex items-center justify-center gap-1.5">
            <FolderCheck className="h-4 w-4 text-indigo-500" />
            <span>Saved by year · Photos and videos together</span>
          </div>
          <p>
            Developed by{" "}
            <a href="https://www.linkedin.com/in/vignesh-mohanraj-342109108/" target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 transition hover:text-cyan-700 hover:underline">
              Vignesh Mohanraj
            </a>
          </p>
        </footer>
      </section>
    </div>
  );
}
