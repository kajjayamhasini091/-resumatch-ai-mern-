"""Master Student Profile Builder endpoints (auto-save, follow-ups, GitHub import)."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.data.skills_catalog import normalize_skill, skill_category
from app.database import get_db
from app.models import (
    CertificationEntry,
    EducationEntry,
    ExperienceEntry,
    ProjectEntry,
    SkillEntry,
    StudentProfile,
    User,
)
from app.schemas import FollowupRequest, GitHubImportRequest, ProfilePayload, ProfileResponse
from app.security import get_current_user
from app.services.ai_service import generate_followup_questions
from app.services.github_service import fetch_github_projects
from app.services.weakness_engine import compute_profile_completion

router = APIRouter(prefix="/api/profile", tags=["profile"])


def get_or_create_profile(db: Session, user: User) -> StudentProfile:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not profile:
        profile = StudentProfile(
            user_id=user.id,
            full_name=user.full_name,
            email=user.email,
        )
        db.add(profile)
        db.flush()
        profile.completion_pct = compute_profile_completion(profile)
        db.commit()
        db.refresh(profile)
    return profile


def serialize_profile(profile: StudentProfile) -> dict[str, Any]:
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "full_name": profile.full_name,
        "email": profile.email,
        "phone": profile.phone,
        "location": profile.location,
        "target_role": profile.target_role,
        "career_category": profile.career_category,
        "experience_level": profile.experience_level,
        "career_objective": profile.career_objective,
        "linkedin_url": profile.linkedin_url,
        "github_url": profile.github_url,
        "portfolio_url": profile.portfolio_url,
        "soft_skills": profile.soft_skills or [],
        "activities": profile.activities or [],
        "achievements": profile.achievements or [],
        "completion_pct": profile.completion_pct,
        "updated_at": profile.updated_at,
        "education": [
            {
                "id": e.id,
                "degree": e.degree,
                "institution": e.institution,
                "branch": e.branch,
                "cgpa": e.cgpa,
                "start_year": e.start_year,
                "end_year": e.end_year,
            }
            for e in profile.education
        ],
        "skills": [
            {
                "id": s.id,
                "name": s.name,
                "category": s.category,
                "self_level": s.self_level,
                "evidence_summary": s.evidence_summary,
                "verified_level": s.verified_level,
            }
            for s in profile.skills
        ],
        "projects": [
            {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "tech_stack": p.tech_stack or [],
                "outcomes": p.outcomes,
                "repo_url": p.repo_url,
                "demo_url": p.demo_url,
            }
            for p in profile.projects
        ],
        "experience": [
            {
                "id": ex.id,
                "organization": ex.organization,
                "role": ex.role,
                "duration": ex.duration,
                "responsibilities": ex.responsibilities,
                "outcomes": ex.outcomes,
            }
            for ex in profile.experience
        ],
        "certifications": [
            {
                "id": c.id,
                "course_name": c.course_name,
                "provider": c.provider,
                "completion_date": c.completion_date,
                "credential_url": c.credential_url,
            }
            for c in profile.certifications
        ],
    }


@router.get("", response_model=ProfileResponse)
def get_profile(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    profile = get_or_create_profile(db, current_user)
    return serialize_profile(profile)


@router.put("", response_model=ProfileResponse)
def save_profile(
    payload: ProfilePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Auto-save / update the Master Student Profile across all 11 optional & required sections."""
    profile = get_or_create_profile(db, current_user)

    profile.full_name = payload.full_name.strip() or current_user.full_name
    profile.email = payload.email.strip() or current_user.email
    profile.phone = payload.phone.strip()
    profile.location = payload.location.strip()
    profile.target_role = payload.target_role.strip()
    profile.career_category = payload.career_category.strip()
    profile.experience_level = payload.experience_level.strip()
    profile.career_objective = payload.career_objective.strip()
    profile.linkedin_url = payload.linkedin_url.strip()
    profile.github_url = payload.github_url.strip()
    profile.portfolio_url = payload.portfolio_url.strip()
    profile.soft_skills = [s.strip() for s in payload.soft_skills if s.strip()]
    profile.activities = [a.strip() for a in payload.activities if a.strip()]
    profile.achievements = [a.strip() for a in payload.achievements if a.strip()]

    # Replace nested collections cleanly so deletions and reorders stay exact
    profile.education.clear()
    for ed in payload.education:
        if ed.degree.strip() or ed.institution.strip():
            profile.education.append(
                EducationEntry(
                    degree=ed.degree.strip(),
                    institution=ed.institution.strip(),
                    branch=ed.branch.strip(),
                    cgpa=ed.cgpa.strip(),
                    start_year=ed.start_year.strip(),
                    end_year=ed.end_year.strip(),
                )
            )

    profile.skills.clear()
    seen_skills: set[str] = set()
    for sk in payload.skills:
        canon = normalize_skill(sk.name)
        if not canon or canon.lower() in seen_skills:
            continue
        seen_skills.add(canon.lower())
        profile.skills.append(
            SkillEntry(
                name=canon,
                category=sk.category.strip() or skill_category(canon),
                self_level=sk.self_level.strip() or "Intermediate",
                evidence_summary=sk.evidence_summary.strip(),
                verified_level="Evidenced" if sk.evidence_summary.strip() else "Unverified",
            )
        )

    profile.projects.clear()
    for pr in payload.projects:
        if pr.title.strip():
            profile.projects.append(
                ProjectEntry(
                    title=pr.title.strip(),
                    description=pr.description.strip(),
                    tech_stack=[normalize_skill(t) for t in pr.tech_stack if t.strip()],
                    outcomes=pr.outcomes.strip(),
                    repo_url=pr.repo_url.strip(),
                    demo_url=pr.demo_url.strip(),
                )
            )

    profile.experience.clear()
    for ex in payload.experience:
        if ex.organization.strip() or ex.role.strip():
            profile.experience.append(
                ExperienceEntry(
                    organization=ex.organization.strip(),
                    role=ex.role.strip(),
                    duration=ex.duration.strip(),
                    responsibilities=ex.responsibilities.strip(),
                    outcomes=ex.outcomes.strip(),
                )
            )

    profile.certifications.clear()
    for cert in payload.certifications:
        if cert.course_name.strip():
            profile.certifications.append(
                CertificationEntry(
                    course_name=cert.course_name.strip(),
                    provider=cert.provider.strip(),
                    completion_date=cert.completion_date.strip(),
                    credential_url=cert.credential_url.strip(),
                )
            )

    db.flush()
    profile.completion_pct = compute_profile_completion(profile)
    db.commit()
    db.refresh(profile)
    return serialize_profile(profile)


@router.post("/followups")
def get_project_followups(
    payload: FollowupRequest, current_user: User = Depends(get_current_user)
) -> dict[str, list[str]]:
    """Ask targeted follow-up questions to upgrade weak student project descriptions."""
    questions = generate_followup_questions(
        payload.project_title, payload.description, payload.tech_stack
    )
    return {"questions": questions}


@router.post("/import-github")
def import_from_github(
    payload: GitHubImportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Authorized import of public GitHub repositories into the Master Student Profile."""
    if not payload.authorized:
        raise HTTPException(
            status_code=400, detail="Explicit student authorization is required before importing GitHub repositories."
        )
    try:
        imported = fetch_github_projects(payload.username, payload.max_repos)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"GitHub API request failed: {exc}") from exc

    profile = get_or_create_profile(db, current_user)
    if not profile.github_url:
        clean_user = payload.username.strip().lstrip("@").split("/")[-1]
        profile.github_url = f"https://github.com/{clean_user}"

    existing_titles = {p.title.lower() for p in profile.projects}
    existing_skills = {s.name.lower() for s in profile.skills}
    added_count = 0

    for item in imported:
        if item["title"].lower() not in existing_titles:
            profile.projects.append(
                ProjectEntry(
                    title=item["title"],
                    description=item["description"],
                    tech_stack=item["tech_stack"],
                    outcomes=item["outcomes"],
                    repo_url=item["repo_url"],
                    demo_url=item["demo_url"],
                )
            )
            existing_titles.add(item["title"].lower())
            added_count += 1
        for sk in item["tech_stack"]:
            if sk.lower() not in existing_skills:
                profile.skills.append(
                    SkillEntry(
                        name=sk,
                        category=skill_category(sk),
                        self_level="Intermediate",
                        evidence_summary=f"GitHub repo: {item['title']}",
                        verified_level="Evidenced",
                    )
                )
                existing_skills.add(sk.lower())

    db.flush()
    profile.completion_pct = compute_profile_completion(profile)
    db.commit()
    db.refresh(profile)
    return {
        "imported_count": added_count,
        "repos": imported,
        "profile": serialize_profile(profile),
    }
