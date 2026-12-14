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
    setStatus({ message: "", success: null });
  };

  const performUpload = async (targets: SelectedMedia[]) => {
    if (active || targets.length === 0) return;
    setActive(true);
    setProgress(0);
    setStatus({ message: "", success: null });
    setItems((current) => current.map((item) =>
      targets.some((target) => target.id === item.id) ? { ...item, status: "UPLOADING", error: undefined } : item,
    ));

    try {
      const response = await uploadMedia(targets.map((item) => item.file), setProgress);
      setItems((current) => current.map((item) => {
        const index = targets.findIndex((target) => target.id === item.id);
        if (index === -1) return item;
        const uploaded = response.uploadedFiles.find((file) => file.index === index);
        if (uploaded) return { ...item, status: "SUCCESS", error: undefined };
        const failed = response.failedFiles.find((file) => file.index === index);
        return { ...item, status: "FAILED", error: failed?.error || "Upload failed" };
      }));
      setStatus({
        message: response.success
          ? `${response.uploadedFiles.length} file${response.uploadedFiles.length === 1 ? "" : "s"} uploaded successfully`
          : `${response.uploadedFiles.length} uploaded · ${response.failedFiles.length} failed`,
        success: response.success,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      setItems((current) => current.map((item) =>
        targets.some((target) => target.id === item.id) ? { ...item, status: "FAILED", error: message } : item,
      ));
      setStatus({ message, success: false });
      setProgress(0);
    } finally {
      setActive(false);
    }
  };

  const retryFailed = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (target) void performUpload([target]);
  };

  const readyCount = items.filter((item) => item.status === "READY" || item.status === "FAILED").length;

  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-[560px] flex-col justify-center px-4 py-8 sm:px-6 sm:py-10">
      <section className="rounded-[22px] border border-slate-100 bg-white px-4 py-6 shadow-card sm:px-7 sm:py-8">
        <header className="text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-blue-600">
            <CloudUpload className="h-8 w-8" strokeWidth={1.7} />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Media Upload</h1>
          <p className="mt-1 text-sm text-slate-500">Send photos and videos to your laptop</p>
        </header>

        <div className="mt-6">
          <FileDropzone onFiles={addFiles} onSelectingChange={setSelecting} disabled={active} />
          <SelectedFiles items={items} onRemove={removeItem} onClear={clearItems} onRetry={retryFailed} disabled={active} />
          <UploadProgress progress={progress} active={active} />
          <UploadStatus message={status.message} success={status.success} />

          <button
            type="button"
            disabled={active || readyCount === 0}
            onClick={() => void performUpload(items.filter((item) => item.status === "READY" || item.status === "FAILED"))}
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white shadow-sm transition enabled:hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {active ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Upload className="h-5 w-5" />}
            {active ? "Uploading..." : "Upload files"}
          </button>
          {items.length === 0 && (
            <p className="mt-2 text-center text-xs text-slate-500">Choose photos or videos above to enable uploading.</p>
          )}
        </div>

        <footer className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
          <div className="flex items-center justify-center gap-1.5">
            <FolderCheck className="h-4 w-4" />
            <span>Saved to your laptop · Photos / Videos</span>
          </div>
          <p>
            Developed by{" "}
            <a href="https://www.linkedin.com/in/vignesh-mohanraj-342109108/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
              Vignesh Mohanraj
            </a>
          </p>
        </footer>
      </section>
    </div>
  );
}
