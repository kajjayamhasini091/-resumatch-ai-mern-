import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { api } from "../api/client";
import { RadialScore } from "../components/RadialScore";
import type { JobDescriptionItem, PageRoute, WeaknessReportData } from "../types";

interface WeaknessReportProps {
  jds: JobDescriptionItem[];
  onNavigate: (route: PageRoute) => void;
}

const STATUS_BADGE: Record<string, string> = {
  Strong: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Good: "bg-sky-100 text-sky-800 border-sky-200",
  "Needs improvement": "bg-amber-100 text-amber-800 border-amber-200",
  Beginner: "bg-orange-100 text-orange-800 border-orange-200",
  "Missing evidence": "bg-rose-100 text-rose-800 border-rose-200",
};

export const WeaknessReport: React.FC<WeaknessReportProps> = ({ jds, onNavigate }) => {
  const [selectedJd, setSelectedJd] = useState<number | null>(null);
  const [report, setReport] = useState<WeaknessReportData | null>(null);
  const [tab, setTab] = useState<"skills" | "quality" | "readiness" | "fixes">("skills");
  const [loading, setLoading] = useState(true);

  const fetchReport = async (jdId: number | null) => {
    setLoading(true);
    try {
      const data = await api.getWeaknessReport(jdId);
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(selectedJd);
  }, [selectedJd]);

  if (loading && !report) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center text-sm text-slate-600">
        Running 4-dimension Skill & Career Readiness analysis...
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Personal Skill & Resume Weakness Analyzer
          </h1>
          <p className="text-sm text-slate-500">
            Evidence-based diagnosis—works even if you haven&apos;t built or uploaded a resume yet.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {jds.length > 0 && (
            <select
              value={selectedJd || ""}
              onChange={(e) => setSelectedJd(e.target.value ? Number(e.target.value) : null)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="">Benchmark against Career Category</option>
              {jds.map((j) => (
                <option key={j.id} value={j.id}>
                  Benchmark vs: {j.title}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => onNavigate("roadmap")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-md hover:brightness-105"
          >
            Open Personalized Action Plan
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Career Readiness Summary Card */}
      <section className="glass-card rounded-3xl p-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="flex flex-wrap items-center justify-center gap-6 lg:col-span-5">
            <RadialScore
              score={report.profile_completeness}
              label="Profile Completeness"
              size={132}
            />
            <RadialScore
              score={report.job_readiness_score}
              label="Sample Job Readiness"
              size={132}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Your Strengths
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {report.strengths.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Your Weaknesses
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {report.weaknesses.length === 0 ? (
                  <li>No critical weaknesses detected!</li>
                ) : (
                  report.weaknesses.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <span>{w}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>{report.readiness_disclaimer}</span>
          <span className="font-semibold text-indigo-700">
            Next Action: {report.recommended_next_actions[0]}
          </span>
        </div>
      </section>

      {/* 4 Analysis Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "skills", label: "A. Technical Skills Evidence" },
          { id: "quality", label: "B. 10-Point Resume Quality" },
          { id: "readiness", label: "C. Job Readiness Breakdown" },
          { id: "fixes", label: "D. Personal Improvement Fixes" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-slate-900 text-white shadow-md"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="glass-card rounded-3xl p-6">
        {tab === "skills" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Skill</th>
                  <th className="py-3 pr-4 font-semibold">Evidence-Based Status</th>
                  <th className="py-3 pr-4 font-semibold">Proof Found</th>
                  <th className="py-3 font-semibold">Recommended Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.technical_skills_analysis.map((row) => (
                  <tr key={row.skill}>
                    <td className="py-3 pr-4 font-bold text-slate-900">{row.skill}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          STATUS_BADGE[row.status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {row.evidence_sources.length > 0
                        ? row.evidence_sources.join(", ")
                        : "No project/internship proof yet"}
                    </td>
                    <td className="py-3 text-slate-700">{row.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "quality" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {report.resume_quality_checks.map((chk, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 rounded-2xl border p-4 ${
                  chk.passed
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-amber-200 bg-amber-50/50"
                }`}
              >
                {chk.passed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                )}
                <div className="text-xs">
                  <div className="font-bold text-slate-900">{chk.check}</div>
                  <div className="mt-0.5 text-slate-600">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "readiness" && (
          <div className="space-y-4">
            {report.job_readiness_dimensions.map((dim) => (
              <div key={dim.dimension} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {dim.dimension}{" "}
                    <span className="font-normal text-slate-400">({dim.weight})</span>
                  </span>
                  <span className="font-mono font-bold text-indigo-700">{dim.score}/100</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      dim.score >= 75
                        ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                        : dim.score >= 45
                        ? "bg-gradient-to-r from-amber-400 to-orange-500"
                        : "bg-gradient-to-r from-rose-500 to-pink-500"
                    }`}
                    style={{ width: `${Math.max(4, dim.score)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "fixes" && (
          <div className="space-y-4">
            {report.personal_recommendations.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-emerald-700">
                <Compass className="h-5 w-5" />
                Your profile and resume look very solid across all evaluated areas!
              </div>
            ) : (
              report.personal_recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900">{rec.area}</h3>
                    <span className="rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-bold text-amber-800">
                      {rec.severity_label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-rose-700">
                    <strong>What is weak:</strong> {rec.what_is_weak}
                  </p>
                  <div className="mt-3">
                    <div className="text-xs font-bold text-slate-700">Exact steps to fix:</div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-600">
                      {rec.recommendations.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
