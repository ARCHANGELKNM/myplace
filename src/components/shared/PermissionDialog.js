"use client";

import { useEffect, useState } from "react";
import { CloseIcon, ArrowRightIcon } from "@/components/shared/icons";

const PERMISSIONS = [
  {
    key: "location",
    title: "Location access",
    description: "Find properties near you and set map locations.",
  },
  {
    key: "photos",
    title: "Photo uploads",
    description: "Add photos to your property listings.",
  },
  {
    key: "notifications",
    title: "Notifications",
    description: "Receive toast alerts for uploads and viewing requests.",
  },
  {
    key: "account",
    title: "Account roles",
    description: "Set tenant and landlord capabilities.",
  },
];

const STORAGE_KEY = "nestora-permissions-granted";

export default function PermissionDialog({ open, onClose }) {
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    if (open && typeof localStorage !== "undefined") {
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        onClose();
        return;
      }
    }
  }, [open, onClose]);

  const handleAllowAll = () => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, "1");
    }
    setGranted(true);
    setTimeout(() => onClose(), 300);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-dialog-title"
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl m-6 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 id="permission-dialog-title" className="text-lg font-semibold text-slate-900">
            Permissions needed
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
            aria-label="Close permissions"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <p className="text-sm text-slate-600 mb-6">
            Nestora needs the following permissions to work fully:
          </p>
          <div className="space-y-3">
            {PERMISSIONS.map((p) => (
              <div key={p.key} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{p.description}</p>
                </div>
                <span className="text-indigo-500 text-sm font-medium">Allow</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-center text-slate-400">
            You can adjust these later in your account settings.
          </p>
        </div>
        <div className="p-6 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={handleAllowAll}
            disabled={granted}
            className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${granted
              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
              : "bg-indigo-600 text-white hover:bg-indigo-700"}`}
          >
            {granted ? "Permissions granted" : "Allow all permissions"}
            <ArrowRightIcon className="h-4 w-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
}
