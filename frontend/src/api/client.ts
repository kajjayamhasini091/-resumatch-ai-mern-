import type {
  ApplicationItem,
  ATSScanResult,
  HealthInfo,
  JobDescriptionItem,
  ResumeItem,
  ResumeVersion,
  RoadmapData,
  StudentProfile,
  TemplateRecommendation,
  UserInfo,
  WeaknessReportData,
} from "../types";

const TOKEN_KEY = "resumatch_token";
const USER_KEY = "resumatch_user";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): UserInfo | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserInfo;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: UserInfo): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || detail;
    } catch {
      // keep status fallback
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<HealthInfo>("/api/health"),

  // Auth & Privacy
  demoLogin: () => request<{ access_token: string; user: UserInfo }>("/api/auth/demo", { method: "POST" }),
  register: (full_name: string, email: string, password: string) =>
    request<{ access_token: string; user: UserInfo }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ full_name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: UserInfo }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  exportData: () => request<Record<string, unknown>>("/api/auth/export"),
  deleteAccount: () => request<{ status: string }>("/api/auth/account", { method: "DELETE" }),

  // Master Profile
  getProfile: () => request<StudentProfile>("/api/profile"),
  saveProfile: (profile: StudentProfile) =>
    request<StudentProfile>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    }),
  getFollowups: (project_title: string, description: string, tech_stack: string[]) =>
    request<{ questions: string[] }>("/api/profile/followups", {
      method: "POST",
      body: JSON.stringify({ project_title, description, tech_stack }),
    }),
  importGithub: (username: string, max_repos = 4) =>
    request<{ imported_count: number; profile: StudentProfile }>("/api/profile/import-github", {
      method: "POST",
      body: JSON.stringify({ username, max_repos, authorized: true }),
    }),

  // Resumes
  listResumes: () => request<ResumeItem[]>("/api/resumes"),
  uploadResume: (file: File, sync_to_profile = true) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("sync_to_profile", String(sync_to_profile));
    return request<{ resume: ResumeItem; baseline_ats: ATSScanResult; parser_warnings: string[] }>(
      "/api/resumes/upload",
      { method: "POST", body: fd }
    );
  },
  generateResume: (payload: {
    title: string;
    template_id: string;
    target_role: string;
    jd_id?: number | null;
    include_sections?: string[];
  }) =>
    request<{ resume: ResumeItem; initial_ats: ATSScanResult }>("/api/resumes/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateResume: (
    id: number,
    payload: { title?: string; template_id?: string; target_role?: string; content: unknown; change_note: string }
  ) =>
    request<ResumeItem>(`/api/resumes/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  improveResume: (id: number, instruction: string, section = "all", jd_id?: number | null) =>
    request<{
      resume: ResumeItem;
      change_note: string;
      before_score: number;
      after_score: number;
      delta: number;
      after_scan: ATSScanResult;
    }>(`/api/resumes/${id}/improve`, {
      method: "POST",
      body: JSON.stringify({ instruction, section, jd_id }),
    }),
  getResumeVersions: (id: number) => request<ResumeVersion[]>(`/api/resumes/${id}/versions`),
  downloadDocx: async (id: number, filename: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/resumes/${id}/export/docx`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Failed to export DOCX");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename.replace(/[^a-z0-9_-]/gi, "_")}.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // JDs & Analysis
  analyzeJD: (raw_text: string, title = "", company = "") =>
    request<JobDescriptionItem>("/api/jds/analyze", {
      method: "POST",
      body: JSON.stringify({ raw_text, title, company }),
    }),
  listJDs: () => request<JobDescriptionItem[]>("/api/jds"),
  sampleJobMatches: () =>
    request<
      Array<{
        title: string;
        company: string;
        category: string;
        raw_text: string;
        match_pct: number;
        matched_skills: string[];
        missing_skills: string[];
      }>
    >("/api/jds/samples"),
  runATSScan: (payload: {
    resume_id: number;
    jd_id?: number | null;
    jd_text?: string;
    jd_title?: string;
    jd_company?: string;
  }) =>
    request<ATSScanResult>("/api/analysis/ats-scan", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listATSScans: () => request<ATSScanResult[]>("/api/analysis/ats-scans"),
  getWeaknessReport: (jdId?: number | null) =>
    request<WeaknessReportData>(
      jdId ? `/api/analysis/weakness?jd_id=${jdId}` : "/api/analysis/weakness"
    ),

  // Career Suite
  getRoadmap: (jdId?: number | null) =>
    request<RoadmapData>(jdId ? `/api/career/roadmap?jd_id=${jdId}` : "/api/career/roadmap"),
  completeRoadmapItem: (skillKey: string, evidence_note = "") =>
    request<{ skill_key: string; status: string; profile_completion_pct: number }>(
      "/api/career/roadmap/complete",
      {
        method: "POST",
        body: JSON.stringify({ skill_key: skillKey, add_evidence_to_profile: true, evidence_note }),
      }
    ),
  getTemplates: () => request<TemplateRecommendation[]>("/api/career/templates"),
  submitTemplateFeedback: (slug: string, target_role: string, outcome: "shortlisted" | "interview" | "applied") =>
    request<{ status: string }>(`/api/career/templates/${slug}/feedback`, {
      method: "POST",
      body: JSON.stringify({ target_role, outcome }),
    }),
  listApplications: () => request<ApplicationItem[]>("/api/career/applications"),
  createApplication: (payload: Partial<ApplicationItem>) =>
    request<ApplicationItem>("/api/career/applications", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateApplication: (id: number, payload: { status?: string; notes?: string }) =>
    request<ApplicationItem>(`/api/career/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteApplication: (id: number) =>
    request<{ status: string }>(`/api/career/applications/${id}`, { method: "DELETE" }),
  askAssistant: (message: string, jd_id?: number | null) =>
    request<{ source: string; reply: string }>("/api/career/assistant", {
      method: "POST",
      body: JSON.stringify({ message, jd_id }),
    }),
  buildCoverLetter: (payload: { jd_id?: number | null; company?: string; role_title?: string; jd_text?: string }) =>
    request<{ source: string; cover_letter: string }>("/api/career/cover-letter", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  buildInterviewPrep: (payload: { jd_id?: number | null; target_role?: string; jd_text?: string }) =>
    request<{
      target_role: string;
      questions: Array<{ type: string; question: string; tip: string }>;
    }>("/api/career/interview-prep", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
