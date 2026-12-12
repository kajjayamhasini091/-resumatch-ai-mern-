-- ResuMatch AI — Production PostgreSQL + pgvector Schema
-- Run this against PostgreSQL 16+ with the pgvector extension enabled.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_guest BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_role VARCHAR(200) DEFAULT '',
    career_category VARCHAR(100) DEFAULT 'Software Development',
    experience_level VARCHAR(60) DEFAULT 'Fresher / Student',
    career_objective TEXT DEFAULT '',
    phone VARCHAR(50) DEFAULT '',
    location VARCHAR(150) DEFAULT '',
    linkedin_url VARCHAR(300) DEFAULT '',
    github_url VARCHAR(300) DEFAULT '',
    portfolio_url VARCHAR(300) DEFAULT '',
    soft_skills_json JSONB DEFAULT '[]'::jsonb,
    activities_json JSONB DEFAULT '[]'::jsonb,
    achievements_json JSONB DEFAULT '[]'::jsonb,
    completion_pct INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS education_entries (
    id SERIAL PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    degree VARCHAR(150) NOT NULL,
    institution VARCHAR(250) NOT NULL,
    branch VARCHAR(150) DEFAULT '',
    cgpa VARCHAR(40) DEFAULT '',
    start_year VARCHAR(20) DEFAULT '',
    end_year VARCHAR(20) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS skill_entries (
    id SERIAL PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(80) DEFAULT 'Technical',
    self_level VARCHAR(40) DEFAULT 'Intermediate',
    evidence_summary TEXT DEFAULT '',
    verified_level VARCHAR(40) DEFAULT 'Unverified'
);

CREATE TABLE IF NOT EXISTS project_entries (
    id SERIAL PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    tech_stack_json JSONB DEFAULT '[]'::jsonb,
    outcomes TEXT DEFAULT '',
    repo_url VARCHAR(300) DEFAULT '',
    demo_url VARCHAR(300) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS experience_entries (
    id SERIAL PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    organization VARCHAR(200) NOT NULL,
    role VARCHAR(200) NOT NULL,
    duration VARCHAR(100) DEFAULT '',
    responsibilities TEXT DEFAULT '',
    outcomes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS certification_entries (
    id SERIAL PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    course_name VARCHAR(250) NOT NULL,
    provider VARCHAR(150) DEFAULT '',
    completion_date VARCHAR(60) DEFAULT '',
    credential_url VARCHAR(300) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS resumes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    template_id VARCHAR(60) DEFAULT 'classic-ats',
    target_role VARCHAR(200) DEFAULT '',
    content_json JSONB NOT NULL,
    current_version INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resume_versions (
    id SERIAL PRIMARY KEY,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    snapshot_json JSONB NOT NULL,
    change_note VARCHAR(300) DEFAULT '',
    ats_score_snapshot REAL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_descriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    company VARCHAR(200) DEFAULT '',
    raw_text TEXT NOT NULL,
    parsed_json JSONB DEFAULT '{}'::jsonb,
    embedding vector(384),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jd_skills (
    id SERIAL PRIMARY KEY,
    jd_id INTEGER NOT NULL REFERENCES job_descriptions(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    priority VARCHAR(30) DEFAULT 'must_have',
    category VARCHAR(80) DEFAULT 'Technical'
);

CREATE TABLE IF NOT EXISTS ats_scans (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    jd_id INTEGER REFERENCES job_descriptions(id) ON DELETE SET NULL,
    overall_score REAL NOT NULL,
    keyword_score REAL NOT NULL,
    semantic_score REAL NOT NULL,
    evidence_score REAL NOT NULL,
    format_score REAL NOT NULL,
    completeness_score REAL NOT NULL,
    previous_scan_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ats_findings (
    id SERIAL PRIMARY KEY,
    scan_id INTEGER NOT NULL REFERENCES ats_scans(id) ON DELETE CASCADE,
    severity VARCHAR(20) NOT NULL,
    category VARCHAR(80) NOT NULL,
    message TEXT NOT NULL,
    recommendation TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS templates (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(60) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(80) NOT NULL,
    experience_fit VARCHAR(80) NOT NULL,
    ats_safe BOOLEAN DEFAULT TRUE,
    warning_text TEXT DEFAULT '',
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS template_feedback (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_role VARCHAR(150) DEFAULT '',
    outcome VARCHAR(40) NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id INTEGER REFERENCES resumes(id) ON DELETE SET NULL,
    jd_id INTEGER REFERENCES job_descriptions(id) ON DELETE SET NULL,
    company VARCHAR(200) NOT NULL,
    role_title VARCHAR(200) NOT NULL,
    status VARCHAR(40) DEFAULT 'Applied',
    applied_date VARCHAR(40) DEFAULT '',
    notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS roadmap_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_key VARCHAR(120) NOT NULL,
    status VARCHAR(40) DEFAULT 'pending',
    evidence_added BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, skill_key)
);

CREATE TABLE IF NOT EXISTS improvement_history (
    id SERIAL PRIMARY KEY,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    instruction TEXT NOT NULL,
    section_targeted VARCHAR(80) DEFAULT 'all',
    before_score REAL,
    after_score REAL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
