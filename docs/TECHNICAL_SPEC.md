# ResuMatch AI — Technical Specification

> **Free-First Unified Career Companion: Resume Engine + Analysis Engine + Career Engine**

## 1. Architectural Vision & Free-First Guarantee

ResuMatch AI is built around **One Master Student Profile** powering three decoupled engines:

1. **Resume Engine**: Guided onboarding, PDF/DOCX extraction, role-aware template intelligence, AI bullet/summary writer, versioned editing, and ATS-safe PDF/DOCX export.
2. **Analysis Engine**: 5-scan explainable ATS Compatibility Estimator, 4-dimension Personal Skill & Resume Weakness Analyzer, evidence-based verification (no unbacked skill fabrication), and before/after re-scan comparison.
3. **Career Engine**: Verified-free Learning Roadmap (freeCodeCamp, Kaggle, Microsoft Learn, Hugging Face, AWS Skill Builder), Job Matcher, Application Tracker, Cover Letter Builder, Interview Prep, and Career Assistant.

### Free-First Dependency Policy
- **Zero mandatory paid APIs**: Every core workflow (Profile Builder, Resume Wizard, PDF/DOCX parsing, ATS scanning, Weakness Report, Template Preview, Print-to-PDF, DOCX export, Learning Roadmap, Application Tracker) runs deterministically with zero external LLM credits.
- **Optional Local AI Enhancement**: Connects to local **Ollama** (`http://localhost:11434`) for generative bullet rewriting, follow-up questions, cover letters, and career Q&A. When Ollama is unavailable, the **Hybrid AI Service** falls back seamlessly to a deterministic NLP & structured template engine.
- **Zero-Setup Dev DB + Production Scale**: Uses SQLite by default for instant local startup on Windows/macOS/Linux and supports PostgreSQL 16 + `pgvector` via `DATABASE_URL` (`docker-compose.yml` included).

---

## 2. Screen-by-Screen UI Architecture

| Route / View | Purpose | Key Interactive Components |
|---|---|---|
| `/` (`LandingHub`) | Three Starting Journeys | Option A (Start from Scratch), Option B (Upload Existing Resume), Option C (Build for Target Job) + Quick Demo Login |
| `/profile` (`ProfileBuilder`) | Master Student Profile | 11 collapsible sections (Personal required; all others optional), auto-save indicator, completion %, GitHub Repo Importer, AI Follow-up Question drawer, live mini-preview |
| `/wizard` (`ResumeWizard`) | 9-Step Creation & Editor | Career category, experience level, profile sync, skill evidence tagging, project bullet polisher, intelligent template picker + ATS warnings, split-screen editor + A4 live preview, version snapshots, Print-to-PDF & `.docx` download |
| `/ats` (`AtsScanner`) | ATS Compatibility & Re-Scan | JD Paste + Smart JD Extraction, 5-Scan breakdown gauges (Keyword, Semantic, Evidence, Format, Completeness), missing keyword pills, natural-language / section AI improvement loop, Before vs. After re-scan delta |
| `/weakness` (`WeaknessReport`) | Weakness & Career Readiness | Career Readiness Report (works even with 0 resumes), 4 analysis tabs (Technical Skills Evidence Table, 10-Point Resume Quality Audit, 7-Dimension Job Readiness, Actionable Fix Cards) |
| `/roadmap` (`LearningRoadmap`) | Personalized Action Plan | Priority action table, beginner explanations, verified-free course cards (`is_free=true`, prerequisites, verified date), practical exercises, mini-projects, progress tracker, "Complete & Add Evidence" |
| `/career` (`CareerSuite`) | Unified Career Workspace | Intelligent Template Gallery + Community Insights, Sample JD Job Matcher, Application Tracker (`Applied` → `Selected`), Cover Letter Generator, JD Interview Prep, AI Career Assistant Chat |
| `/privacy` (`PrivacySettings`) | Free Stack & Data Control | Ollama/DB live health check, Export All Data (JSON), Permanent Account & Data Deletion |

---

## 3. Database Schema (Unified 17-Entity Model)

Supported in both **SQLAlchemy (SQLite / PostgreSQL)** and **`docs/postgres_pgvector_schema.sql`**:

1. `users`: `id`, `email`, `full_name`, `password_hash`, `is_guest`, `created_at`
2. `student_profiles`: `id`, `user_id` (unique FK), `target_role`, `career_category`, `experience_level`, `career_objective`, `phone`, `location`, `linkedin_url`, `github_url`, `portfolio_url`, `soft_skills_json`, `activities_json`, `achievements_json`, `completion_pct`, `updated_at`
3. `education_entries`: `id`, `profile_id`, `degree`, `institution`, `branch`, `cgpa`, `start_year`, `end_year`
4. `skill_entries`: `id`, `profile_id`, `name`, `category`, `self_level`, `evidence_summary`, `verified_level`
5. `project_entries`: `id`, `profile_id`, `title`, `description`, `tech_stack_json`, `outcomes`, `repo_url`, `demo_url`
6. `experience_entries`: `id`, `profile_id`, `organization`, `role`, `duration`, `responsibilities`, `outcomes`
7. `certification_entries`: `id`, `profile_id`, `course_name`, `provider`, `completion_date`, `credential_url`
8. `resumes`: `id`, `user_id`, `title`, `template_id`, `target_role`, `content_json`, `current_version`, `created_at`, `updated_at`
9. `resume_versions`: `id`, `resume_id`, `version_number`, `snapshot_json`, `change_note`, `ats_score_snapshot`, `created_at`
10. `job_descriptions`: `id`, `user_id`, `title`, `company`, `raw_text`, `parsed_json`, `embedding_json` (or `vector(384)` in pgvector), `created_at`
11. `jd_skills`: `id`, `jd_id`, `skill_name`, `priority` (`must_have` | `good_to_have`), `category`
12. `ats_scans`: `id`, `user_id`, `resume_id`, `jd_id`, `overall_score`, `keyword_score`, `semantic_score`, `evidence_score`, `format_score`, `completeness_score`, `previous_scan_id`, `created_at`
13. `ats_findings`: `id`, `scan_id`, `severity` (`critical` | `warning` | `info`), `category`, `message`, `recommendation`
14. `templates`: `id`, `slug`, `name`, `category`, `experience_fit`, `ats_safe`, `warning_text`, `description`
15. `template_feedback`: `id`, `template_id`, `user_id`, `target_role`, `outcome` (`shortlisted` | `interview` | `applied`), `verified`, `created_at`
16. `applications`: `id`, `user_id`, `resume_id`, `jd_id`, `company`, `role_title`, `status`, `applied_date`, `notes`
17. `roadmap_items` & `improvement_history`: tracks personalized learning progress, resource completion, and AI edit logs.

---

## 4. Explainable Scoring Formulas

> **Transparency Disclaimer**: ATS Compatibility Score and Job Readiness Score are **internal guidance estimates**, never predictions of actual employer ATS or hiring outcomes.

### A. ATS Compatibility Estimate (0–100)
$$\text{ATS}_{\text{total}} = S_{\text{keyword}} + S_{\text{semantic}} + S_{\text{evidence}} + S_{\text{format}} + S_{\text{completeness}}$$

1. **Keyword & Required Skills Match ($S_{\text{keyword}}$, 0–35 pts)**:
   - Weighted match over JD `must_have` skills (weight `2.0`) and `good_to_have` skills (weight `1.0`) using canonical skill normalization + synonym map.
2. **Semantic Alignment ($S_{\text{semantic}}$, 0–25 pts)**:
   - Cosine similarity between TF-IDF (or embedding) vectors of Resume Text vs. JD Text, scaled and bounded `[0, 25]`.
3. **Evidence-Backed Skill Verification ($S_{\text{evidence}}$, 0–20 pts)**:
   - Fraction of matched JD skills that appear inside **Projects**, **Internships**, or **Certifications** (not merely listed in a Skills section). Prevents keyword-stuffing inflation.
4. **ATS Formatting & Parseability ($S_{\text{format}}$, 0–10 pts)**:
   - Starts at 10; deducts for missing email/phone, multi-column layout warnings, excessive/insufficient word count (`< 180` or `> 1100` words), or non-standard section headers.
5. **Completeness & Quantifiable Impact ($S_{\text{completeness}}$, 0–10 pts)**:
   - Action verb density + measurable outcomes regex (`%`, `$`, numbers with scale/time/accuracy units) + presence of core sections (Summary, Education, Skills, Projects/Experience).

### B. Career Readiness Estimate (0–100, works without a resume)
Weighted across 7 student readiness dimensions:
- Target Skill Coverage (25%) + Evidence Depth in Projects/Internships (25%) + Project Count & Outcome Quality (15%) + Practical Experience/Internships (10%) + Certifications (10%) + GitHub/Portfolio Links (10%) + Soft Skills & Activities Evidence (5%).

---

## 5. REST API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `GET /api/auth/export`, `DELETE /api/auth/account`
- `GET /api/profile`, `PUT /api/profile`, `POST /api/profile/followups`, `POST /api/profile/import-github`
- `GET /api/resumes`, `POST /api/resumes/upload`, `POST /api/resumes/generate`, `PUT /api/resumes/{id}`, `POST /api/resumes/{id}/improve`, `GET /api/resumes/{id}/versions`, `GET /api/resumes/{id}/export/docx`
- `POST /api/jds/analyze`, `GET /api/jds`, `GET /api/jds/samples`
- `POST /api/analysis/ats-scan`, `GET /api/analysis/ats-scans`, `GET /api/analysis/weakness`, `GET /api/analysis/readiness`
- `GET /api/career/roadmap`, `POST /api/career/roadmap/{item_id}/complete`, `GET /api/career/templates`, `POST /api/career/templates/{slug}/feedback`, `GET /api/career/applications`, `POST /api/career/applications`, `PATCH /api/career/applications/{id}`, `POST /api/career/assistant`, `POST /api/career/cover-letter`, `POST /api/career/interview-prep`
- `GET /api/health`

---

## 6. Testing Plan
1. **Unit Tests (`backend/tests/test_ats_and_weakness.py`)**:
   - Canonical skill alias matching, evidence-based downgrade when skills lack project proof, ATS score bounds & component breakdown, re-scan delta calculations, 10-point quality audit triggers.
2. **API Integration Tests (`backend/tests/test_api_workflows.py`)**:
   - End-to-end Journeys A (from-scratch profile -> generated resume -> weakness report -> roadmap completion adds evidence), B (resume parse -> ATS scan -> AI improve -> re-scan), C (JD analysis -> targeted resume -> application tracking), plus privacy export & delete.
3. **Parser & Export Tests (`backend/tests/test_export_and_parser.py`)**:
   - Real `.docx` generation via `python-docx` and round-trip parsing back through `parser_service` to verify lossless extraction of sections, email, and skills.
