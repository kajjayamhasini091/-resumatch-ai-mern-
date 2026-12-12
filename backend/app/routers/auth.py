"""Authentication, Demo Guest Workspace, and Privacy Center (Export/Delete)."""

import secrets
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Application,
    ATSScan,
    CertificationEntry,
    EducationEntry,
    ExperienceEntry,
    JobDescription,
    ProjectEntry,
    Resume,
    SkillEntry,
    StudentProfile,
    User,
)
from app.schemas import AuthResponse, LoginRequest, RegisterRequest
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.services.weakness_engine import compute_profile_completion

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _seed_empty_profile(db: Session, user: User) -> StudentProfile:
    profile = StudentProfile(
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        target_role="AI/ML Intern",
        career_category="AI/ML",
        experience_level="Fresher / Student",
    )
    db.add(profile)
    db.flush()
    profile.completion_pct = compute_profile_completion(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    existing = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered.")
    user = User(
        email=payload.email.lower().strip(),
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        is_guest=False,
    )
    db.add(user)
    db.flush()
    _seed_empty_profile(db, user)
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name, "is_guest": False},
    }


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "is_guest": user.is_guest,
        },
    }


@router.post("/demo", response_model=AuthResponse)
def create_demo_workspace(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Create an isolated free demo student workspace pre-populated with realistic sample data."""
    suffix = secrets.token_hex(4)
    user = User(
        email=f"aarav.demo.{suffix}@resumatch.local",
        full_name="Aarav Sharma",
        password_hash=hash_password(secrets.token_hex(12)),
        is_guest=True,
    )
    db.add(user)
    db.flush()

    profile = StudentProfile(
        user_id=user.id,
        full_name="Aarav Sharma",
        email=user.email,
        phone="+91-9876543210",
        location="Bengaluru, India",
        target_role="AI/ML Intern",
        career_category="AI/ML",
        experience_level="Fresher / Student",
        career_objective=(
            "Computer Science undergraduate specializing in AI/ML with practical experience building "
            "Python data pipelines and scikit-learn classifiers, seeking an AI/ML internship."
        ),
        linkedin_url="https://linkedin.com/in/aarav-sharma-dev",
        github_url="https://github.com/aarav-sharma",
        soft_skills=["Problem Solving", "Team Collaboration", "Technical Documentation"],
        activities=["Google Developer Student Club Volunteer", "Organized Campus Hackathon 2026"],
        achievements=["Finalist — Smart India Campus Hackathon (Top 5 of 60 teams)"],
    )
    db.add(profile)
    db.flush()

    db.add(
        EducationEntry(
            profile_id=profile.id,
            degree="B.Tech in Computer Science",
            institution="National Institute of Engineering",
            branch="AI & Machine Learning",
            cgpa="8.6 / 10",
            start_year="2023",
            end_year="2027",
        )
    )
    for sk, cat, lvl, ev in [
        ("Python", "Languages", "Advanced", "Built ML pipeline and CLI tools"),
        ("Machine Learning", "AI / ML", "Intermediate", "Trained Random Forest classifier"),
        ("NumPy", "Data & ML", "Intermediate", "Feature preprocessing"),
        ("Pandas", "Data & ML", "Intermediate", "Cleaned 15,000 rows of placement data"),
        ("SQL", "Databases", "Beginner", ""),
        ("Git & GitHub", "Tools & DevOps", "Intermediate", "Hosted 3 public repos"),
        ("Deep Learning", "AI / ML", "Beginner", ""),
    ]:
        db.add(
            SkillEntry(
                profile_id=profile.id,
                name=sk,
                category=cat,
                self_level=lvl,
                evidence_summary=ev,
                verified_level="Evidenced" if ev else "Unverified",
            )
        )

    db.add(
        ProjectEntry(
            profile_id=profile.id,
            title="Student Placement Readiness Predictor",
            description="Built a supervised classification pipeline predicting internship readiness from academic and project features using Python and Pandas",
            tech_stack=["Python", "Pandas", "NumPy", "Machine Learning"],
            outcomes="Achieved 87% cross-validated F1-score across 4,500 student records",
            repo_url="https://github.com/aarav-sharma/placement-predictor",
        )
    )
    db.add(
        ProjectEntry(
            profile_id=profile.id,
            title="Campus Event Tracker Portal",
            description="Created a web dashboard for club announcements and student registrations",
            tech_stack=["HTML/CSS", "JavaScript", "Git & GitHub"],
            outcomes="",
            repo_url="https://github.com/aarav-sharma/campus-tracker",
        )
    )
    db.add(
        CertificationEntry(
            course_name="Intro to Machine Learning",
            provider="Kaggle",
            completion_date="2026-08",
            credential_url="https://www.kaggle.com/learn/intro-to-machine-learning",
            profile_id=profile.id,
        )
    )
    db.flush()
    profile.completion_pct = compute_profile_completion(profile)
    db.commit()

    token = create_access_token(user.id, user.email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "is_guest": True,
        },
    }


@router.get("/export")
def export_my_data(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    """Privacy Center: export all user profile, resumes, JDs, scans, and applications as JSON."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).all()
    jds = db.query(JobDescription).filter(JobDescription.user_id == current_user.id).all()
    scans = db.query(ATSScan).filter(ATSScan.user_id == current_user.id).all()
    apps = db.query(Application).filter(Application.user_id == current_user.id).all()

    return {
        "account": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "created_at": current_user.created_at.isoformat(),
        },
        "profile": {
            "full_name": profile.full_name if profile else "",
            "target_role": profile.target_role if profile else "",
            "career_category": profile.career_category if profile else "",
            "experience_level": profile.experience_level if profile else "",
            "education": [
                {"degree": e.degree, "institution": e.institution, "cgpa": e.cgpa}
                for e in (profile.education if profile else [])
            ],
            "skills": [
                {"name": s.name, "category": s.category, "self_level": s.self_level}
                for s in (profile.skills if profile else [])
            ],
            "projects": [
                {"title": p.title, "description": p.description, "tech_stack": p.tech_stack, "outcomes": p.outcomes}
                for p in (profile.projects if profile else [])
            ],
        },
        "resumes": [
            {"id": r.id, "title": r.title, "template_id": r.template_id, "content": r.content}
            for r in resumes
        ],
        "job_descriptions": [{"id": j.id, "title": j.title, "company": j.company} for j in jds],
        "ats_scans": [
            {"id": s.id, "resume_id": s.resume_id, "overall_score": s.overall_score}
            for s in scans
        ],
        "applications": [
            {"company": a.company, "role_title": a.role_title, "status": a.status}
            for a in apps
        ],
    }


@router.delete("/account")
def delete_my_account(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, str]:
    """Privacy Center: permanently delete account and cascade all student data."""
    db.delete(current_user)
    db.commit()
    return {"status": "deleted", "message": "Account and all associated data permanently removed."}
