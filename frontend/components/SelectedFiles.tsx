"use client";

import FileItem from "./FileItem";
import { SelectedMedia } from "../types/upload.types";

interface Props {
  items: SelectedMedia[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onRetry: (id: string) => void;
  disabled: boolean;
}

export default function SelectedFiles({ items, onRemove, onClear, onRetry, disabled }: Props) {
  if (items.length === 0) return null;
  return (
    <section className="mt-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800">Selected files <span className="ml-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700">{items.length}</span></h2>
        <button type="button" onClick={onClear} disabled={disabled} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:text-slate-400">Clear all</button>
      </div>
      <ul className="max-h-64 space-y-2 overflow-y-auto">
        {items.map((item) => <FileItem key={item.id} item={item} onRemove={onRemove} onRetry={onRetry} disabled={disabled} />)}
      </ul>
    </section>
  );
}
