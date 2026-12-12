export type PageRoute =
  | "hub"
  | "profile"
  | "wizard"
  | "ats"
  | "weakness"
  | "roadmap"
  | "career"
  | "privacy";

export interface UserInfo {
  id: number;
  email: string;
  full_name: string;
  is_guest: boolean;
}

export interface EducationEntry {
  id?: number;
  degree: string;
  institution: string;
  branch: string;
  cgpa: string;
  start_year: string;
  end_year: string;
}

export interface SkillEntry {
  id?: number;
  name: string;
  category: string;
  self_level: string;
  evidence_summary: string;
  verified_level: string;
}

export interface ProjectEntry {
  id?: number;
  title: string;
  description: string;
  tech_stack: string[];
  outcomes: string;
  repo_url: string;
  demo_url: string;
}

export interface ExperienceEntry {
  id?: number;
  organization: string;
  role: string;
  duration: string;
  responsibilities: string;
  outcomes: string;
}

export interface CertificationEntry {
  id?: number;
  course_name: string;
  provider: string;
  completion_date: string;
  credential_url: string;
}

export interface StudentProfile {
  id?: number;
  user_id?: number;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  target_role: string;
  career_category: string;
  experience_level: string;
  career_objective: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  soft_skills: string[];
  activities: string[];
  achievements: string[];
  education: EducationEntry[];
  skills: SkillEntry[];
  projects: ProjectEntry[];
  experience: ExperienceEntry[];
  certifications: CertificationEntry[];
  completion_pct: number;
  updated_at?: string;
}

export interface ResumeContent {
  header: {
    full_name: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin_url?: string;
    github_url?: string;
    portfolio_url?: string;
  };
  target_role?: string;
  summary: string;
  skills: string[];
  skills_grouped?: Record<string, string[]>;
  projects: Array<{
    title: string;
    description: string;
    tech_stack: string[];
    outcomes?: string;
    repo_url?: string;
    demo_url?: string;
  }>;
  experience: Array<{
    organization: string;
    role: string;
    duration?: string;
    responsibilities: string;
    outcomes?: string;
  }>;
  education: Array<{
    degree: string;
    institution: string;
    branch?: string;
    cgpa?: string;
    start_year?: string;
    end_year?: string;
  }>;
  certifications: Array<{
    course_name: string;
    provider?: string;
    completion_date?: string;
    credential_url?: string;
  }>;
  achievements?: string[];
  activities?: string[];
  soft_skills?: string[];
}

export interface ResumeItem {
  id: number;
  title: string;
  template_id: string;
  target_role: string;
  content: ResumeContent;
  current_version: number;
  latest_ats_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface ResumeVersion {
  id: number;
  version_number: number;
  change_note: string;
  ats_score_snapshot: number | null;
  snapshot: ResumeContent;
  created_at: string;
}

export interface JobDescriptionItem {
  id: number;
  title: string;
  company: string;
  raw_text: string;
  parsed: {
    title: string;
    company: string;
    career_category: string;
    experience_hint: string;
    must_have_skills: string[];
    good_to_have_skills: string[];
    summary: string;
  };
  created_at: string;
}

export interface ATSFinding {
  id?: number;
  severity: "critical" | "warning" | "info";
  category: string;
  message: string;
  recommendation: string;
}

export interface ATSScanResult {
  id: number;
  resume_id: number;
  jd_id: number | null;
  overall_score: number;
  keyword_score: number;
  semantic_score: number;
  evidence_score: number;
  format_score: number;
  completeness_score: number;
  matched_skills: string[];
  missing_skills: string[];
  unverified_skills: string[];
  previous_scan_id: number | null;
  score_delta: number | null;
  findings: ATSFinding[];
  created_at: string;
  disclaimer: string;
}

export interface WeaknessReportData {
  profile_completeness: number;
  job_readiness_score: number;
  readiness_disclaimer: string;
  strengths: string[];
  weaknesses: string[];
  recommended_next_actions: string[];
  technical_skills_analysis: Array<{
    skill: string;
    status: string;
    evidence_count: number;
    evidence_sources: string[];
    recommendation: string;
  }>;
  resume_quality_checks: Array<{
    check: string;
    passed: boolean;
    detail: string;
  }>;
  job_readiness_dimensions: Array<{
    dimension: string;
    score: number;
    weight: string;
  }>;
  personal_recommendations: Array<{
    area: string;
    severity_label: string;
    what_is_weak: string;
    recommendations: string[];
  }>;
  gap_skills: string[];
}

export interface RoadmapData {
  target_role: string;
  total_items: number;
  completed_items: number;
  completion_pct: number;
  items: Array<{
    priority: number;
    skill_key: string;
    activity_title: string;
    type: string;
    current_status: string;
    progress_status: string;
    evidence_added: boolean;
    why_needed: string;
    beginner_explanation: string;
    resources: Array<{
      title: string;
      provider: string;
      url: string;
      is_free: boolean;
      prerequisites: string;
      last_verified: string;
    }>;
    expected_outcomes: string[];
    practical_exercise: string;
    mini_project: string;
    evidence_to_add: string;
  }>;
}

export interface TemplateRecommendation {
  id: number;
  slug: string;
  name: string;
  category: string;
  experience_fit: string;
  ats_safe: boolean;
  warning_text: string;
  description: string;
  match_score: number;
  recommended: boolean;
  recommendation_reason: string;
  community_stats: {
    sample_size: number;
    shortlisted_count: number;
    verified_count: number;
    note: string;
  };
}

export interface ApplicationItem {
  id: number;
  resume_id: number | null;
  jd_id: number | null;
  company: string;
  role_title: string;
  status: string;
  applied_date: string;
  notes: string;
}

export interface HealthInfo {
  status: string;
  app: string;
  version: string;
  database_backend: string;
  ollama: {
    available: boolean;
    base_url: string;
    configured_model: string;
    installed_models: string[];
  };
  tika_configured: boolean;
}
