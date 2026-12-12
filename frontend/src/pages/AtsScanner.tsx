import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { api } from "../api/client";
import { RadialScore } from "../components/RadialScore";
import type { ATSScanResult, JobDescriptionItem, ResumeItem } from "../types";

interface AtsScannerProps {
  resumes: ResumeItem[];
  jds: JobDescriptionItem[];
  preselectedResumeId: number | null;
  onResumesChanged: () => Promise<void>;
  onJDsChanged: () => Promise<void>;
}

export const AtsScanner: React.FC<AtsScannerProps> = ({
  resumes,
  jds,
  preselectedResumeId,
  onResumesChanged,
  onJDsChanged,
}) => {
  const [resumeId, setResumeId] = useState<number | "">(preselectedResumeId || resumes[0]?.id || "");
  const [jdId, setJdId] = useState<number | "">(jds[0]?.id || "");
  const [inlineJdText, setInlineJdText] = useState("");
  const [inlineJdTitle, setInlineJdTitle] = useState("");
  const [scanning, setScanning] = useState(false);
  const [improving, setImproving] = useState(false);
  const [activeScan, setActiveScan] = useState<ATSScanResult | null>(null);
  const [scanHistory, setScanHistory] = useState<ATSScanResult[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (preselectedResumeId) setResumeId(preselectedResumeId);
    else if (resumes.length > 0 && !resumeId) setResumeId(resumes[0].id);
  }, [preselectedResumeId, resumes]);

  useEffect(() => {
    api.listATSScans().then((list) => {
      setScanHistory(list);
      if (list.length > 0 && !activeScan) setActiveScan(list[0]);
    }).catch(() => {});
  }, []);

  const handleScan = async () => {
    if (!resumeId) {
      setErrorMsg("Select or upload a resume first.");
      return;
    }
    setErrorMsg("");
    setScanning(true);
    try {
      const scan = await api.runATSScan({
        resume_id: Number(resumeId),
        jd_id: inlineJdText.trim() ? null : jdId ? Number(jdId) : null,
        jd_text: inlineJdText.trim() || undefined,
        jd_title: inlineJdTitle.trim() || undefined,
      });
      setActiveScan(scan);
      const all = await api.listATSScans();
      setScanHistory(all);
      await onResumesChanged();
      if (inlineJdText.trim()) await onJDsChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const handleImproveAndRescan = async () => {
    if (!resumeId) return;
    setImproving(true);
    setErrorMsg("");
    try {
      const targetJdId = activeScan?.jd_id || (jdId ? Number(jdId) : null);
      await api.improveResume(
        Number(resumeId),
        "Improve action verbs, strengthen project outcomes, and categorize skills clearly",
        "all",
        targetJdId
      );
      const rescan = await api.runATSScan({
        resume_id: Number(resumeId),
        jd_id: targetJdId,
      });
      setActiveScan(rescan);
      const all = await api.listATSScans();
      setScanHistory(all);
      await onResumesChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Improve & re-scan failed");
    } finally {
      setImproving(false);
    }
  };

  const handleUploadDirect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setErrorMsg("");
    try {
      const res = await api.uploadResume(file, true);
      await onResumesChanged();
      setResumeId(res.resume.id);
      const scan = await api.runATSScan({
        resume_id: res.resume.id,
        jd_id: jdId ? Number(jdId) : null,
      });
      setActiveScan(scan);
      const all = await api.listATSScans();
      setScanHistory(all);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            5-Scan Explainable ATS Scanner & Re-Scan Engine
          </h1>
          <p className="text-sm text-slate-500">
            Independent Keyword, Semantic, Evidence, Formatting, and Impact scans with before/after score tracking.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
          <UploadCloud className="h-4 w-4" />
          Upload PDF / DOCX
          <input type="file" accept=".pdf,.docx,.txt" onChange={handleUploadDirect} className="hidden" />
        </label>
      </div>

      {/* Controls Card */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Select Resume</label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value ? Number(e.target.value) : "")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">-- Choose a resume --</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} (v{r.current_version})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Saved Job Description (Optional)
            </label>
            <select
              value={jdId}
              onChange={(e) => setJdId(e.target.value ? Number(e.target.value) : "")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">General ATS Health Scan (No specific JD)</option>
              {jds.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} @ {j.company}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            value={inlineJdTitle}
            onChange={(e) => setInlineJdTitle(e.target.value)}
            placeholder="Or paste new Role Title..."
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs md:col-span-1"
          />
          <textarea
            rows={2}
            value={inlineJdText}
            onChange={(e) => setInlineJdText(e.target.value)}
            placeholder="Or paste a new Job Description here to scan immediately against it..."
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs md:col-span-3"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={scanning}
            onClick={handleScan}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-105 disabled:opacity-60"
          >
            <Activity className="h-4 w-4" />
            {scanning ? "Running 5 Scans..." : "Run 5-Scan ATS Check"}
          </button>

          {activeScan && (
            <button
              type="button"
              disabled={improving}
              onClick={handleImproveAndRescan}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-105 disabled:opacity-60"
            >
              <Wand2 className="h-4 w-4" />
              {improving ? "Fixing & Re-scanning..." : "AI Fix Weak Bullets & Re-Scan"}
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Results View */}
      {activeScan && (
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  ATS Compatibility Estimate
                </h2>
                <p className="text-xs text-slate-500">{activeScan.disclaimer}</p>
              </div>
              {activeScan.score_delta !== null && (
                <div
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    activeScan.score_delta >= 0
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Re-scan Delta: {activeScan.score_delta >= 0 ? "+" : ""}
                  {activeScan.score_delta} pts
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-4">
                <RadialScore
                  score={activeScan.overall_score}
                  label="Overall ATS Estimate"
                  sublabel="5 independent checks combined"
                  size={156}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:col-span-8">
                {[
                  { label: "Keywords", score: activeScan.keyword_score, max: 35, bar: "bg-indigo-500" },
                  { label: "Semantic", score: activeScan.semantic_score, max: 25, bar: "bg-sky-500" },
                  { label: "Evidence", score: activeScan.evidence_score, max: 20, bar: "bg-emerald-500" },
                  { label: "Format", score: activeScan.format_score, max: 10, bar: "bg-violet-500" },
                  { label: "Impact", score: activeScan.completeness_score, max: 10, bar: "bg-amber-500" },
                ].map((m) => (
                  <div key={m.label} className="rounded-2xl border border-slate-200 bg-white p-3.5">
                    <div className="text-xs font-semibold text-slate-500">{m.label}</div>
                    <div className="mt-1 font-display text-xl font-extrabold text-slate-900">
                      {m.score}
                      <span className="text-xs font-medium text-slate-400">/{m.max}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${m.bar}`}
                        style={{ width: `${Math.min(100, (m.score / m.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Skill Breakdown Pills */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                <div className="text-xs font-bold text-emerald-800">
                  Matched Skills ({activeScan.matched_skills.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeScan.matched_skills.map((s) => (
                    <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4">
                <div className="text-xs font-bold text-rose-800">
                  Missing JD Skills ({activeScan.missing_skills.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeScan.missing_skills.length === 0 ? (
                    <span className="text-xs text-slate-500">None missing!</span>
                  ) : (
                    activeScan.missing_skills.map((s) => (
                      <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 shadow-sm">
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                <div className="text-xs font-bold text-amber-800">
                  Listed Without Project Proof ({activeScan.unverified_skills.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeScan.unverified_skills.length === 0 ? (
                    <span className="text-xs text-slate-500">All matched skills evidenced!</span>
                  ) : (
                    activeScan.unverified_skills.map((s) => (
                      <span key={s} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-sm">
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Findings */}
          <div className="glass-card rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Detailed Diagnostics & Fixes
            </h3>
            <div className="mt-4 space-y-3">
              {activeScan.findings.map((f, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-3 rounded-2xl border p-4 ${
                    f.severity === "critical"
                      ? "border-rose-200 bg-rose-50/70"
                      : f.severity === "warning"
                      ? "border-amber-200 bg-amber-50/70"
                      : "border-emerald-200 bg-emerald-50/60"
                  }`}
                >
                  {f.severity === "info" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        f.severity === "critical" ? "text-rose-600" : "text-amber-600"
                      }`}
                    />
                  )}
                  <div className="text-xs">
                    <div className="font-bold uppercase tracking-wider text-slate-700">
                      {f.category}
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">{f.message}</p>
                    <p className="mt-1 flex items-center gap-1 text-slate-600">
                      <ArrowUpRight className="h-3.5 w-3.5 text-indigo-600" />
                      {f.recommendation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {scanHistory.length > 1 && (
            <div className="glass-card rounded-3xl p-6">
              <h3 className="font-display text-sm font-bold text-slate-800">
                Scan History & Score Progression
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {scanHistory.slice(0, 6).map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => setActiveScan(sc)}
                    className={`rounded-xl border p-3 text-left text-xs transition ${
                      activeScan.id === sc.id
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-800">Scan #{sc.id}</span>
                      <span className="font-display text-sm font-extrabold text-indigo-700">
                        {sc.overall_score}/100
                      </span>
                    </div>
                    {sc.score_delta !== null && (
                      <div className="mt-1 text-[11px] font-semibold text-emerald-600">
                        Delta: {sc.score_delta >= 0 ? "+" : ""}
                        {sc.score_delta} pts
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
