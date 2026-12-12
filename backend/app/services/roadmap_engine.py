"""Personalized Priority Action Plan & Verified-Free Learning Roadmap Engine."""

from typing import Any

from app.data.learning_catalog import get_resource_for_skill
from app.models import RoadmapProgress, StudentProfile
from app.services.weakness_engine import analyze_weaknesses


def build_learning_roadmap(
    profile: StudentProfile,
    progress_rows: list[RoadmapProgress],
    jd_skills: list[str] | None = None,
) -> dict[str, Any]:
    """Generate prioritized roadmap items tailored to skill gaps with verified free resources."""
    weakness_report = analyze_weaknesses(profile, latest_resume=None, jd_skills=jd_skills)
    progress_map = {row.skill_key: row for row in progress_rows}

    tech_items = weakness_report["technical_skills_analysis"]
    # Prioritize Missing/Beginner/Needs improvement first, then Good skills to polish
    priority_order = {
        "Missing evidence": 1,
        "Beginner": 2,
        "Needs improvement": 3,
        "Good": 4,
        "Strong": 5,
    }
    sorted_skills = sorted(tech_items, key=lambda x: priority_order.get(x["status"], 4))

    roadmap_items: list[dict[str, Any]] = []
    priority_num = 1
    for item in sorted_skills[:7]:
        if item["status"] == "Strong" and len(roadmap_items) >= 4:
            continue
        skill = item["skill"]
        catalog_entry = get_resource_for_skill(skill)
        prog = progress_map.get(skill)
        item_type = "Skill"
        if skill == "Model Deployment":
            item_type = "Practical"
        elif skill == "Git & GitHub":
            item_type = "Portfolio"
        elif item["status"] == "Good":
            item_type = "Project"

        roadmap_items.append(
            {
                "priority": priority_num,
                "skill_key": skill,
                "activity_title": (
                    f"Build {skill} project & deployment proof"
                    if item["status"] in ("Good", "Needs improvement")
                    else f"Master {skill} fundamentals & mini-project"
                ),
                "type": item_type,
                "current_status": item["status"],
                "progress_status": prog.status if prog else "pending",
                "evidence_added": bool(prog.evidence_added) if prog else False,
                "why_needed": catalog_entry["why_needed"],
                "beginner_explanation": catalog_entry["beginner_explanation"],
                "resources": catalog_entry["resources"],
                "expected_outcomes": catalog_entry["expected_outcomes"],
                "practical_exercise": catalog_entry["practical_exercise"],
                "mini_project": catalog_entry["mini_project"],
                "evidence_to_add": catalog_entry["evidence_to_add"],
            }
        )
        priority_num += 1

    # Append Interview Prep milestone
    interview_key = "Interview-Prep"
    int_prog = progress_map.get(interview_key)
    roadmap_items.append(
        {
            "priority": priority_num,
            "skill_key": interview_key,
            "activity_title": f"Practice {profile.target_role or profile.career_category} interview questions",
            "type": "Interview",
            "current_status": "Ready to practice",
            "progress_status": int_prog.status if int_prog else "pending",
            "evidence_added": bool(int_prog.evidence_added) if int_prog else False,
            "why_needed": "Converting project work into confident verbal walkthroughs is crucial for placement rounds.",
            "beginner_explanation": "Practice explaining every project using Situation -> Architecture -> Trade-offs -> Measured Outcome.",
            "resources": [
                {
                    "title": "ResuMatch AI Built-in JD Interview Prep",
                    "provider": "ResuMatch AI",
                    "url": "#career-suite",
                    "is_free": True,
                    "prerequisites": "Completed master profile",
                    "last_verified": "2026-12-04",
                }
            ],
            "expected_outcomes": [
                "Confidently defend every skill and metric listed on your resume.",
            ],
            "practical_exercise": "Use the Career Suite Interview Prep tab to generate 6 role-specific questions and draft answers.",
            "mini_project": "Record a 2-minute explanation of your flagship project.",
            "evidence_to_add": "Prepared structured behavioral and technical project walkthroughs.",
        }
    )

    completed_count = sum(1 for r in roadmap_items if r["progress_status"] == "completed")
    return {
        "target_role": profile.target_role or profile.career_category,
        "total_items": len(roadmap_items),
        "completed_items": completed_count,
        "completion_pct": round((completed_count / max(1, len(roadmap_items))) * 100),
        "items": roadmap_items,
    }
