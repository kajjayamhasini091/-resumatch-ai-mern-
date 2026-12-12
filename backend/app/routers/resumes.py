"""Resume Engine endpoints: Upload/Parse, Generate from Scratch/JD, Version History, AI Improve, DOCX Export."""

from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from sqlalchemy.orm import Session

from app.data.skills_catalog import skill_category
from app.database import get_db
from app.models import (
    ATSScan,
    CertificationEntry,
    EducationEntry,
    ExperienceEntry,
    ImprovementHistory,
    JobDescription,
    ProjectEntry,
    Resume,
    ResumeVersion,
    SkillEntry,
    User,
)
from app.routers.profile import get_or_create_profile
from app.schemas import ResumeGenerateRequest, ResumeImproveRequest, ResumeUpdateRequest
from app.security import get_current_user
from app.services.ai_service import build_resume_from_profile, improve_resume_content
from app.services.ats_engine import run_ats_scan
from app.services.export_service import generate_docx_bytes
from app.services.parser_service import extract_text_from_bytes, parse_resume_text
from app.services.weakness_engine import compute_profile_completion

router = APIRouter(prefix="/api/resumes", tags=["resumes"])


def serialize_resume(resume: Resume) -> dict[str, Any]:
    latest_scan = (
        sorted(resume.scans, key=lambda s: (s.created_at, s.id), reverse=True)[0]
        if resume.scans
        else None
    )
    return {
        "id": resume.id,
        "title": resume.title,
        "template_id": resume.template_id,
        "target_role": resume.target_role,
        "content": resume.content,
        "current_version": resume.current_version,
        "latest_ats_score": latest_scan.overall_score if latest_scan else None,
        "created_at": resume.created_at,
        "updated_at": resume.updated_at,
    }


@router.get("")
def list_resumes(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    rows = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.updated_at.desc())
        .all()
    )
    return [serialize_resume(r) for r in rows]


@router.post("/upload")
async def upload_and_parse_resume(
    file: UploadFile = File(...),
    sync_to_profile: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Journey B: Upload an existing PDF/DOCX/TXT resume, extract sections, save resume, and optionally sync profile."""
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    raw_text, warnings = extract_text_from_bytes(file.filename or "resume.txt", raw_bytes)
    if not raw_text.strip():
        raise HTTPException(
            status_code=422,
            detail="Could not extract readable text from this file. Please upload a text-based PDF, DOCX, or TXT.",
        )

    parsed_content = parse_resume_text(raw_text, warnings)
    profile = get_or_create_profile(db, current_user)
    parsed_content["target_role"] = profile.target_role or "Target Role"

    resume = Resume(
        user_id=current_user.id,
        title=f"Imported — {file.filename or 'Uploaded Resume'}",
        template_id="classic-ats",
        target_role=profile.target_role,
        content=parsed_content,
        current_version=1,
    )
    db.add(resume)
    db.flush()

    baseline_scan = run_ats_scan(parsed_content, resume.template_id)
    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=1,
            snapshot=parsed_content,
            change_note="Initial upload & extraction",
            ats_score_snapshot=baseline_scan["overall_score"],
        )
    )

    if sync_to_profile:
        hdr = parsed_content.get("header", {})
        if hdr.get("full_name") and hdr["full_name"] != "Candidate Name":
            profile.full_name = hdr["full_name"]
        if hdr.get("phone") and not profile.phone:
            profile.phone = hdr["phone"]
        if hdr.get("linkedin_url") and not profile.linkedin_url:
            profile.linkedin_url = hdr["linkedin_url"]
        if hdr.get("github_url") and not profile.github_url:
            profile.github_url = hdr["github_url"]
        if parsed_content.get("summary") and not profile.career_objective:
            profile.career_objective = parsed_content["summary"]

        existing_skills = {s.name.lower() for s in profile.skills}
        for sk in parsed_content.get("skills", []):
            if sk.lower() not in existing_skills:
                profile.skills.append(
                    SkillEntry(
                        name=sk,
                        category=skill_category(sk),
                        self_level="Intermediate",
                        evidence_summary="Imported from uploaded resume",
                        verified_level="Unverified",
                    )
                )
                existing_skills.add(sk.lower())

        existing_proj = {p.title.lower() for p in profile.projects}
        for pr in parsed_content.get("projects", []):
            if pr.get("title") and pr["title"].lower() not in existing_proj:
                profile.projects.append(
                    ProjectEntry(
                        title=pr["title"],
                        description=pr.get("description", ""),
                        tech_stack=pr.get("tech_stack", []),
                        outcomes=pr.get("outcomes", ""),
                    )
                )
                existing_proj.add(pr["title"].lower())

        if not profile.education and parsed_content.get("education"):
            for ed in parsed_content["education"]:
                profile.education.append(
                    EducationEntry(
                        degree=ed.get("degree", ""),
                        institution=ed.get("institution", ""),
                        cgpa=ed.get("cgpa", ""),
                        start_year=ed.get("start_year", ""),
                        end_year=ed.get("end_year", ""),
                    )
                )

        if not profile.experience and parsed_content.get("experience"):
            for ex in parsed_content["experience"]:
                profile.experience.append(
                    ExperienceEntry(
                        organization=ex.get("organization", ""),
                        role=ex.get("role", ""),
                        duration=ex.get("duration", ""),
                        responsibilities=ex.get("responsibilities", ""),
                        outcomes=ex.get("outcomes", ""),
                    )
                )

        if not profile.certifications and parsed_content.get("certifications"):
            for c in parsed_content["certifications"]:
                if c.get("course_name"):
                    profile.certifications.append(
                        CertificationEntry(
                            course_name=c["course_name"],
                            provider=c.get("provider", ""),
                            completion_date=c.get("completion_date", ""),
                        )
                    )
        db.flush()
        profile.completion_pct = compute_profile_completion(profile)

    db.commit()
    db.refresh(resume)
    return {
        "resume": serialize_resume(resume),
        "baseline_ats": baseline_scan,
        "parser_warnings": warnings,
    }


@router.post("/generate")
def generate_resume(
    payload: ResumeGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Journey A & C: Build a fresh or JD-targeted resume from the Master Student Profile."""
    profile = get_or_create_profile(db, current_user)
    jd = None
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if not jd:
            raise HTTPException(status_code=404, detail="Target Job Description not found.")

    content = build_resume_from_profile(
        profile,
        target_role=payload.target_role,
        jd=jd,
        include_sections=payload.include_sections,
    )
    resume = Resume(
        user_id=current_user.id,
        title=payload.title.strip() or f"{content['target_role']} Resume",
        template_id=payload.template_id,
        target_role=content["target_role"],
        content=content,
        current_version=1,
    )
    db.add(resume)
    db.flush()

    initial_scan = run_ats_scan(
        content,
        resume.template_id,
        jd_text=jd.raw_text if jd else None,
        parsed_jd=jd.parsed if jd else None,
    )
    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=1,
            snapshot=content,
            change_note="Generated from Master Profile" + (f" for {jd.title}" if jd else ""),
            ats_score_snapshot=initial_scan["overall_score"],
        )
    )
    db.commit()
    db.refresh(resume)
    return {"resume": serialize_resume(resume), "initial_ats": initial_scan}


@router.put("/{resume_id}")
def update_resume(
    resume_id: int,
    payload: ResumeUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")

    if payload.title is not None:
        resume.title = payload.title
    if payload.template_id is not None:
        resume.template_id = payload.template_id
    if payload.target_role is not None:
        resume.target_role = payload.target_role
    resume.content = payload.content
    resume.current_version += 1

    scan_preview = run_ats_scan(resume.content, resume.template_id)
    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=resume.current_version,
            snapshot=resume.content,
            change_note=payload.change_note,
            ats_score_snapshot=scan_preview["overall_score"],
        )
    )
    db.commit()
    db.refresh(resume)
    return serialize_resume(resume)


@router.post("/{resume_id}/improve")
def ai_improve_resume(
    resume_id: int,
    payload: ResumeImproveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Iterative AI Resume Improvement Loop: refine targeted section and compute before/after ATS delta."""
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")

    jd = None
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
    jd_text = jd.raw_text if jd else None
    parsed_jd = jd.parsed if jd else None
    jd_skills = (parsed_jd.get("must_have_skills", []) + parsed_jd.get("good_to_have_skills", [])) if parsed_jd else None

    before_scan = run_ats_scan(resume.content, resume.template_id, jd_text=jd_text, parsed_jd=parsed_jd)
    improved_content, summary_note = improve_resume_content(
        resume.content, payload.instruction, payload.section, jd_skills=jd_skills
    )
    after_scan = run_ats_scan(improved_content, resume.template_id, jd_text=jd_text, parsed_jd=parsed_jd)

    resume.content = improved_content
    resume.current_version += 1
    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=resume.current_version,
            snapshot=improved_content,
            change_note=summary_note[:290],
            ats_score_snapshot=after_scan["overall_score"],
        )
    )
    db.add(
        ImprovementHistory(
            resume_id=resume.id,
            user_id=current_user.id,
            instruction=payload.instruction,
            section_targeted=payload.section,
            before_score=before_scan["overall_score"],
            after_score=after_scan["overall_score"],
        )
    )
    db.commit()
    db.refresh(resume)

    return {
        "resume": serialize_resume(resume),
        "change_note": summary_note,
        "before_score": before_scan["overall_score"],
        "after_score": after_scan["overall_score"],
        "delta": round(after_scan["overall_score"] - before_scan["overall_score"], 1),
        "after_scan": after_scan,
    }


@router.get("/{resume_id}/versions")
def get_resume_versions(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return [
        {
            "id": v.id,
            "version_number": v.version_number,
            "change_note": v.change_note,
            "ats_score_snapshot": v.ats_score_snapshot,
            "snapshot": v.snapshot,
            "created_at": v.created_at,
        }
        for v in resume.versions
    ]


@router.get("/{resume_id}/export/docx")
def export_resume_docx(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    raw = generate_docx_bytes(resume.content, resume.template_id)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in resume.title) or "ResuMatch_Resume"
    return Response(
        content=raw,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.docx"'},
    )
