import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  FilePlus2,
  FileText,
  Map,
  Sparkles,
  Target,
  UploadCloud,
  UserCheck,
} from "lucide-react";
import { api } from "../api/client";
import type {
  JobDescriptionItem,
  PageRoute,
  ResumeItem,
  StudentProfile,
  UserInfo,
} from "../types";

interface LandingHubProps {
  user: UserInfo | null;
  profile: StudentProfile | null;
  resumes: ResumeItem[];
  onNavigate: (route: PageRoute) => void;
  onStartDemo: () => Promise<void>;
  onOpenAuth: () => void;
  onUploadedResume: (resume: ResumeItem) => void;
  onCreatedJD: (jd: JobDescriptionItem) => void;
}

export const LandingHub: React.FC<LandingHubProps> = ({
  user,
  profile,
  resumes,
  onNavigate,
  onStartDemo,
  onOpenAuth,
  onUploadedResume,
  onCreatedJD,
}) => {
  const [uploading, setUploading] = useState(false);
  const [jdText, setJdText] = useState("");
  const [jdTitle, setJdTitle] = useState("");
  const [jdCompany, setJdCompany] = useState("");
  const [analyzingJD, setAnalyzingJD] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const ensureSession = async (): Promise<boolean> => {
    if (user) return true;
    await onStartDemo();
    return true;
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setStatusMsg("");
    setUploading(true);
    try {
      await ensureSession();
      const res = await api.uploadResume(file, true);
      onUploadedResume(res.resume);
      setStatusMsg(
        `Parsed '${file.name}' cleanly! Baseline ATS estimate: ${res.baseline_ats.overall_score}/100.`
      );
      onNavigate("ats");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to parse resume file");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzeJD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jdText.trim()) return;
    setErrorMsg("");
    setAnalyzingJD(true);
    try {
      await ensureSession();
      const jd = await api.analyzeJD(jdText, jdTitle, jdCompany);
      onCreatedJD(jd);
      onNavigate("wizard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to analyze JD");
    } finally {
      setAnalyzingJD(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Colorful Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-cyan-600 p-7 text-white shadow-xl sm:p-10">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-16 left-1/3 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            100% Free-First · Open-Source Stack · Zero Mandatory Paid APIs
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            How would you like to build your resume today?
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-indigo-100 sm:text-base">
            Start with nothing, build your Master Student Profile, uncover real skill weaknesses,
            follow verified-free learning paths, and generate ATS-safe resumes tailored to any job.
          </p>

          {!user ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={onStartDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-300"
              >
                <UserCheck className="h-4 w-4" />
                Launch Instant Demo Student
              </button>
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Create Free Account / Sign In
              </button>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-medium text-indigo-100">
              <span className="rounded-lg bg-white/15 px-3 py-1.5">
                Signed in as <strong>{user.full_name}</strong>
              </span>
              <span className="rounded-lg bg-white/15 px-3 py-1.5">
                Profile: <strong>{profile?.completion_pct ?? 0}% complete</strong>
              </span>
              <span className="rounded-lg bg-white/15 px-3 py-1.5">
                Saved Resumes: <strong>{resumes.length}</strong>
              </span>
            </div>
          )}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* 3 Starting Journeys */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Option A */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
                <FilePlus2 className="h-6 w-6" />
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                Option A
              </span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              I don&apos;t have a resume
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Start from scratch with a conversational, guided profile builder and step-by-step wizard.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Guided section-by-section student questions
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Role-smart template recommendation
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                AI bullet polishing + Career Readiness Report
              </li>
            </ul>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={async () => {
                await ensureSession();
                onNavigate("profile");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-105"
            >
              Build Profile from Scratch
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={async () => {
                await ensureSession();
                onNavigate("wizard");
              }}
              className="w-full rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Jump to 9-Step Creation Wizard
            </button>
          </div>
        </div>

        {/* Option B */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md">
                <UploadCloud className="h-6 w-6" />
              </span>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                Option B
              </span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              I already have a resume
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Upload your existing PDF, DOCX, or TXT file for parsing, weakness detection & ATS scan.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-500" />
                Automatic skill, project & contact extraction
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-500" />
                5-Scan ATS compatibility + parsing check
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-500" />
                Rebuild cleanly in ATS-safe templates
              </li>
            </ul>
          </div>

          <div className="mt-6">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/60 px-4 py-4 text-center transition hover:border-indigo-500 hover:bg-indigo-50">
              <UploadCloud className="h-6 w-6 text-indigo-600" />
              <span className="mt-1.5 text-xs font-semibold text-indigo-800">
                {uploading ? "Extracting & Scanning..." : "Click to upload PDF / DOCX / TXT"}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                disabled={uploading}
                onChange={handleUploadFile}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Option C */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md">
                <Target className="h-6 w-6" />
              </span>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                Option C
              </span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              Build for a particular job
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Paste a target Job Description first—extract must-have skills and generate a targeted resume.
            </p>
          </div>

          <form onSubmit={handleAnalyzeJD} className="mt-4 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                value={jdTitle}
                onChange={(e) => setJdTitle(e.target.value)}
                placeholder="Role (e.g., AI Intern)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
              />
              <input
                value={jdCompany}
                onChange={(e) => setJdCompany(e.target.value)}
                placeholder="Company"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
              />
            </div>
            <textarea
              required
              rows={3}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the job description requirements here..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={analyzingJD}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
            >
              {analyzingJD ? "Analyzing JD..." : "Analyze JD & Build Targeted Resume"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Unified Dashboard Quick Modules */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Unified Career Engines — Connected to One Master Profile
            </h2>
            <p className="text-xs text-slate-500">
              Update a project, skill, or certificate once and reuse it across every module.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              route: "weakness" as PageRoute,
              title: "Weakness & Readiness",
              desc: "4-part audit: evidence skills, 10 quality checks & readiness score",
              icon: Compass,
              color: "from-rose-500 to-orange-500",
            },
            {
              route: "ats" as PageRoute,
              title: "5-Scan ATS Analyzer",
              desc: "Keyword, semantic, evidence, format & before/after re-scan diff",
              icon: Activity,
              color: "from-sky-500 to-indigo-600",
            },
            {
              route: "roadmap" as PageRoute,
              title: "Free Learning Roadmap",
              desc: "Verified freeCodeCamp, Kaggle, MS Learn, Hugging Face & AWS paths",
              icon: Map,
              color: "from-amber-500 to-orange-500",
            },
            {
              route: "career" as PageRoute,
              title: "Career Suite & Tracker",
              desc: "Templates, job matcher, cover letters, interview prep & tracker",
              icon: Briefcase,
              color: "from-violet-600 to-purple-600",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.route}
                onClick={async () => {
                  await ensureSession();
                  onNavigate(card.route);
                }}
                className="glass-card group rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} text-white shadow-sm`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{card.desc}</p>
              </button>
            );
          })}
        </div>

        {resumes.length > 0 && (
          <div className="mt-6 glass-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-800">
                <FileText className="h-4 w-4 text-indigo-600" />
                Recent Saved Resumes
              </h3>
              <button
                onClick={() => onNavigate("wizard")}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Open Resume Studio →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {resumes.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  onClick={() => onNavigate("wizard")}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate text-sm font-semibold text-slate-800">{r.title}</span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
                      v{r.current_version}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{r.template_id}</span>
                    {r.latest_ats_score !== null && (
                      <span className="font-semibold text-emerald-600">
                        ATS {r.latest_ats_score}/100
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
