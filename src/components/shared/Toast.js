"use client";

import { useEffect, useState, useCallback } from "react";
import { CloseIcon, CheckCircleIcon, ExclamationCircleIcon, InfoCircleIcon } from "@/components/shared/icons";
import { useToast } from "./ToastContext";

const ICONS = {
  success: CheckCircleIcon,
  error: ExclamationCircleIcon,
  warning: ExclamationCircleIcon,
  info: InfoCircleIcon,
};

const ICON_CLASSES = {
  success: "text-emerald-500",
  error: "text-red-500",
  warning: "text-amber-500",
  info: "text-indigo-500",
};

const BG_CLASSES = {
  success: "bg-emerald-50 border-emerald-200",
  error: "bg-red-50 border-red-200",
  warning: "bg-amber-50 border-amber-200",
  info: "bg-indigo-50 border-indigo-200",
};

const TEXT_CLASSES = {
  success: "text-emerald-800",
  error: "text-red-800",
  warning: "text-amber-800",
  info: "text-indigo-800",
};

function ToastItem({ toast, onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const Icon = ICONS[toast.type];

  const handleClose = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => onClose(toast.id), 200);
  }, [onClose, toast.id]);

  useEffect(() => {
    const timer = setTimeout(() => handleClose(), 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onClose, handleClose]);

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg animate-in slide-in-from-top-2 duration-300 ease-out ${
        isExiting ? "animate-out fade-out slide-out-to-right-2 duration-200" : ""
      } ${BG_CLASSES[toast.type]}`}
      role="alert"
      aria-live="polite"
    >
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${ICON_CLASSES[toast.type]}`} aria-hidden="true" />
      <p className={`flex-1 text-sm ${TEXT_CLASSES[toast.type]}`}>{toast.message}</p>
      <button
        type="button"
        onClick={handleClose}
        className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        aria-label="Dismiss notification"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onClose={removeToast} />
        </div>
      ))}
    </div>
  );
}