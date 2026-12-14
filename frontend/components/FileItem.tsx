"use client";

import { CheckCircle2, Play, RotateCcw, Trash2, AlertCircle } from "lucide-react";
import { formatFileSize } from "../lib/format-file-size";
import { SelectedMedia } from "../types/upload.types";

interface Props {
  item: SelectedMedia;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  disabled: boolean;
}

export default function FileItem({ item, onRemove, onRetry, disabled }: Props) {
  const isVideo = item.file.type.startsWith("video/");
  return (
    <li className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-sm">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-indigo-50">
        {item.previewUrl ? (
          isVideo ? (
            <>
              <video src={item.previewUrl} className="h-full w-full object-cover" muted preload="metadata" />
              <span className="absolute inset-0 grid place-items-center bg-black/15">
                <Play className="h-5 w-5 fill-white text-white" />
              </span>
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
          )
        ) : (
          <div className="grid h-full w-full place-items-center text-xs font-bold text-indigo-300">
            {isVideo ? "VID" : "IMG"}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800">{item.file.name}</p>
        <p className="mt-0.5 text-xs text-slate-500">{formatFileSize(item.file.size)}</p>
        {item.status === "FAILED" && item.error && (
          <p className="mt-1 truncate text-xs text-red-600"><AlertCircle className="mr-1 inline h-3 w-3" />{item.error}</p>
        )}
      </div>
      {item.status === "SUCCESS" && <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-label="Uploaded" />}
      {item.status === "FAILED" ? (
        <button type="button" disabled={disabled} onClick={() => onRetry(item.id)} className="grid h-9 w-9 place-items-center rounded-lg text-indigo-600 transition hover:bg-indigo-50 disabled:text-slate-400" aria-label={`Retry ${item.file.name}`}>
          <RotateCcw className="h-4 w-4" />
        </button>
      ) : (
        item.status !== "UPLOADING" && (
          <button type="button" disabled={disabled} onClick={() => onRemove(item.id)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-500 disabled:opacity-50" aria-label={`Remove ${item.file.name}`}>
            <Trash2 className="h-4 w-4" />
          </button>
        )
      )}
    </li>
  );
}
