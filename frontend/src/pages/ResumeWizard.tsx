import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  History,
  Printer,
  Sparkles,
  Wand2,
} from "lucide-react";
import { api } from "../api/client";
import { ResumePreview } from "../components/ResumePreview";
import type {
  JobDescriptionItem,
  PageRoute,
  ResumeContent,
  ResumeItem,
  ResumeVersion,
  StudentProfile,
  TemplateRecommendation,
} from "../types";

interface ResumeWizardProps {
  profile: StudentProfile | null;
  resumes: ResumeItem[];
  jds: JobDescriptionItem[];
  selectedJDId: number | null;
  onResumesChanged: () => Promise<void>;
  onRunAtsForResume: (resumeId: number) => void;
  onNavigate: (route: PageRoute) => void;
}

const STEPS = [
  "Career Category",
  "Experience Level",
  "Profile Check",
  "Skill Evidence",
  "Projects & Polish",
  "Smart Template",
  "AI Review",
  "Generate & Export",
  "ATS Scan",
];

export const ResumeWizard: React.FC<ResumeWizardProps> = ({
  profile,
  resumes,
  jds,
  selectedJDId,
  onResumesChanged,
  onRunAtsForResume,
  onNavigate,
}) => {
  const [step, setStep] = useState(0);
  const [careerCategory, setCareerCategory] = useState(profile?.career_category || "AI/ML");
  const [expLevel, setExpLevel] = useState(profile?.experience_level || "Fresher / Student");
  const [targetRole, setTargetRole] = useState(profile?.target_role || "AI/ML Intern");
  const [resumeTitle, setResumeTitle] = useState("My Tailored Resume");
  const [jdId, setJdId] = useState<number | null>(selectedJDId);
  const [templateId, setTemplateId] = useState("technical-pro");
  const [templates, setTemplates] = useState<TemplateRecommendation[]>([]);

  const [activeResume, setActiveResume] = useState<ResumeItem | null>(resumes[0] || null);
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);

  const [aiInstruction, setAiInstruction] = useState(
    "Strengthen project action verbs, clarify outcomes, and polish the summary"
  );
  const [generating, setGenerating] = useState(false);
  const [improving, setImproving] = useState(false);
  const [deltaBanner, setDeltaBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api.getTemplates().then((tpls) => {
      setTemplates(tpls);
      const rec = tpls.find((t) => t.recommended);
      if (rec && !activeResume) setTemplateId(rec.slug);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedJDId) setJdId(selectedJDId);
  }, [selectedJDId]);

  useEffect(() => {
    if (resumes.length > 0 && !activeResume) {
      setActiveResume(resumes[0]);
      setTemplateId(resumes[0].template_id);
    }
  }, [resumes]);

  const loadVersions = async (id: number) => {
    const list = await api.getResumeVersions(id);
    setVersions(list);
    setShowVersions(true);
  };

  const handleGenerate = async () => {
    setErrorMsg("");
    setGenerating(true);
    try {
      const res = await api.generateResume({
        title: resumeTitle || `${targetRole} Resume`,
        template_id: templateId,
        target_role: targetRole,
        jd_id: jdId,
      });
      setActiveResume(res.resume);
      setDeltaBanner(
        `Generated v1 cleanly! Initial ATS Compatibility Estimate: ${res.initial_ats.overall_score}/100.`
      );
      await onResumesChanged();
      setStep(7);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate resume");
    } finally {
      setGenerating(false);
    }
  };

  const handleAiImprove = async () => {
    if (!activeResume) return;
    setImproving(true);
    setErrorMsg("");
    try {
      const res = await api.improveResume(activeResume.id, aiInstruction, "all", jdId);
      setActiveResume(res.resume);
      setDeltaBanner(
        `${res.change_note} · Score updated: ${res.before_score} → ${res.after_score} (${
          res.delta >= 0 ? "+" : ""
        }${res.delta})`
      );
      await onResumesChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to improve resume");
    } finally {
      setImproving(false);
    }
  };

  const handleSaveManualEdit = async (newContent: ResumeContent, overrideTemplateId?: string) => {
    if (!activeResume) return;
    const tplToSave = overrideTemplateId || templateId;
    const updated = await api.updateResume(activeResume.id, {
      template_id: tplToSave,
      content: newContent,
      change_note: "Edited inside Resume Studio",
    });
    setActiveResume(updated);
    await onResumesChanged();
  };

  const previewContent: ResumeContent = activeResume?.content || {
    header: {
      full_name: profile?.full_name || "Student Candidate",
      email: profile?.email || "",
      phone: profile?.phone,
      location: profile?.location,
      linkedin_url: profile?.linkedin_url,
      github_url: profile?.github_url,
    },
    target_role: targetRole,
    summary: profile?.career_objective || "",
    skills: profile?.skills.map((s) => s.name) || [],
    projects: profile?.projects || [],
    experience: profile?.experience || [],
    education: profile?.education || [],
    certifications: profile?.certifications || [],
    achievements: profile?.achievements || [],
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Complete Resume Creation Wizard & Split Studio
          </h1>
          <p className="text-sm text-slate-500">
            Guided 9-step creation, intelligent templates, live A4 preview, PDF & DOCX export.
          </p>
        </div>

        {resumes.length > 0 && (
          <select
            value={activeResume?.id || ""}
            onChange={(e) => {
              const found = resumes.find((r) => r.id === Number(e.target.value)) || null;
              setActiveResume(found);
              if (found) setTemplateId(found.template_id);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} (v{r.current_version})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 9-Step Progress Bar */}
      <div className="glass-card rounded-2xl p-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              onClick={() => setStep(idx)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                step === idx
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm"
                  : idx < step
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <span className="font-mono text-[10px]">{idx + 1}.</span>
              {label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}
      {deltaBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
          {deltaBanner}
        </div>
      )}

      {/* Split Screen: Wizard / Editor Left + Live A4 Preview Right */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-5">
          <div className="glass-card rounded-3xl p-6">
            {step === 0 && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">1. Select Career Category</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    "AI/ML",
                    "Software Development",
                    "Data Analytics",
                    "Web Development",
                    "Cybersecurity",
                    "Cloud Computing",
                  ].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCareerCategory(cat)}
                      className={`rounded-xl border px-3 py-3 text-left text-xs font-semibold transition ${
                        careerCategory === cat
                          ? "border-indigo-600 bg-indigo-50 text-indigo-800 shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Target Job Role (e.g., AI/ML Intern)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">2. Choose Experience Level</h2>
                <div className="space-y-2">
                  {[
                    "Fresher / Student",
                    "Internship Seeker",
                    "Early Career (0-2 yrs)",
                    "Experienced Professional",
                  ].map((lv) => (
                    <button
                      key={lv}
                      onClick={() => setExpLevel(lv)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold ${
                        expLevel === lv
                          ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <span>{lv}</span>
                      {expLevel === lv && <CheckCircle2 className="h-4 w-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
                {jds.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Target Job Description (Optional)
                    </label>
                    <select
                      value={jdId || ""}
                      onChange={(e) => setJdId(e.target.value ? Number(e.target.value) : null)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">General Role Resume (No JD)</option>
                      {jds.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title} @ {j.company}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {(step === 2 || step === 3 || step === 4) && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">
                  {step === 2
                    ? "3. Master Profile Snapshot"
                    : step === 3
                    ? "4. Skills & Proficiency Evidence"
                    : "5. Projects & Quick Summary Edit"}
                </h2>
                <p className="text-xs text-slate-600">
                  Pulling directly from your Master Profile ({profile?.skills.length || 0} skills,{" "}
                  {profile?.projects.length || 0} projects, {profile?.education.length || 0} education).
                </p>
                <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
                  <div>
                    <strong>Candidate:</strong> {profile?.full_name || "Not set"} ({profile?.email || "No email"})
                  </div>
                  <div className="mt-1">
                    <strong>Skills:</strong>{" "}
                    {profile?.skills.map((s) => `${s.name} (${s.verified_level})`).join(", ") || "None yet"}
                  </div>
                  <div className="mt-1">
                    <strong>Projects:</strong>{" "}
                    {profile?.projects.map((p) => p.title).join(", ") || "None yet"}
                  </div>
                </div>
                {activeResume && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Edit Career Summary Directly
                    </label>
                    <textarea
                      rows={3}
                      value={activeResume.content.summary}
                      onChange={(e) =>
                        setActiveResume({
                          ...activeResume,
                          content: { ...activeResume.content, summary: e.target.value },
                        })
                      }
                      onBlur={() => handleSaveManualEdit(activeResume.content)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate("profile")}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Need to add more skills or projects? Open Profile Builder →
                </button>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold">6. Intelligent Template Selection</h2>
                {templates.map((tpl) => (
                  <button
                    key={tpl.slug}
                    onClick={() => {
                      setTemplateId(tpl.slug);
                      if (activeResume) {
                        handleSaveManualEdit(activeResume.content, tpl.slug);
                      }
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      templateId === tpl.slug
                        ? "border-indigo-600 bg-indigo-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{tpl.name}</span>
                      <div className="flex gap-1.5">
                        {tpl.recommended && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Recommended
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            tpl.ats_safe
                              ? "bg-sky-100 text-sky-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {tpl.ats_safe ? "ATS Safe" : "Visual Warning"}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{tpl.recommendation_reason}</p>
                  </button>
                ))}
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">7. AI Resume Review & Rewrite Loop</h2>
                <p className="text-xs text-slate-600">
                  ResuMatch AI polishes action verbs and structure while strictly preserving only your
                  verified skills—never inventing fake credentials.
                </p>
                {activeResume ? (
                  <>
                    <textarea
                      rows={3}
                      value={aiInstruction}
                      onChange={(e) => setAiInstruction(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={improving}
                      onClick={handleAiImprove}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:brightness-105 disabled:opacity-60"
                    >
                      <Wand2 className="h-4 w-4" />
                      {improving ? "Polishing & Re-scoring..." : "Run AI Improvement Pass"}
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-amber-700">
                    Generate your resume first in Step 8, then run AI improvement iterations!
                  </p>
                )}
              </div>
            )}

            {(step === 7 || step === 8) && (
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold">
                  {step === 7 ? "8. Generate, Save Version & Export" : "9. Run Full ATS Scan"}
                </h2>
                <input
                  value={resumeTitle}
                  onChange={(e) => setResumeTitle(e.target.value)}
                  placeholder="Resume Title"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerate}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-105 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {generating ? "Building Resume..." : "Generate Fresh Resume from Profile"}
                </button>

                {activeResume && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Printer className="h-4 w-4 text-indigo-600" />
                      Export PDF (Print)
                    </button>
                    <button
                      type="button"
                      onClick={() => api.downloadDocx(activeResume.id, activeResume.title)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-4 w-4 text-emerald-600" />
                      Download DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => loadVersions(activeResume.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <History className="h-4 w-4" />
                      Version History (v{activeResume.current_version})
                    </button>
                    <button
                      type="button"
                      onClick={() => onRunAtsForResume(activeResume.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      Run ATS Scan →
                    </button>
                  </div>
                )}

                {showVersions && versions.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-xs font-bold text-slate-700">Saved Version Snapshots</div>
                    {versions.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-indigo-700">
                            v{v.version_number}
                          </span>{" "}
                          <span className="text-slate-600">{v.change_note}</span>
                        </div>
                        {v.ats_score_snapshot !== null && (
                          <span className="font-semibold text-emerald-600">
                            {v.ats_score_snapshot}/100
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Wizard Step Navigation Buttons */}
            <div className="mt-6 flex justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={step === STEPS.length - 1}
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next Step →
              </button>
            </div>
          </div>
        </div>

        {/* Live A4 Preview Column */}
        <div className="xl:col-span-7">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold uppercase tracking-wider">
              Live A4 Resume Preview ({templateId})
            </span>
            {activeResume && (
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                >
                  Print PDF
                </button>
                <button
                  onClick={() => api.downloadDocx(activeResume.id, activeResume.title)}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 shadow-sm hover:bg-slate-50"
                >
                  DOCX
                </button>
              </div>
            )}
          </div>
          <ResumePreview content={previewContent} templateId={templateId} />
        </div>
      </div>
    </div>
  );
};
