"""4-Dimension Personal Skill & Resume Weakness Analyzer + Career Readiness Report."""

import re
from typing import Any

from app.data.skills_catalog import CAREER_BENCHMARKS, extract_skills_from_text, normalize_skill
from app.models import Resume, StudentProfile
from app.services.parser_service import flatten_resume_to_text


def compute_profile_completion(profile: StudentProfile) -> int:
    """Calculate profile completion percentage across 11 student sections."""
    checks = [
        bool(profile.full_name and profile.email),
        bool(profile.phone or profile.location),
        bool(profile.target_role and profile.career_objective),
        bool(profile.education),
        bool(profile.skills),
        bool(profile.soft_skills),
        bool(profile.projects),
        bool(profile.experience),
        bool(profile.certifications),
        bool(profile.achievements or profile.activities),
        bool(profile.github_url or profile.linkedin_url or profile.portfolio_url),
    ]
    return round((sum(1 for c in checks if c) / len(checks)) * 100)


def _skill_evidence_details(profile: StudentProfile) -> tuple[dict[str, int], dict[str, list[str]]]:
    """Count concrete proof for every skill across projects, experience, and certifications."""
    evidence_counts: dict[str, int] = {}
    evidence_sources: dict[str, list[str]] = {}

    for proj in profile.projects:
        blob = f"{proj.title or ''} {proj.description or ''} {proj.outcomes or ''} " + " ".join(proj.tech_stack or [])
        for sk in set(extract_skills_from_text(blob) + [normalize_skill(t) for t in (proj.tech_stack or [])]):
            if not sk:
                continue
            evidence_counts[sk] = evidence_counts.get(sk, 0) + 2
            evidence_sources.setdefault(sk, []).append(f"Project: {proj.title}")

    for exp in profile.experience:
        blob = f"{exp.role or ''} {exp.organization or ''} {exp.responsibilities or ''} {exp.outcomes or ''}"
        for sk in extract_skills_from_text(blob):
            evidence_counts[sk] = evidence_counts.get(sk, 0) + 2
            evidence_sources.setdefault(sk, []).append(f"Experience: {exp.role} @ {exp.organization}")

    for cert in profile.certifications:
        blob = f"{cert.course_name or ''} {cert.provider or ''}"
        for sk in extract_skills_from_text(blob):
            evidence_counts[sk] = evidence_counts.get(sk, 0) + 1
            evidence_sources.setdefault(sk, []).append(f"Cert: {cert.course_name}")

    return evidence_counts, evidence_sources


def _recommend_skill_action(skill: str, status: str) -> str:
    custom = {
        "Python": "Build an automated API or data processing tool with clean tests."
        if status in ("Beginner", "Missing evidence", "Needs improvement")
        else "Build an advanced async or packaged Python project.",
        "SQL": "Practice JOINs, subqueries, and build a placement/analytics database project.",
        "Machine Learning": "Add live model deployment and cross-validated F1/ROC metrics.",
        "Deep Learning": "Build and evaluate a CNN or LSTM project with validation loss plots.",
        "Model Deployment": "Deploy an ML model using Streamlit or FastAPI with a live demo link.",
        "Git & GitHub": "Improve project README files with architecture, setup steps, and screenshots.",
        "Cloud Fundamentals": "Complete AWS Skill Builder / Azure Fundamentals and document a cloud diagram.",
    }
    if skill in custom:
        return custom[skill]
    if status == "Strong":
        return f"Highlight measurable {skill} outcomes in your top resume bullets."
    if status == "Good":
        return f"Add quantifiable performance or scale metrics to your {skill} projects."
    if status == "Needs improvement":
        return f"Apply {skill} inside at least one full project instead of listing it alone."
    return f"Learn {skill} fundamentals via a verified free course and build one mini-project."


def analyze_weaknesses(
    profile: StudentProfile,
    latest_resume: Resume | None = None,
    jd_skills: list[str] | None = None,
) -> dict[str, Any]:
    """Produce the 4-type Personal Skill & Resume Weakness Report + Career Readiness Summary."""
    benchmark = CAREER_BENCHMARKS.get(
        profile.career_category, CAREER_BENCHMARKS["Software Development"]
    )
    target_skills = list(dict.fromkeys((jd_skills or []) + benchmark))

    evidence_counts, evidence_sources = _skill_evidence_details(profile)
    listed_skills = {normalize_skill(s.name): s for s in profile.skills}

    # --- A. Technical Skills Analysis (Evidence-Based) ---
    tech_analysis: list[dict[str, Any]] = []
    strengths: list[str] = []
    weaknesses: list[str] = []
    gap_skills: list[str] = []

    for sk in target_skills[:10]:
        ev_score = evidence_counts.get(sk, 0)
        listed = listed_skills.get(sk)
        has_self_evidence = bool(listed and (listed.evidence_summary or "").strip())
        if has_self_evidence:
            ev_score += 1

        if ev_score >= 3:
            status = "Strong"
            strengths.append(f"{sk} (evidenced in {', '.join(evidence_sources.get(sk, ['Profile'])[:2])})")
        elif ev_score == 2:
            status = "Good"
            strengths.append(f"{sk} (practical evidence present)")
        elif ev_score == 1:
            status = "Needs improvement"
            weaknesses.append(f"Limited practical project evidence for {sk}")
            gap_skills.append(sk)
        elif listed is not None:
            status = "Beginner"
            weaknesses.append(f"{sk} is listed without project or internship proof")
            gap_skills.append(sk)
        else:
            status = "Missing evidence"
            weaknesses.append(f"Missing {sk} evidence for {profile.career_category}")
            gap_skills.append(sk)

        tech_analysis.append(
            {
                "skill": sk,
                "status": status,
                "evidence_count": ev_score,
                "evidence_sources": evidence_sources.get(sk, []),
                "recommendation": _recommend_skill_action(sk, status),
            }
        )

    # --- B. 10-Point Resume Quality Analysis ---
    content = latest_resume.content if latest_resume else {}
    summary_text = content.get("summary") or profile.career_objective or ""
    projects_list = content.get("projects") if content else [
        {
            "title": p.title or "",
            "description": p.description or "",
            "outcomes": p.outcomes or "",
            "tech_stack": p.tech_stack or [],
        }
        for p in profile.projects
    ]
    certs_list = content.get("certifications") if content else [
        {"course_name": c.course_name or "", "provider": c.provider or ""} for c in profile.certifications
    ]
    edu_list = content.get("education") if content else [
        {"degree": e.degree or "", "institution": e.institution or "", "cgpa": e.cgpa or ""} for e in profile.education
    ]
    resume_text = flatten_resume_to_text(content) if content else " ".join(
        [summary_text]
        + [f"{p['title']} {p['description']} {p['outcomes']}" for p in projects_list]
    )

    short_projects = [
        p["title"]
        for p in projects_list
        if len(((p.get("description") or "") + " " + (p.get("outcomes") or "")).split()) < 14
    ]
    has_metrics = bool(
        re.search(r"(\d+%|\$\d+|\d+x|\d+\+?\s*(users|ms|sec|records|rows|accuracy|samples))", resume_text, re.I)
    )
    has_repeated_words = bool(re.search(r"\b(\w+)\s+\1\b", resume_text, re.I))
    word_count = len(resume_text.split())

    quality_checks = [
        {
            "check": "Is the career summary strong?",
            "passed": len(summary_text.split()) >= 16,
            "detail": "Concise, role-targeted summary present."
            if len(summary_text.split()) >= 16
            else "Summary is missing or under 16 words.",
        },
        {
            "check": "Are the projects relevant?",
            "passed": len(projects_list) >= 2,
            "detail": f"{len(projects_list)} project(s) documented."
            if len(projects_list) >= 2
            else "Add at least 2 domain-relevant projects.",
        },
        {
            "check": "Are descriptions sufficiently detailed?",
            "passed": len(short_projects) == 0 and len(projects_list) > 0,
            "detail": "All projects explain problem, tech, and implementation."
            if len(short_projects) == 0 and projects_list
            else f"Too short: {', '.join(short_projects) or 'No projects added yet'}.",
        },
        {
            "check": "Are measurable results included?",
            "passed": has_metrics,
            "detail": "Quantified outcomes detected (%, scale, latency, or counts)."
            if has_metrics
            else "Missing numbers or measurable impact in bullets.",
        },
        {
            "check": "Are technical skills clearly categorized?",
            "passed": len(profile.skills) >= 4,
            "detail": f"{len(profile.skills)} skills organized by category."
            if len(profile.skills) >= 4
            else "Add and categorize at least 4–6 core technical skills.",
        },
        {
            "check": "Are certifications relevant?",
            "passed": len(certs_list) >= 1,
            "detail": f"{len(certs_list)} certification(s) listed."
            if certs_list
            else "Consider adding 1 verified free certification (Kaggle/freeCodeCamp/MS Learn).",
        },
        {
            "check": "Is the education section complete?",
            "passed": len(edu_list) >= 1 and bool(edu_list[0].get("institution")),
            "detail": "Degree and institution details are complete."
            if edu_list and edu_list[0].get("institution")
            else "Education degree, branch, or college is incomplete.",
        },
        {
            "check": "Free of obvious repetition / grammar issues?",
            "passed": not has_repeated_words,
            "detail": "No duplicate consecutive words detected."
            if not has_repeated_words
            else "Repeated adjacent words detected; proofread carefully.",
        },
        {
            "check": "Is resume length optimal (1 page target)?",
            "passed": 120 <= word_count <= 900 if latest_resume else True,
            "detail": f"Current length: ~{word_count} words."
            if latest_resume
            else "No resume generated yet—wizard targets 1-page ATS density.",
        },
        {
            "check": "Free of unnecessary personal clutter?",
            "passed": "marital status" not in resume_text.lower() and "father name" not in resume_text.lower(),
            "detail": "Clean modern professional header without outdated personal fields.",
        },
    ]

    # --- C. 7-Dimension Job Readiness Analysis ---
    matched_ratio = (
        sum(1 for t in tech_analysis if t["status"] in ("Strong", "Good")) / max(1, len(tech_analysis))
    )
    proj_score = min(100, len(profile.projects) * 35 + (25 if has_metrics else 0))
    exp_score = 100 if profile.experience else 40
    cert_score = min(100, len(profile.certifications) * 50)
    portfolio_score = (50 if profile.github_url else 0) + (30 if profile.linkedin_url else 0) + (20 if profile.portfolio_url else 0)
    soft_score = min(100, len(profile.soft_skills or []) * 25 + len(profile.activities or []) * 25)
    tech_depth = min(100, round(matched_ratio * 100))

    readiness_dimensions = [
        {"dimension": "Required vs Available Skills", "score": tech_depth, "weight": "25%"},
        {"dimension": "Project Relevance & Metrics", "score": proj_score, "weight": "25%"},
        {"dimension": "Internship / Practical Experience", "score": exp_score, "weight": "15%"},
        {"dimension": "Technical Breadth & Depth", "score": min(100, len(profile.skills) * 14), "weight": "10%"},
        {"dimension": "Certifications", "score": cert_score, "weight": "10%"},
        {"dimension": "Communication & Teamwork Evidence", "score": soft_score, "weight": "5%"},
        {"dimension": "Portfolio & GitHub Quality", "score": portfolio_score, "weight": "10%"},
    ]

    overall_readiness = round(
        tech_depth * 0.25
        + proj_score * 0.25
        + exp_score * 0.15
        + min(100, len(profile.skills) * 14) * 0.10
        + cert_score * 0.10
        + soft_score * 0.05
        + portfolio_score * 0.10
    )

    # --- D. Personal Improvement Recommendations (What / Why / How) ---
    personal_recommendations: list[dict[str, Any]] = []
    for item in tech_analysis:
        if item["status"] in ("Needs improvement", "Beginner", "Missing evidence"):
            sk = item["skill"]
            why = (
                f"Your profile lists {sk} or targets {profile.career_category}, but lacks concrete project or internship evidence."
                if item["status"] != "Missing evidence"
                else f"{sk} is a core expectation for {profile.career_category} roles, yet no evidence appears in your profile."
            )
            steps = [item["recommendation"]]
            if sk == "SQL":
                steps = [
                    "Practice SQL JOINs, GROUP BY, and subqueries on Kaggle Intro to SQL.",
                    "Build a Student Placement or E-commerce database mini-project.",
                    "Add database persistence operations to an existing project.",
                ]
            elif sk == "Model Deployment":
                steps = [
                    "Wrap a trained model in a clean Streamlit or FastAPI app.",
                    "Add step-by-step setup instructions and screenshots to GitHub README.",
                    "Include the working demo URL in your resume project entry.",
                ]
            elif sk == "Git & GitHub":
                steps = [
                    "Write clear Problem, Architecture, Tech Stack, and Results sections in READMEs.",
                    "Connect your GitHub profile and import top repos into ResuMatch AI.",
                ]
            personal_recommendations.append(
                {
                    "area": sk,
                    "severity_label": item["status"],
                    "what_is_weak": why,
                    "recommendations": steps,
                }
            )

    if not has_metrics or short_projects:
        personal_recommendations.insert(
            0,
            {
                "area": "Resume Presentation & Outcomes",
                "severity_label": "Needs attention",
                "what_is_weak": "Project descriptions do not yet clearly communicate problem, implementation, and measurable outcomes.",
                "recommendations": [
                    "Rewrite project bullets using: Action Verb + Problem Solved + Tech Stack + Verified Result.",
                    "Use the AI Bullet Polisher inside the Resume Wizard to generate quantifiable phrasing.",
                ],
            },
        )

    completion_pct = compute_profile_completion(profile)

    return {
        "profile_completeness": completion_pct,
        "job_readiness_score": overall_readiness,
        "readiness_disclaimer": (
            "Job readiness is an internal guidance estimate based on supplied evidence—not a prediction of selection."
        ),
        "strengths": strengths[:6] if strengths else ["Profile started—add projects to surface verified strengths"],
        "weaknesses": weaknesses[:6],
        "recommended_next_actions": [
            rec["recommendations"][0] for rec in personal_recommendations[:4]
        ]
        or ["Generate a job-specific resume and run an ATS scan against your target JD."],
        "technical_skills_analysis": tech_analysis,
        "resume_quality_checks": quality_checks,
        "job_readiness_dimensions": readiness_dimensions,
        "personal_recommendations": personal_recommendations,
        "gap_skills": gap_skills,
    }
