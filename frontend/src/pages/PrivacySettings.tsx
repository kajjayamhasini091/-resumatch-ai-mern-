import React, { useState } from "react";
import { Cpu, Database, Download, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "../api/client";
import type { HealthInfo } from "../types";

interface PrivacySettingsProps {
  health: HealthInfo | null;
  onAccountDeleted: () => void;
}

export const PrivacySettings: React.FC<PrivacySettingsProps> = ({
  health,
  onAccountDeleted,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleExport = async () => {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resumatch_my_data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg("Exported all profile, resume, JD, scan, and application records.");
  };

  const handleDelete = async () => {
    await api.deleteAccount();
    onAccountDeleted();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Privacy Center & Free-Service Runtime Status
        </h1>
        <p className="text-sm text-slate-500">
          Transparent free-first architecture—zero locked-in paid APIs and full ownership of your data.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* Runtime Stack Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Database className="h-4 w-4 text-indigo-600" />
            Database Layer
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Active: <strong className="uppercase">{health?.database_backend || "sqlite"}</strong>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Zero-setup SQLite locally; PostgreSQL 16 + pgvector ready via DATABASE_URL.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Cpu className="h-4 w-4 text-emerald-600" />
            Hybrid AI & ATS
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Ollama:{" "}
            <strong>{health?.ollama.available ? "Connected Locally" : "Optional Fallback Mode"}</strong>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            ATS scanning, parsing, template selection & PDF/DOCX exports never depend on paid credits.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-sky-600" />
            Evidence Integrity
          </div>
          <p className="mt-2 text-xs text-slate-600">
            <strong>Strict Non-Fabrication Mode</strong>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            ResuMatch AI never adds unverified skills into resumes—missing requirements become learning goals.
          </p>
        </div>
      </div>

      {/* Data Ownership Controls */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">Your Data Rights</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export All My Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete My Account & Data
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2">
              <span className="text-xs font-semibold text-rose-800">Permanently wipe everything?</span>
              <button
                onClick={handleDelete}
                className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white"
              >
                Confirm Delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
