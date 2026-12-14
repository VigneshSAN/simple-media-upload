"use client";

export default function UploadProgress({ progress, active }: { progress: number; active: boolean }) {
  if (!active && progress === 0) return null;
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-600">{active ? (progress === 100 ? "Saving files..." : "Uploading...") : "Upload finished"}</span>
        <span className="text-indigo-600">{progress}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-indigo-50">
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
