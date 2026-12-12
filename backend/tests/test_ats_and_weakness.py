"""Unit tests for the 5-Scan ATS Engine, Skill Normalization, and 4-Type Weakness Analyzer."""

from app.data.skills_catalog import extract_skills_from_text, normalize_skill
from app.models import ProjectEntry, SkillEntry, StudentProfile
from app.services.ats_engine import run_ats_scan
from app.services.jd_analyzer import analyze_job_description
from app.services.weakness_engine import analyze_weaknesses


def test_skill_alias_normalization():
    assert normalize_skill("sklearn") == "Machine Learning"
    assert normalize_skill("Postgres") == "SQL"
    assert normalize_skill("reactjs") == "React"
    detected = extract_skills_from_text("Built REST APIs using FastAPI, PostgreSQL, and scikit-learn.")
    assert "FastAPI" in detected
    assert "SQL" in detected
    assert "Machine Learning" in detected


def test_ats_penalizes_unverified_skills_and_missing_metrics():
    jd = analyze_job_description(
        "Required: Python, SQL, Machine Learning, Model Deployment via Streamlit.",
        title="AI/ML Intern",
        company="Lab",
    )
    weak_resume = {
        "header": {"full_name": "Student", "email": "s@example.com", "phone": "9999999999"},
        "summary": "Aspiring ML student.",
        "skills": ["Python", "SQL", "Machine Learning", "Model Deployment"],
        "projects": [],
        "experience": [],
        "education": [{"degree": "B.Tech", "institution": "College"}],
    }
    res = run_ats_scan(weak_resume, "classic-ats", jd_text="Python SQL Machine Learning Streamlit", parsed_jd=jd)
    assert 0 <= res["overall_score"] <= 100
    assert res["evidence_score"] == 0.0
    assert len(res["unverified_skills"]) >= 3

    strong_resume = {
        **weak_resume,
        "summary": "Computer Science undergraduate targeting AI/ML roles with deployed Python and SQL ML pipelines.",
        "projects": [
            {
                "title": "Churn Predictor",
                "description": "Engineered a Python and SQL scikit-learn classification pipeline deployed via Streamlit",
                "tech_stack": ["Python", "SQL", "Machine Learning", "Model Deployment"],
                "outcomes": "Achieved 92% accuracy across 12,000 rows",
            }
        ],
    }
    strong_res = run_ats_scan(
        strong_resume, "classic-ats", jd_text="Python SQL Machine Learning Streamlit", parsed_jd=jd
    )
    assert strong_res["evidence_score"] > res["evidence_score"]
    assert strong_res["overall_score"] > res["overall_score"]


def test_weakness_analyzer_requires_evidence():
    profile = StudentProfile(
        user_id=1,
        full_name="Test Student",
        email="test@example.com",
        career_category="AI/ML",
        target_role="AI/ML Intern",
        experience_level="Fresher / Student",
        skills=[
            SkillEntry(name="Python", category="Languages", self_level="Advanced"),
            SkillEntry(name="SQL", category="Databases", self_level="Advanced"),
        ],
        projects=[
            ProjectEntry(
                title="Python Data CLI",
                description="Built a Python parser without database integration",
                tech_stack=["Python"],
                outcomes="Processed 5000 lines",
            )
        ],
    )
    report = analyze_weaknesses(profile)
    tech_map = {item["skill"]: item for item in report["technical_skills_analysis"]}
    assert tech_map["SQL"]["status"] == "Beginner"
    assert any(r["area"] == "SQL" for r in report["personal_recommendations"])
    assert 0 <= report["job_readiness_score"] <= 100
