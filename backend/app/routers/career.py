"""Career Engine endpoints: JD Analyzer, Job Matcher, Learning Roadmap, Templates, Applications & AI Assistant."""

from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.data.skills_catalog import SAMPLE_JOB_DESCRIPTIONS, normalize_skill, skill_category
from app.database import get_db
from app.models import (
    Application,
    JDSkill,
    JobDescription,
    ProjectEntry,
    RoadmapProgress,
    SkillEntry,
    TemplateFeedback,
    TemplateItem,
    User,
)
from app.routers.profile import get_or_create_profile
from app.schemas import (
    ApplicationCreateRequest,
    ApplicationUpdateRequest,
    AssistantChatRequest,
    CoverLetterRequest,
    InterviewPrepRequest,
    JDAnalyzeRequest,
    RoadmapCompleteRequest,
    TemplateFeedbackRequest,
)
from app.security import get_current_user
from app.services.ai_service import (
    career_assistant_reply,
    generate_cover_letter,
    generate_interview_prep,
)
from app.services.jd_analyzer import analyze_job_description
from app.services.roadmap_engine import build_learning_roadmap
from app.services.template_engine import recommend_templates
from app.services.weakness_engine import compute_profile_completion

router = APIRouter(tags=["career"])


@router.post("/api/jds/analyze")
def create_and_analyze_jd(
    payload: JDAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    parsed = analyze_job_description(payload.raw_text, payload.title, payload.company)
    jd = JobDescription(
        user_id=current_user.id,
        title=parsed["title"],
        company=parsed["company"],
        raw_text=payload.raw_text.strip(),
        parsed=parsed,
    )
    db.add(jd)
    db.flush()
    for sk in parsed["skills"]:
        db.add(
            JDSkill(
                jd_id=jd.id,
                skill_name=sk["skill_name"],
                priority=sk["priority"],
                category=sk["category"],
            )
        )
    db.commit()
    db.refresh(jd)
    return {
        "id": jd.id,
        "title": jd.title,
        "company": jd.company,
        "raw_text": jd.raw_text,
        "parsed": jd.parsed,
        "created_at": jd.created_at,
    }


@router.get("/api/jds")
def list_jds(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    rows = (
        db.query(JobDescription)
        .filter(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
        .all()
    )
    return [
        {
            "id": j.id,
            "title": j.title,
            "company": j.company,
            "raw_text": j.raw_text,
            "parsed": j.parsed,
            "created_at": j.created_at,
        }
        for j in rows
    ]


@router.get("/api/jds/samples")
def list_sample_job_matches(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    """Compare curated job templates against the student's Master Profile for instant Job Matching."""
    profile = get_or_create_profile(db, current_user)
    student_skills = {normalize_skill(s.name).lower() for s in profile.skills}
    results: list[dict[str, Any]] = []
    for sample in SAMPLE_JOB_DESCRIPTIONS:
        parsed = analyze_job_description(sample["raw_text"], sample["title"], sample["company"])
        req = parsed["must_have_skills"] + parsed["good_to_have_skills"]
        matched = [sk for sk in req if sk.lower() in student_skills]
        missing = [sk for sk in req if sk.lower() not in student_skills]
        match_pct = round((len(matched) / max(1, len(req))) * 100)
        results.append(
            {
                **sample,
                "parsed": parsed,
                "match_pct": match_pct,
                "matched_skills": matched,
                "missing_skills": missing,
            }
        )
    results.sort(key=lambda x: x["match_pct"], reverse=True)
    return results


@router.get("/api/career/roadmap")
def get_roadmap(
    jd_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    profile = get_or_create_profile(db, current_user)
    prog_rows = (
        db.query(RoadmapProgress).filter(RoadmapProgress.user_id == current_user.id).all()
    )
    jd_skills: list[str] | None = None
    if jd_id is not None:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if jd:
            jd_skills = (jd.parsed or {}).get("must_have_skills", []) + (jd.parsed or {}).get(
                "good_to_have_skills", []
            )
    return build_learning_roadmap(profile, prog_rows, jd_skills=jd_skills)


def _mark_roadmap_complete(
    skill_key: str,
    payload: RoadmapCompleteRequest,
    current_user: User,
    db: Session,
) -> dict[str, Any]:
    row = (
        db.query(RoadmapProgress)
        .filter(RoadmapProgress.user_id == current_user.id, RoadmapProgress.skill_key == skill_key)
        .first()
    )
    if not row:
        row = RoadmapProgress(user_id=current_user.id, skill_key=skill_key, status="completed")
        db.add(row)
    else:
        row.status = "completed"

    profile = get_or_create_profile(db, current_user)
    if payload.add_evidence_to_profile and not skill_key.startswith("Interview"):
        row.evidence_added = True
        canon = normalize_skill(skill_key)
        existing_skill = next((s for s in profile.skills if s.name.lower() == canon.lower()), None)
        note = payload.evidence_note.strip() or f"Completed verified {canon} mini-project via Learning Roadmap"
        if existing_skill:
            existing_skill.evidence_summary = note
            existing_skill.verified_level = "Evidenced"
            if existing_skill.self_level == "Beginner":
                existing_skill.self_level = "Intermediate"
        else:
            profile.skills.append(
                SkillEntry(
                    name=canon,
                    category=skill_category(canon),
                    self_level="Intermediate",
                    evidence_summary=note,
                    verified_level="Evidenced",
                )
            )
        profile.projects.append(
            ProjectEntry(
                title=f"{canon} Practical Mini-Project",
                description=note,
                tech_stack=[canon],
                outcomes=f"Built and documented hands-on {canon} implementation for portfolio evidence.",
            )
        )
        db.flush()
        profile.completion_pct = compute_profile_completion(profile)

    db.commit()
    return {
        "skill_key": skill_key,
        "status": "completed",
        "evidence_added": row.evidence_added,
        "profile_completion_pct": profile.completion_pct,
    }


@router.post("/api/career/roadmap/complete")
def complete_roadmap_item_body(
    payload: RoadmapCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if not payload.skill_key.strip():
        raise HTTPException(status_code=400, detail="skill_key is required.")
    return _mark_roadmap_complete(payload.skill_key.strip(), payload, current_user, db)


@router.post("/api/career/roadmap/{skill_key}/complete")
def complete_roadmap_item(
    skill_key: str,
    payload: RoadmapCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Mark roadmap item complete and optionally add verified project/skill evidence to Master Profile."""
    return _mark_roadmap_complete(skill_key, payload, current_user, db)


@router.get("/api/career/templates")
def get_recommended_templates(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    profile = get_or_create_profile(db, current_user)
    return recommend_templates(db, profile)


@router.post("/api/career/templates/{slug}/feedback")
def submit_template_feedback(
    slug: str,
    payload: TemplateFeedbackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    tpl = db.query(TemplateItem).filter(TemplateItem.slug == slug).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Template not found.")
    db.add(
        TemplateFeedback(
            template_id=tpl.id,
            user_id=current_user.id,
            target_role=payload.target_role,
            outcome=payload.outcome,
            verified=False,
        )
    )
    db.commit()
    return {"status": "recorded", "template": slug, "outcome": payload.outcome}


@router.get("/api/career/applications")
def list_applications(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    rows = (
        db.query(Application)
        .filter(Application.user_id == current_user.id)
        .order_by(Application.created_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "resume_id": a.resume_id,
            "jd_id": a.jd_id,
            "company": a.company,
            "role_title": a.role_title,
            "status": a.status,
            "applied_date": a.applied_date,
            "notes": a.notes,
        }
        for a in rows
    ]


@router.post("/api/career/applications")
def create_application(
    payload: ApplicationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    app_row = Application(
        user_id=current_user.id,
        resume_id=payload.resume_id,
        jd_id=payload.jd_id,
        company=payload.company.strip(),
        role_title=payload.role_title.strip(),
        status=payload.status,
        applied_date=payload.applied_date or date.today().isoformat(),
        notes=payload.notes.strip(),
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    return {
        "id": app_row.id,
        "resume_id": app_row.resume_id,
        "jd_id": app_row.jd_id,
        "company": app_row.company,
        "role_title": app_row.role_title,
        "status": app_row.status,
        "applied_date": app_row.applied_date,
        "notes": app_row.notes,
    }


@router.patch("/api/career/applications/{app_id}")
def update_application(
    app_id: int,
    payload: ApplicationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    row = (
        db.query(Application)
        .filter(Application.id == app_id, Application.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Application not found.")
    if payload.status is not None:
        row.status = payload.status
    if payload.notes is not None:
        row.notes = payload.notes
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "company": row.company,
        "role_title": row.role_title,
        "status": row.status,
        "applied_date": row.applied_date,
        "notes": row.notes,
    }


@router.delete("/api/career/applications/{app_id}")
def delete_application(
    app_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    row = (
        db.query(Application)
        .filter(Application.id == app_id, Application.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Application not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}


@router.post("/api/career/assistant")
def ask_career_assistant(
    payload: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    profile = get_or_create_profile(db, current_user)
    jd_text = ""
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        jd_text = jd.raw_text if jd else ""
    return career_assistant_reply(profile, payload.message, jd_text=jd_text)


@router.post("/api/career/cover-letter")
def build_cover_letter(
    payload: CoverLetterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    profile = get_or_create_profile(db, current_user)
    jd_text = payload.jd_text
    company = payload.company
    role_title = payload.role_title
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if jd:
            jd_text = jd.raw_text
            company = company or jd.company
            role_title = role_title or jd.title
    return generate_cover_letter(profile, company, role_title, jd_text=jd_text)


@router.post("/api/career/interview-prep")
def build_interview_prep(
    payload: InterviewPrepRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    profile = get_or_create_profile(db, current_user)
    jd_text = payload.jd_text
    role = payload.target_role
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if jd:
            jd_text = jd.raw_text
            role = role or jd.title
    return generate_interview_prep(profile, target_role=role, jd_text=jd_text)
