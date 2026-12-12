"""Intelligent Role-Aware Template Recommender with ATS Parseability Warnings."""

from typing import Any

from sqlalchemy.orm import Session

from app.models import StudentProfile, TemplateFeedback, TemplateItem

DEFAULT_TEMPLATES = [
    {
        "slug": "classic-ats",
        "name": "Classic ATS",
        "category": "Software Development",
        "experience_fit": "Freshers & Software Jobs",
        "ats_safe": True,
        "warning_text": "",
        "description": "Clean single-column chronological layout trusted by university placement cells and enterprise ATS parsers.",
    },
    {
        "slug": "technical-pro",
        "name": "Technical Pro",
        "category": "AI/ML",
        "experience_fit": "AI/ML & Engineering",
        "ats_safe": True,
        "warning_text": "",
        "description": "Highlights categorized technical stack, engineering metrics, GitHub links, and deployed projects upfront.",
    },
    {
        "slug": "analytics-focus",
        "name": "Analytics Focus",
        "category": "Data Analytics",
        "experience_fit": "Data & Analytics Roles",
        "ats_safe": True,
        "warning_text": "",
        "description": "Structured around SQL/BI tooling, data pipeline impact, quantitative KPIs, and business insights.",
    },
    {
        "slug": "fresher-first",
        "name": "Fresher First",
        "category": "Fresher",
        "experience_fit": "Students with Limited Experience",
        "ats_safe": True,
        "warning_text": "",
        "description": "Places Education, Coursework, Academic Projects, and Certifications front-and-center for students without prior internships.",
    },
    {
        "slug": "creative-studio",
        "name": "Creative Studio",
        "category": "Portfolio",
        "experience_fit": "Portfolio & Direct Recruiter Email",
        "ats_safe": False,
        "warning_text": "Heads up: This two-column visual sidebar template looks striking for human readers, but legacy ATS scanners may misread multi-column text order. Use Classic ATS or Technical Pro for online job portals.",
        "description": "Modern two-column visual design with accent sidebar—best sent directly to recruiters or founders.",
    },
]


def seed_default_templates(db: Session) -> None:
    """Idempotently seed template definitions on startup."""
    existing = {t.slug for t in db.query(TemplateItem).all()}
    for tpl in DEFAULT_TEMPLATES:
        if tpl["slug"] not in existing:
            db.add(TemplateItem(**tpl))
    db.commit()


def recommend_templates(db: Session, profile: StudentProfile) -> list[dict[str, Any]]:
    """Score and rank templates based on career category, experience level, and community data."""
    templates = db.query(TemplateItem).all()
    feedback_rows = db.query(TemplateFeedback).all()

    feedback_stats: dict[int, dict[str, int]] = {}
    for fb in feedback_rows:
        st = feedback_stats.setdefault(fb.template_id, {"total": 0, "shortlisted": 0, "verified": 0})
        st["total"] += 1
        if fb.outcome in ("shortlisted", "interview"):
            st["shortlisted"] += 1
        if fb.verified:
            st["verified"] += 1

    has_experience = len(profile.experience) > 0
    cat = (profile.career_category or "").lower()
    exp_level = (profile.experience_level or "").lower()

    ranked: list[dict[str, Any]] = []
    for tpl in templates:
        score = 60
        reason = "ATS-safe clean structure."
        if tpl.slug == "technical-pro" and ("ai" in cat or "ml" in cat or "cloud" in cat or "cyber" in cat):
            score += 35
            reason = f"Best fit for {profile.career_category}: elevates projects, tech stack, and GitHub links."
        elif tpl.slug == "analytics-focus" and "data" in cat:
            score += 35
            reason = "Best fit for Data & Analytics: emphasizes tools, SQL, and measurable KPIs."
        elif tpl.slug == "fresher-first" and (not has_experience or "fresher" in exp_level or "student" in exp_level):
            score += 32 if "software" in cat or not has_experience else 20
            reason = "Recommended for students & freshers without full-time experience."
        elif tpl.slug == "classic-ats":
            score += 28
            reason = "Universal single-column standard with highest automated ATS parsing accuracy."
        elif tpl.slug == "creative-studio":
            score -= 15
            reason = "Visual two-column layout—recommended only for direct email/portfolio sharing."

        stats = feedback_stats.get(tpl.id, {"total": 0, "shortlisted": 0, "verified": 0})
        ranked.append(
            {
                "id": tpl.id,
                "slug": tpl.slug,
                "name": tpl.name,
                "category": tpl.category,
                "experience_fit": tpl.experience_fit,
                "ats_safe": tpl.ats_safe,
                "warning_text": tpl.warning_text,
                "description": tpl.description,
                "match_score": min(99, max(40, score)),
                "recommended": False,
                "recommendation_reason": reason,
                "community_stats": {
                    "sample_size": stats["total"],
                    "shortlisted_count": stats["shortlisted"],
                    "verified_count": stats["verified"],
                    "note": (
                        "Voluntary anonymized user feedback; template layout never guarantees shortlisting."
                    ),
                },
            }
        )

    ranked.sort(key=lambda x: x["match_score"], reverse=True)
    if ranked:
        ranked[0]["recommended"] = True
    return ranked
