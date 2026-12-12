"""Smart Job Description Analyzer extracting requirements, priority tiers, and keywords."""

import re
from typing import Any

from app.data.skills_catalog import extract_skills_from_text, skill_category


def analyze_job_description(raw_text: str, title: str = "", company: str = "") -> dict[str, Any]:
    """Extract role, must-have vs good-to-have skills, categories, and top domain terms."""
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    inferred_title = title.strip()
    if not inferred_title and lines:
        first_line = lines[0]
        if len(first_line.split()) <= 10:
            inferred_title = first_line
        else:
            inferred_title = "Target Role"

    low = raw_text.lower()
    # Split into required vs bonus sections when headings exist
    good_split = re.split(
        r"(good to have|nice to have|preferred|bonus|plus)[:\s]*", low, maxsplit=1, flags=re.I
    )
    required_segment = good_split[0]
    bonus_segment = good_split[2] if len(good_split) >= 3 else ""

    req_skills = extract_skills_from_text(required_segment)
    bonus_skills = [s for s in extract_skills_from_text(bonus_segment) if s not in req_skills]

    if not req_skills and not bonus_skills:
        req_skills = extract_skills_from_text(raw_text)

    skills_structured = [
        {"skill_name": sk, "priority": "must_have", "category": skill_category(sk)}
        for sk in req_skills
    ] + [
        {"skill_name": sk, "priority": "good_to_have", "category": skill_category(sk)}
        for sk in bonus_skills
    ]

    # Infer career category
    all_skills = set(req_skills + bonus_skills)
    if all_skills & {"Machine Learning", "Deep Learning", "NLP & LLMs", "Model Deployment"}:
        career_category = "AI/ML"
    elif all_skills & {"Data Visualization", "Statistics", "Pandas"}:
        career_category = "Data Analytics"
    elif all_skills & {"React", "HTML/CSS", "JavaScript"}:
        career_category = "Web Development"
    elif all_skills & {"Cloud Fundamentals", "Docker", "Linux"} and "React" not in all_skills:
        career_category = "Cloud Computing"
    elif "Cybersecurity" in all_skills:
        career_category = "Cybersecurity"
    else:
        career_category = "Software Development"

    experience_hint = "Fresher / Intern"
    if re.search(r"\b(3\+|4\+|5\+|senior|lead)\b", low):
        experience_hint = "Experienced"
    elif re.search(r"\b(1-2|2\+|junior|associate)\b", low):
        experience_hint = "Early Career (0-2 yrs)"

    return {
        "title": inferred_title or "Target Role",
        "company": company.strip() or "Target Company",
        "career_category": career_category,
        "experience_hint": experience_hint,
        "must_have_skills": req_skills,
        "good_to_have_skills": bonus_skills,
        "skills": skills_structured,
        "summary": (
            f"Looking for {inferred_title or 'a candidate'} ({experience_hint}) with core strengths in "
            + (", ".join(req_skills[:5]) if req_skills else "software fundamentals")
            + "."
        ),
    }
