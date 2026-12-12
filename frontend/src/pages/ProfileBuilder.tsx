import React, { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  Code2,
  Eye,
  FolderGit2,
  Github,
  HelpCircle,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { api } from "../api/client";
import { ResumePreview } from "../components/ResumePreview";
import type { ResumeContent, StudentProfile } from "../types";

interface ProfileBuilderProps {
  profile: StudentProfile | null;
  onProfileSaved: (updated: StudentProfile) => void;
  onGenerateResumeClick: () => void;
}

const CAREER_CATEGORIES = [
  "AI/ML",
  "Software Development",
  "Data Analytics",
  "Web Development",
  "Cloud Computing",
  "Cybersecurity",
];

const EXPERIENCE_LEVELS = [
  "Fresher / Student",
  "Internship Seeker",
  "Early Career (0-2 yrs)",
  "Experienced Professional",
];

export const ProfileBuilder: React.FC<ProfileBuilderProps> = ({
  profile,
  onProfileSaved,
  onGenerateResumeClick,
}) => {
  const [form, setForm] = useState<StudentProfile | null>(profile);
  const [activeTab, setActiveTab] = useState<
    "personal" | "education" | "skills" | "projects" | "experience" | "certs" | "extras"
  >("personal");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [showPreview, setShowPreview] = useState(false);

  // Inputs for adding skills / tags / github
  const [newSkill, setNewSkill] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("Intermediate");
  const [newSkillEvidence, setNewSkillEvidence] = useState("");
  const [githubUsername, setGithubUsername] = useState("");
  const [githubAuth, setGithubAuth] = useState(true);
  const [importingGH, setImportingGH] = useState(false);
  const [ghMsg, setGhMsg] = useState("");
  const [followupMap, setFollowupMap] = useState<Record<number, string[]>>({});
  const [loadingFollowup, setLoadingFollowup] = useState<number | null>(null);

  const [softInput, setSoftInput] = useState("");
  const [achInput, setAchInput] = useState("");
  const [actInput, setActInput] = useState("");

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  if (!form) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-600">
        Loading your Master Student Profile...
      </div>
    );
  }

  const persistProfile = async (next: StudentProfile) => {
    setForm(next);
    setSaveState("saving");
    try {
      const saved = await api.saveProfile(next);
      onProfileSaved(saved);
      setSaveState("saved");
    } catch {
      setSaveState("idle");
    }
  };

  const handleGithubImport = async () => {
    if (!githubUsername.trim() || !githubAuth) return;
    setImportingGH(true);
    setGhMsg("");
    try {
      const res = await api.importGithub(githubUsername.trim(), 4);
      setForm(res.profile);
      onProfileSaved(res.profile);
      setGhMsg(`Imported ${res.imported_count} public GitHub repository project(s)!`);
    } catch (err) {
      setGhMsg(err instanceof Error ? err.message : "GitHub import failed");
    } finally {
      setImportingGH(false);
    }
  };

  const handleFollowup = async (idx: number) => {
    const proj = form.projects[idx];
    if (!proj) return;
    setLoadingFollowup(idx);
    try {
      const res = await api.getFollowups(proj.title, proj.description, proj.tech_stack);
      setFollowupMap((prev) => ({ ...prev, [idx]: res.questions }));
    } finally {
      setLoadingFollowup(null);
    }
  };

  const previewContent: ResumeContent = {
    header: {
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      location: form.location,
      linkedin_url: form.linkedin_url,
      github_url: form.github_url,
      portfolio_url: form.portfolio_url,
    },
    target_role: form.target_role,
    summary: form.career_objective,
    skills: form.skills.map((s) => s.name),
    projects: form.projects,
    experience: form.experience,
    education: form.education,
    certifications: form.certifications,
    achievements: form.achievements,
  };

  const tabs = [
    { id: "personal", label: "Personal & Career", icon: User },
    { id: "education", label: "Education", icon: BookOpen },
    { id: "skills", label: "Skills & Soft", icon: Code2 },
    { id: "projects", label: "Projects & GitHub", icon: FolderGit2 },
    { id: "experience", label: "Internships", icon: Sparkles },
    { id: "certs", label: "Certifications", icon: Award },
    { id: "extras", label: "Achievements & Links", icon: Check },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Complete Student Profile Builder
          </h1>
          <p className="text-sm text-slate-500">
            Only contact name & email are required—skip any optional section you don&apos;t have yet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                Auto-saving...
              </>
            ) : saveState === "saved" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Saved ({form.completion_pct}%)
              </>
            ) : (
              <>Completion: {form.completion_pct}%</>
            )}
          </span>
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Eye className="h-4 w-4" />
            {showPreview ? "Hide Live Preview" : "Preview While Filling"}
          </button>
          <button
            type="button"
            onClick={() => persistProfile(form)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Save className="h-4 w-4" />
            Save Now
          </button>
          <button
            type="button"
            onClick={onGenerateResumeClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:brightness-105"
          >
            <Sparkles className="h-4 w-4" />
            Generate Resume
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className={showPreview ? "grid grid-cols-1 gap-6 xl:grid-cols-2" : ""}>
        <div className="glass-card rounded-3xl p-6">
          {activeTab === "personal" && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Personal & Career Direction
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email *
                  </label>
                  <input
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    onBlur={() => persistProfile(form)}
                    placeholder="+91-9876543210"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Location</label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    onBlur={() => persistProfile(form)}
                    placeholder="City, Country"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Career Category
                  </label>
                  <select
                    value={form.career_category}
                    onChange={(e) => persistProfile({ ...form, career_category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CAREER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Experience Level
                  </label>
                  <select
                    value={form.experience_level}
                    onChange={(e) => persistProfile({ ...form, experience_level: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {EXPERIENCE_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Target Job Role
                </label>
                <input
                  value={form.target_role}
                  onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                  onBlur={() => persistProfile(form)}
                  placeholder="e.g., AI/ML Intern, Full-Stack Developer"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Career Objective / Summary (optional)
                </label>
                <textarea
                  rows={3}
                  value={form.career_objective}
                  onChange={(e) => setForm({ ...form, career_objective: e.target.value })}
                  onBlur={() => persistProfile(form)}
                  placeholder="2-3 lines summarizing your focus area, key stack, and goals..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {activeTab === "education" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">Education (Optional)</h2>
                <button
                  type="button"
                  onClick={() =>
                    persistProfile({
                      ...form,
                      education: [
                        ...form.education,
                        {
                          degree: "",
                          institution: "",
                          branch: "",
                          cgpa: "",
                          start_year: "",
                          end_year: "",
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Education
                </button>
              </div>
              {form.education.length === 0 && (
                <p className="text-xs text-slate-500">
                  No education entries yet. Click &ldquo;Add Education&rdquo; or skip if not needed.
                </p>
              )}
              {form.education.map((ed, idx) => (
                <div key={idx} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      placeholder="Degree (e.g., B.Tech)"
                      value={ed.degree}
                      onChange={(e) => {
                        const copy = [...form.education];
                        copy[idx] = { ...ed, degree: e.target.value };
                        setForm({ ...form, education: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Branch / Major"
                      value={ed.branch}
                      onChange={(e) => {
                        const copy = [...form.education];
                        copy[idx] = { ...ed, branch: e.target.value };
                        setForm({ ...form, education: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="College / University"
                      value={ed.institution}
                      onChange={(e) => {
                        const copy = [...form.education];
                        copy[idx] = { ...ed, institution: e.target.value };
                        setForm({ ...form, education: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      placeholder="CGPA / Percentage"
                      value={ed.cgpa}
                      onChange={(e) => {
                        const copy = [...form.education];
                        copy[idx] = { ...ed, cgpa: e.target.value };
                        setForm({ ...form, education: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Start Year"
                        value={ed.start_year}
                        onChange={(e) => {
                          const copy = [...form.education];
                          copy[idx] = { ...ed, start_year: e.target.value };
                          setForm({ ...form, education: copy });
                        }}
                        onBlur={() => persistProfile(form)}
                        className="w-1/2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                      <input
                        placeholder="End Year"
                        value={ed.end_year}
                        onChange={(e) => {
                          const copy = [...form.education];
                          copy[idx] = { ...ed, end_year: e.target.value };
                          setForm({ ...form, education: copy });
                        }}
                        onBlur={() => persistProfile(form)}
                        className="w-1/2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persistProfile({
                        ...form,
                        education: form.education.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "skills" && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Technical & Soft Skills (Evidence-Aware)
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Skill (e.g., Python, SQL)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={newSkillLevel}
                  onChange={(e) => setNewSkillLevel(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
                <input
                  value={newSkillEvidence}
                  onChange={(e) => setNewSkillEvidence(e.target.value)}
                  placeholder="Where used? (project/cert)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSkill.trim()) return;
                    persistProfile({
                      ...form,
                      skills: [
                        ...form.skills,
                        {
                          name: newSkill.trim(),
                          category: "Technical",
                          self_level: newSkillLevel,
                          evidence_summary: newSkillEvidence.trim(),
                          verified_level: newSkillEvidence.trim() ? "Evidenced" : "Unverified",
                        },
                      ],
                    });
                    setNewSkill("");
                    setNewSkillEvidence("");
                  }}
                  className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  + Add Skill
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {form.skills.map((sk, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                      sk.verified_level === "Evidenced"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <span className="font-semibold">{sk.name}</span>
                    <span className="text-[10px] opacity-75">
                      ({sk.self_level} · {sk.verified_level})
                    </span>
                    <button
                      onClick={() =>
                        persistProfile({
                          ...form,
                          skills: form.skills.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Soft Skills (Communication, Teamwork, Leadership)
                </label>
                <div className="flex gap-2">
                  <input
                    value={softInput}
                    onChange={(e) => setSoftInput(e.target.value)}
                    placeholder="Add soft skill..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!softInput.trim()) return;
                      persistProfile({
                        ...form,
                        soft_skills: [...form.soft_skills, softInput.trim()],
                      });
                      setSoftInput("");
                    }}
                    className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {form.soft_skills.map((s, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {s}
                      <button
                        onClick={() =>
                          persistProfile({
                            ...form,
                            soft_skills: form.soft_skills.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "projects" && (
            <div className="space-y-5">
              {/* Authorized GitHub Importer */}
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-cyan-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Github className="h-4 w-4 text-indigo-700" />
                    Import Public Projects from GitHub
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={githubAuth}
                      onChange={(e) => setGithubAuth(e.target.checked)}
                    />
                    I authorize importing my public GitHub repositories
                  </label>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    value={githubUsername}
                    onChange={(e) => setGithubUsername(e.target.value)}
                    placeholder="GitHub username (e.g., torvalds)"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={importingGH || !githubAuth}
                    onClick={handleGithubImport}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {importingGH ? "Importing..." : "Import Repos"}
                  </button>
                </div>
                {ghMsg && <p className="mt-2 text-xs font-medium text-indigo-800">{ghMsg}</p>}
              </div>

              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">Projects</h2>
                <button
                  type="button"
                  onClick={() =>
                    persistProfile({
                      ...form,
                      projects: [
                        ...form.projects,
                        {
                          title: "New Project",
                          description: "",
                          tech_stack: [],
                          outcomes: "",
                          repo_url: "",
                          demo_url: "",
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </button>
              </div>

              {form.projects.map((proj, idx) => (
                <div key={idx} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      placeholder="Project Title"
                      value={proj.title}
                      onChange={(e) => {
                        const copy = [...form.projects];
                        copy[idx] = { ...proj, title: e.target.value };
                        setForm({ ...form, projects: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                    />
                    <input
                      placeholder="Tech stack (comma separated: Python, SQL)"
                      value={proj.tech_stack.join(", ")}
                      onChange={(e) => {
                        const copy = [...form.projects];
                        copy[idx] = {
                          ...proj,
                          tech_stack: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setForm({ ...form, projects: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="What problem did you solve and how did you build it?"
                    value={proj.description}
                    onChange={(e) => {
                      const copy = [...form.projects];
                      copy[idx] = { ...proj, description: e.target.value };
                      setForm({ ...form, projects: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Measurable outcomes (e.g., 89% F1 score, 2x faster queries, live demo)"
                    value={proj.outcomes}
                    onChange={(e) => {
                      const copy = [...form.projects];
                      copy[idx] = { ...proj, outcomes: e.target.value };
                      setForm({ ...form, projects: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleFollowup(idx)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {loadingFollowup === idx
                        ? "Thinking..."
                        : "Ask AI Follow-up Questions to Strengthen"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistProfile({
                          ...form,
                          projects: form.projects.filter((_, i) => i !== idx),
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>

                  {followupMap[idx] && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                      <div className="font-semibold">Answer these in your description/outcomes above:</div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        {followupMap[idx].map((q, qi) => (
                          <li key={qi}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === "experience" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Internships & Work Experience (Optional)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    persistProfile({
                      ...form,
                      experience: [
                        ...form.experience,
                        {
                          organization: "",
                          role: "",
                          duration: "",
                          responsibilities: "",
                          outcomes: "",
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Internship
                </button>
              </div>
              {form.experience.length === 0 && (
                <p className="text-xs text-slate-500">
                  No internships yet—totally fine! Freshers can skip this section and showcase projects instead.
                </p>
              )}
              {form.experience.map((ex, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      placeholder="Organization"
                      value={ex.organization}
                      onChange={(e) => {
                        const copy = [...form.experience];
                        copy[idx] = { ...ex, organization: e.target.value };
                        setForm({ ...form, experience: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Role"
                      value={ex.role}
                      onChange={(e) => {
                        const copy = [...form.experience];
                        copy[idx] = { ...ex, role: e.target.value };
                        setForm({ ...form, experience: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Duration (e.g., May–Jul 2026)"
                      value={ex.duration}
                      onChange={(e) => {
                        const copy = [...form.experience];
                        copy[idx] = { ...ex, duration: e.target.value };
                        setForm({ ...form, experience: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Key responsibilities & technologies used..."
                    value={ex.responsibilities}
                    onChange={(e) => {
                      const copy = [...form.experience];
                      copy[idx] = { ...ex, responsibilities: e.target.value };
                      setForm({ ...form, experience: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Quantified outcomes..."
                    value={ex.outcomes}
                    onChange={(e) => {
                      const copy = [...form.experience];
                      copy[idx] = { ...ex, outcomes: e.target.value };
                      setForm({ ...form, experience: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      persistProfile({
                        ...form,
                        experience: form.experience.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "certs" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Certifications (Optional)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    persistProfile({
                      ...form,
                      certifications: [
                        ...form.certifications,
                        { course_name: "", provider: "", completion_date: "", credential_url: "" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Certification
                </button>
              </div>
              {form.certifications.map((c, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
                  <input
                    placeholder="Course / Cert Name"
                    value={c.course_name}
                    onChange={(e) => {
                      const copy = [...form.certifications];
                      copy[idx] = { ...c, course_name: e.target.value };
                      setForm({ ...form, certifications: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    placeholder="Provider (Kaggle, freeCodeCamp...)"
                    value={c.provider}
                    onChange={(e) => {
                      const copy = [...form.certifications];
                      copy[idx] = { ...c, provider: e.target.value };
                      setForm({ ...form, certifications: copy });
                    }}
                    onBlur={() => persistProfile(form)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      placeholder="Date (2026-08)"
                      value={c.completion_date}
                      onChange={(e) => {
                        const copy = [...form.certifications];
                        copy[idx] = { ...c, completion_date: e.target.value };
                        setForm({ ...form, certifications: copy });
                      }}
                      onBlur={() => persistProfile(form)}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        persistProfile({
                          ...form,
                          certifications: form.certifications.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-xl bg-rose-50 px-3 text-xs font-semibold text-rose-600"
                    >
                      Del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "extras" && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Achievements, Activities & Portfolio Links
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  placeholder="LinkedIn URL"
                  value={form.linkedin_url}
                  onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                  onBlur={() => persistProfile(form)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="GitHub URL"
                  value={form.github_url}
                  onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                  onBlur={() => persistProfile(form)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Portfolio URL"
                  value={form.portfolio_url}
                  onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                  onBlur={() => persistProfile(form)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Achievements (Hackathons, Awards, Competitions)
                </label>
                <div className="flex gap-2">
                  <input
                    value={achInput}
                    onChange={(e) => setAchInput(e.target.value)}
                    placeholder="Add achievement..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!achInput.trim()) return;
                      persistProfile({
                        ...form,
                        achievements: [...form.achievements, achInput.trim()],
                      });
                      setAchInput("");
                    }}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-700">
                  {form.achievements.map((a, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                      <span>{a}</span>
                      <button
                        onClick={() =>
                          persistProfile({
                            ...form,
                            achievements: form.achievements.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-600"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Activities (Clubs, Volunteering, Leadership)
                </label>
                <div className="flex gap-2">
                  <input
                    value={actInput}
                    onChange={(e) => setActInput(e.target.value)}
                    placeholder="Add club or leadership activity..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!actInput.trim()) return;
                      persistProfile({
                        ...form,
                        activities: [...form.activities, actInput.trim()],
                      });
                      setActInput("");
                    }}
                    className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-700">
                  {form.activities.map((a, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                      <span>{a}</span>
                      <button
                        onClick={() =>
                          persistProfile({
                            ...form,
                            activities: form.activities.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-600"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {showPreview && (
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live Resume Preview (Syncing from Master Profile)
            </div>
            <ResumePreview content={previewContent} templateId="technical-pro" />
          </div>
        )}
      </div>
    </div>
  );
};
