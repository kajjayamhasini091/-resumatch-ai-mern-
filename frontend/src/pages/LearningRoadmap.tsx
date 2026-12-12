import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Hammer,
  Sparkles,
  Wrench,
} from "lucide-react";
import { api } from "../api/client";
import type { RoadmapData, StudentProfile } from "../types";

interface LearningRoadmapProps {
  onProfileUpdated: (profile: StudentProfile) => void;
}

export const LearningRoadmap: React.FC<LearningRoadmapProps> = ({ onProfileUpdated }) => {
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [completingKey, setCompletingKey] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const loadRoadmap = async () => {
    setLoading(true);
    try {
      const data = await api.getRoadmap();
      setRoadmap(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmap();
  }, []);

  const handleComplete = async (skillKey: string, evidenceText: string) => {
    setCompletingKey(skillKey);
    setToast("");
    try {
      const res = await api.completeRoadmapItem(skillKey, evidenceText);
      const updatedProfile = await api.getProfile();
      onProfileUpdated(updatedProfile);
      await loadRoadmap();
      setToast(
        `Completed '${skillKey}' and synced new evidence to your Master Profile (${res.profile_completion_pct}% complete)!`
      );
    } finally {
      setCompletingKey(null);
    }
  };

  if (loading && !roadmap) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center text-sm text-slate-600">
        Generating your personalized free learning roadmap...
      </div>
    );
  }

  if (!roadmap) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            AI Recommendations & Verified-Free Learning Roadmap
          </h1>
          <p className="text-sm text-slate-500">
            Target Role: <strong>{roadmap.target_role}</strong> · Every recommended resource is 100%
            free and verified (freeCodeCamp, Kaggle, Microsoft Learn, Hugging Face, AWS Skill Builder).
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900">
          Progress: {roadmap.completed_items}/{roadmap.total_items} completed ({roadmap.completion_pct}
          %)
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          {toast}
        </div>
      )}

      {/* Priority Overview Table */}
      <div className="glass-card overflow-x-auto rounded-3xl p-5">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3">Priority</th>
              <th className="py-2.5 pr-3">Recommended Activity</th>
              <th className="py-2.5 pr-3">Type</th>
              <th className="py-2.5 pr-3">Current Status</th>
              <th className="py-2.5">Progress</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roadmap.items.map((item) => (
              <tr key={item.skill_key}>
                <td className="py-2.5 pr-3 font-mono font-bold text-indigo-700">#{item.priority}</td>
                <td className="py-2.5 pr-3 font-semibold text-slate-900">{item.activity_title}</td>
                <td className="py-2.5 pr-3">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    {item.type}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-slate-600">{item.current_status}</td>
                <td className="py-2.5">
                  {item.progress_status === "completed" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
                      Pending
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detailed Action Cards */}
      <div className="space-y-4">
        {roadmap.items.map((item) => {
          const isDone = item.progress_status === "completed";
          return (
            <div key={item.skill_key} className="glass-card rounded-3xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                      Priority {item.priority}
                    </span>
                    <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                      {item.type}
                    </span>
                    <span className="text-xs text-slate-500">Gap: {item.current_status}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
                    {item.activity_title}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isDone || completingKey === item.skill_key}
                  onClick={() => handleComplete(item.skill_key, item.evidence_to_add)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isDone
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md hover:brightness-105"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isDone
                    ? "Completed & Synced to Profile"
                    : completingKey === item.skill_key
                    ? "Saving Evidence..."
                    : "Mark Complete & Add Resume Evidence"}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-xs">
                  <div>
                    <strong className="text-slate-800">Why this is needed:</strong>{" "}
                    <span className="text-slate-600">{item.why_needed}</span>
                  </div>
                  <div>
                    <strong className="text-slate-800">Beginner explanation:</strong>{" "}
                    <span className="text-slate-600">{item.beginner_explanation}</span>
                  </div>
                  <div>
                    <strong className="text-slate-800">Expected learning outcomes:</strong>
                    <ul className="mt-1 list-disc pl-4 text-slate-600">
                      {item.expected_outcomes.map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                      <GraduationCap className="h-4 w-4" />
                      Verified Free Learning Resources
                    </div>
                    <div className="mt-2 space-y-2">
                      {item.resources.map((res, rIdx) => (
                        <div
                          key={rIdx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2.5 shadow-sm"
                        >
                          <div>
                            <div className="font-semibold text-slate-900">{res.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {res.provider} · Prereq: {res.prerequisites} · Verified:{" "}
                              {res.last_verified}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {res.is_free ? "FREE" : "PAID"}
                            </span>
                            {res.url.startsWith("http") && (
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                              >
                                Open <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Wrench className="h-3.5 w-3.5 text-sky-600" />
                    Practical Exercise
                  </div>
                  <p className="mt-1 text-slate-600">{item.practical_exercise}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <Hammer className="h-3.5 w-3.5 text-violet-600" />
                    Mini Project
                  </div>
                  <p className="mt-1 text-slate-600">{item.mini_project}</p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    Evidence Added on Completion
                  </div>
                  <p className="mt-1 text-indigo-800">{item.evidence_to_add}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
