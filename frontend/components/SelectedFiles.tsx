"use client";

import FileItem from "./FileItem";
import { SelectedMedia } from "../types/upload.types";

interface Props {
  items: SelectedMedia[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onRetry: (id: string) => void;
}

export default function SelectedFiles({ items, onRemove, onClear, onRetry }: Props) {
  if (items.length === 0) return null;
  return (
    <section className="mt-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800">Selected files <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{items.length}</span></h2>
        <button type="button" onClick={onClear} className="min-h-9 px-2 text-xs font-semibold text-blue-600">Clear all</button>
      </div>
      <ul className="max-h-64 space-y-2 overflow-y-auto">
        {items.map((item) => <FileItem key={item.id} item={item} onRemove={onRemove} onRetry={onRetry} />)}
      </ul>
    </section>
  );
}
