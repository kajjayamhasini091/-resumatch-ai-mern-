"""Analysis Engine endpoints: 5-Scan ATS Scanner, Re-scan Diff, Weakness Analyzer & Readiness Report."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ATSFinding, ATSScan, JDSkill, JobDescription, Resume, User
from app.routers.profile import get_or_create_profile
from app.schemas import ATSScanRequest
from app.security import get_current_user
from app.services.ats_engine import run_ats_scan
from app.services.jd_analyzer import analyze_job_description
from app.services.weakness_engine import analyze_weaknesses

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


def _serialize_scan(scan: ATSScan, prev: ATSScan | None = None) -> dict[str, Any]:
    return {
        "id": scan.id,
        "resume_id": scan.resume_id,
        "jd_id": scan.jd_id,
        "overall_score": scan.overall_score,
        "keyword_score": scan.keyword_score,
        "semantic_score": scan.semantic_score,
        "evidence_score": scan.evidence_score,
        "format_score": scan.format_score,
        "completeness_score": scan.completeness_score,
        "matched_skills": scan.matched_skills or [],
        "missing_skills": scan.missing_skills or [],
        "unverified_skills": scan.unverified_skills or [],
        "previous_scan_id": scan.previous_scan_id,
        "score_delta": round(scan.overall_score - prev.overall_score, 1) if prev else None,
        "findings": [
            {
                "id": f.id,
                "severity": f.severity,
                "category": f.category,
                "message": f.message,
                "recommendation": f.recommendation,
            }
            for f in scan.findings
        ],
        "created_at": scan.created_at,
        "disclaimer": (
            "ATS Compatibility Estimate is an internal guidance score, not an employer's proprietary ATS score."
        ),
    }


@router.post("/ats-scan")
def perform_ats_scan(
    payload: ATSScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    resume = (
        db.query(Resume)
        .filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")

    jd: JobDescription | None = None
    if payload.jd_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.jd_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if not jd:
            raise HTTPException(status_code=404, detail="Job Description not found.")
    elif payload.jd_text and payload.jd_text.strip():
        parsed = analyze_job_description(
            payload.jd_text, payload.jd_title or "", payload.jd_company or ""
        )
        jd = JobDescription(
            user_id=current_user.id,
            title=parsed["title"],
            company=parsed["company"],
            raw_text=payload.jd_text.strip(),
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
        db.flush()

    prev_scan = (
        db.query(ATSScan)
        .filter(ATSScan.user_id == current_user.id, ATSScan.resume_id == resume.id)
        .order_by(ATSScan.created_at.desc(), ATSScan.id.desc())
        .first()
    )

    result = run_ats_scan(
        resume.content,
        resume.template_id,
        jd_text=jd.raw_text if jd else None,
        parsed_jd=jd.parsed if jd else None,
    )

    scan = ATSScan(
        user_id=current_user.id,
        resume_id=resume.id,
        jd_id=jd.id if jd else None,
        overall_score=result["overall_score"],
        keyword_score=result["keyword_score"],
        semantic_score=result["semantic_score"],
        evidence_score=result["evidence_score"],
        format_score=result["format_score"],
        completeness_score=result["completeness_score"],
        matched_skills=result["matched_skills"],
        missing_skills=result["missing_skills"],
        unverified_skills=result["unverified_skills"],
        previous_scan_id=prev_scan.id if prev_scan else None,
    )
    db.add(scan)
    db.flush()

    for finding in result["findings"]:
        db.add(
            ATSFinding(
                scan_id=scan.id,
                severity=finding["severity"],
                category=finding["category"],
                message=finding["message"],
                recommendation=finding["recommendation"],
            )
        )
    db.commit()
    db.refresh(scan)
    return _serialize_scan(scan, prev_scan)


@router.get("/ats-scans")
def list_ats_scans(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict[str, Any]]:
    scans = (
        db.query(ATSScan)
        .filter(ATSScan.user_id == current_user.id)
        .order_by(ATSScan.created_at.desc(), ATSScan.id.desc())
        .all()
    )
    by_id = {s.id: s for s in scans}
    return [
        _serialize_scan(s, by_id.get(s.previous_scan_id) if s.previous_scan_id else None)
        for s in scans
    ]


@router.get("/weakness")
def get_weakness_and_readiness_report(
    jd_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return 4-type Personal Weakness Analyzer + Career Readiness Report (works with 0 resumes)."""
    profile = get_or_create_profile(db, current_user)
    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.updated_at.desc())
        .first()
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

    return analyze_weaknesses(profile, latest_resume=latest_resume, jd_skills=jd_skills)
