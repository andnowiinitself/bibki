"use client";

// Простой toast: появляется сверху справа, исчезает через 3 секунды.

import { useEffect } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";

export type ToastKind = "success" | "error";

interface ToastProps {
  message: string;
  kind?: ToastKind;
  onClose: () => void;
}

/** Всплывающее уведомление с автозакрытием (3 сек). */
export default function Toast({ message, kind = "success", onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed right-4 top-4 z-[60] w-full max-w-sm animate-[fadeIn_.2s_ease-out]">
      <div
        className={`flex items-start gap-3 rounded-lg border bg-white p-4 shadow-md ${
          kind === "success" ? "border-green-200" : "border-red-200"
        }`}
        role="status"
      >
        {kind === "success" ? (
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-600" />
        ) : (
          <XCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
        )}
        <p className="flex-1 text-sm text-black">{message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть уведомление"
          className="text-gray-400 hover:text-black"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
