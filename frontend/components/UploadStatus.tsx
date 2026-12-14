"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function UploadStatus({ message, success }: { message: string; success: boolean | null }) {
  if (!message) return null;
  return (
    <div className={`mt-4 flex items-start gap-2 rounded-xl px-3 py-3 text-sm ${success ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
      {success ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <p>{message}</p>
    </div>
  );
}
