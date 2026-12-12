"""Pydantic v2 request and response contracts for ResuMatch AI."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=200)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict[str, Any]


class EducationSchema(BaseModel):
    id: int | None = None
    degree: str
    institution: str
    branch: str = ""
    cgpa: str = ""
    start_year: str = ""
    end_year: str = ""


class SkillSchema(BaseModel):
    id: int | None = None
    name: str
    category: str = "Technical"
    self_level: str = "Intermediate"
    evidence_summary: str = ""
    verified_level: str = "Unverified"


class ProjectSchema(BaseModel):
    id: int | None = None
    title: str
    description: str = ""
    tech_stack: list[str] = Field(default_factory=list)
    outcomes: str = ""
    repo_url: str = ""
    demo_url: str = ""


class ExperienceSchema(BaseModel):
    id: int | None = None
    organization: str
    role: str
    duration: str = ""
    responsibilities: str = ""
    outcomes: str = ""


class CertificationSchema(BaseModel):
    id: int | None = None
    course_name: str
    provider: str = ""
    completion_date: str = ""
    credential_url: str = ""


class ProfilePayload(BaseModel):
    full_name: str = ""
    email: str = ""
    phone: str = ""
    location: str = ""
    target_role: str = "AI/ML Engineer"
    career_category: str = "AI/ML"
    experience_level: str = "Fresher / Student"
    career_objective: str = ""
    linkedin_url: str = ""
    github_url: str = ""
    portfolio_url: str = ""
    soft_skills: list[str] = Field(default_factory=list)
    activities: list[str] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    education: list[EducationSchema] = Field(default_factory=list)
    skills: list[SkillSchema] = Field(default_factory=list)
    projects: list[ProjectSchema] = Field(default_factory=list)
    experience: list[ExperienceSchema] = Field(default_factory=list)
    certifications: list[CertificationSchema] = Field(default_factory=list)


class ProfileResponse(ProfilePayload):
    id: int
    user_id: int
    completion_pct: int
    updated_at: datetime


class FollowupRequest(BaseModel):
    project_title: str
    description: str
    tech_stack: list[str] = Field(default_factory=list)


class GitHubImportRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    max_repos: int = Field(default=4, ge=1, le=10)
    authorized: bool = True


class ResumeGenerateRequest(BaseModel):
    title: str = "Targeted Resume"
    template_id: str = "classic-ats"
    target_role: str = ""
    jd_id: int | None = None
    include_sections: list[str] = Field(
        default_factory=lambda: [
            "summary",
            "skills",
            "projects",
            "experience",
            "education",
            "certifications",
            "achievements",
        ]
    )


class ResumeUpdateRequest(BaseModel):
    title: str | None = None
    template_id: str | None = None
    target_role: str | None = None
    content: dict[str, Any]
    change_note: str = "Manual edit"


class ResumeImproveRequest(BaseModel):
    instruction: str = Field(..., min_length=3)
    section: str = "all"
    jd_id: int | None = None


class JDAnalyzeRequest(BaseModel):
    title: str = ""
    company: str = ""
    raw_text: str = Field(..., min_length=20)


class ATSScanRequest(BaseModel):
    resume_id: int
    jd_id: int | None = None
    jd_text: str | None = None
    jd_title: str | None = None
    jd_company: str | None = None


class ApplicationCreateRequest(BaseModel):
    resume_id: int | None = None
    jd_id: int | None = None
    company: str = Field(..., min_length=1)
    role_title: str = Field(..., min_length=1)
    status: str = "Applied"
    applied_date: str = ""
    notes: str = ""


class ApplicationUpdateRequest(BaseModel):
    status: str | None = None
    notes: str | None = None


class TemplateFeedbackRequest(BaseModel):
    target_role: str = ""
    outcome: str = Field(..., pattern="^(shortlisted|interview|applied)$")


class RoadmapCompleteRequest(BaseModel):
    skill_key: str = ""
    add_evidence_to_profile: bool = True
    evidence_note: str = ""


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    jd_id: int | None = None
    resume_id: int | None = None


class CoverLetterRequest(BaseModel):
    jd_id: int | None = None
    company: str = ""
    role_title: str = ""
    jd_text: str = ""
    tone: str = "professional"


class InterviewPrepRequest(BaseModel):
    jd_id: int | None = None
    target_role: str = ""
    jd_text: str = ""
