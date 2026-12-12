import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Briefcase,
  CheckCircle2,
  FileText,
  LayoutTemplate,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "../api/client";
import type {
  ApplicationItem,
  JobDescriptionItem,
  PageRoute,
  ResumeItem,
  TemplateRecommendation,
} from "../types";

interface CareerSuiteProps {
  resumes: ResumeItem[];
  jds: JobDescriptionItem[];
  onCreatedJDAndNavigate: (jd: JobDescriptionItem, route: PageRoute) => void;
}

export const CareerSuite: React.FC<CareerSuiteProps> = ({
  resumes,
  jds,
  onCreatedJDAndNavigate,
}) => {
  const [tab, setTab] = useState<"templates" | "matches" | "applications" | "cover" | "assistant">(
    "templates"
  );

  const [templates, setTemplates] = useState<TemplateRecommendation[]>([]);
  const [matches, setMatches] = useState<
    Array<{
      title: string;
      company: string;
      category: string;
      raw_text: string;
      match_pct: number;
      matched_skills: string[];
      missing_skills: string[];
    }>
  >([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [newCompany, setNewCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newNotes, setNewNotes] = useState("");

  // Cover letter & interview prep
  const [clCompany, setClCompany] = useState("");
  const [clRole, setClRole] = useState("");
  const [clJdId, setClJdId] = useState<number | "">("");
  const [coverLetter, setCoverLetter] = useState("");
  const [interviewQs, setInterviewQs] = useState<
    Array<{ type: string; question: string; tip: string }>
  >([]);

  // Assistant chat
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{ sender: "user" | "ai"; text: string }>>([
    {
      sender: "ai",
      text: "Hi! Ask me about your skill gaps, what project to build next, or how to prepare for target role interviews.",
    },
  ]);
  const [busy, setBusy] = useState(false);

  const refreshData = async () => {
    const [tpls, jobM, apps] = await Promise.all([
      api.getTemplates(),
      api.sampleJobMatches(),
      api.listApplications(),
    ]);
    setTemplates(tpls);
    setMatches(jobM);
    setApplications(apps);
  };

  useEffect(() => {
    refreshData().catch(() => {});
  }, []);

  const handleFeedback = async (slug: string, outcome: "shortlisted" | "interview" | "applied") => {
    await api.submitTemplateFeedback(slug, "Target Role", outcome);
    const tpls = await api.getTemplates();
    setTemplates(tpls);
  };

  const handleTailorForSample = async (sample: (typeof matches)[number]) => {
    const jd = await api.analyzeJD(sample.raw_text, sample.title, sample.company);
    onCreatedJDAndNavigate(jd, "wizard");
  };

  const handleAddApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.trim() || !newRole.trim()) return;
    await api.createApplication({
      company: newCompany,
      role_title: newRole,
      resume_id: resumes[0]?.id || null,
      status: "Applied",
      notes: newNotes,
    });
    setNewCompany("");
    setNewRole("");
    setNewNotes("");
    setApplications(await api.listApplications());
  };

  const handleStatusChange = async (id: number, status: string) => {
    await api.updateApplication(id, { status });
    setApplications(await api.listApplications());
  };

  const handleGenerateCoverLetter = async () => {
    setBusy(true);
    try {
      const res = await api.buildCoverLetter({
        jd_id: clJdId ? Number(clJdId) : null,
        company: clCompany,
        role_title: clRole,
      });
      setCoverLetter(res.cover_letter);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateInterview = async () => {
    setBusy(true);
    try {
      const res = await api.buildInterviewPrep({
        jd_id: clJdId ? Number(clJdId) : null,
        target_role: clRole,
      });
      setInterviewQs(res.questions);
    } finally {
      setBusy(false);
    }
  };

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatHistory((h) => [...h, { sender: "user", text: msg }]);
    setBusy(true);
    try {
      const res = await api.askAssistant(msg);
      setChatHistory((h) => [...h, { sender: "ai", text: res.reply }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Career Suite — Templates, Job Matches, Tracker & AI Assistant
        </h1>
        <p className="text-sm text-slate-500">
          Everything connected to your Master Profile: smart templates, job matching, applications, cover letters & interview prep.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "templates", label: "Smart Templates & Community", icon: LayoutTemplate },
          { id: "matches", label: "Job Matches", icon: Sparkles },
          { id: "applications", label: "Application Tracker", icon: Briefcase },
          { id: "cover", label: "Cover Letter & Interview Prep", icon: FileText },
          { id: "assistant", label: "AI Career Assistant", icon: MessageSquare },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-slate-900 text-white shadow-md"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Smart Templates */}
      {tab === "templates" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <div key={tpl.slug} className="glass-card flex flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">{tpl.name}</h2>
                  <div className="flex items-center gap-1.5">
                    {tpl.recommended && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        Best Fit ({tpl.match_score}%)
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        tpl.ats_safe
                          ? "bg-sky-100 text-sky-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {tpl.ats_safe ? "ATS Safe" : "ATS Caution"}
                    </span>
                  </div>
                </div>
                <div className="mt-1 text-xs font-medium text-indigo-700">{tpl.experience_fit}</div>
                <p className="mt-2 text-xs text-slate-600">{tpl.description}</p>
                <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">
                  <strong>Why recommended:</strong> {tpl.recommendation_reason}
                </p>
                {tpl.warning_text && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{tpl.warning_text}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Community Shortlisted: <strong>{tpl.community_stats.shortlisted_count}</strong> /{" "}
                    {tpl.community_stats.sample_size} sample(s)
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleFeedback(tpl.slug, "shortlisted")}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      + Log Shortlist
                    </button>
                    <button
                      onClick={() => handleFeedback(tpl.slug, "interview")}
                      className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      + Log Interview
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Job Matches */}
      {tab === "matches" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {matches.map((m, idx) => (
            <div key={idx} className="glass-card rounded-3xl p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                    {m.category}
                  </span>
                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900">{m.title}</h2>
                  <p className="text-xs text-slate-500">{m.company}</p>
                </div>
                <span
                  className={`rounded-2xl px-3 py-1.5 font-display text-sm font-extrabold ${
                    m.match_pct >= 70
                      ? "bg-emerald-100 text-emerald-800"
                      : m.match_pct >= 45
                      ? "bg-amber-100 text-amber-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {m.match_pct}% Match
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-emerald-700">You already match: </span>
                  {m.matched_skills.join(", ") || "None yet"}
                </div>
                <div>
                  <span className="font-semibold text-rose-700">Missing requirements: </span>
                  {m.missing_skills.join(", ") || "None!"}
                </div>
              </div>

              <button
                onClick={() => handleTailorForSample(m)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-105"
              >
                Tailor Resume for This Job →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Application Tracker */}
      {tab === "applications" && (
        <div className="space-y-4">
          <form onSubmit={handleAddApplication} className="glass-card grid grid-cols-1 gap-3 rounded-3xl p-5 sm:grid-cols-4">
            <input
              required
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Company (e.g., NeuralStack)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Role Title"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Interview notes or referral..."
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Log Application
            </button>
          </form>

          <div className="glass-card overflow-x-auto rounded-3xl p-5">
            {applications.length === 0 ? (
              <p className="text-xs text-slate-500">
                No applications logged yet. Add one above to track Applied → Shortlisted → Interview → Selected!
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Company</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Notes</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{a.company}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{a.role_title}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{a.applied_date}</td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={a.status}
                          onChange={(e) => handleStatusChange(a.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold"
                        >
                          {["Applied", "Shortlisted", "Interview", "Selected", "Rejected"].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{a.notes}</td>
                      <td className="py-2.5">
                        <button
                          onClick={async () => {
                            await api.deleteApplication(a.id);
                            setApplications(await api.listApplications());
                          }}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Cover Letter & Interview Prep */}
      {tab === "cover" && (
        <div className="space-y-5">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={clCompany}
                onChange={(e) => setClCompany(e.target.value)}
                placeholder="Company Name"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={clRole}
                onChange={(e) => setClRole(e.target.value)}
                placeholder="Target Role"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={clJdId}
                onChange={(e) => setClJdId(e.target.value ? Number(e.target.value) : "")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Optional: Saved JD</option>
                {jds.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} @ {j.company}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                disabled={busy}
                onClick={handleGenerateCoverLetter}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm"
              >
                Generate Tailored Cover Letter
              </button>
              <button
                disabled={busy}
                onClick={handleGenerateInterview}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm"
              >
                Generate Interview Prep Questions
              </button>
            </div>
          </div>

          {coverLetter && (
            <div className="glass-card rounded-3xl p-6">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Generated Cover Letter
              </h3>
              <textarea
                rows={10}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="mt-3 w-full rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700"
              />
            </div>
          )}

          {interviewQs.length > 0 && (
            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Role & Project Interview Questions
              </h3>
              {interviewQs.map((q, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                  <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                    {q.type}
                  </span>
                  <div className="mt-1.5 text-sm font-bold text-slate-900">{q.question}</div>
                  <div className="mt-1 flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Tip: {q.tip}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: AI Career Assistant Chat */}
      {tab === "assistant" && (
        <div className="glass-card flex flex-col rounded-3xl p-6">
          <div className="mb-3 flex flex-wrap gap-2">
            {[
              "What are my biggest skill weaknesses?",
              "What project should I build next?",
              "How should I prepare for interviews?",
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={() => setChatInput(prompt)}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-4">
            {chatHistory.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-2.5 ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.sender === "ai" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-xl whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-800 shadow-sm"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAskAssistant} className="mt-3 flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask ResuMatch AI Career Assistant..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md"
            >
              <Send className="h-4 w-4" /> Ask
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
