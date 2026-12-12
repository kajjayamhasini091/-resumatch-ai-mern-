"""Hybrid AI Engine: Local Ollama when available + deterministic NLP/template fallback."""

import re
from typing import Any

import httpx

from app.config import settings
from app.data.skills_catalog import skill_category
from app.models import JobDescription, StudentProfile
from app.services.weakness_engine import analyze_weaknesses


def check_ollama_status() -> dict[str, Any]:
    """Check whether a local Ollama server is reachable without throwing errors."""
    try:
        resp = httpx.get(f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/tags", timeout=1.5)
        if resp.status_code == 200:
            models = [m.get("name", "") for m in resp.json().get("models", [])]
            return {
                "available": True,
                "base_url": settings.OLLAMA_BASE_URL,
                "configured_model": settings.OLLAMA_MODEL,
                "installed_models": models,
            }
    except Exception:
        pass
    return {
        "available": False,
        "base_url": settings.OLLAMA_BASE_URL,
        "configured_model": settings.OLLAMA_MODEL,
        "installed_models": [],
    }


def _try_ollama(prompt: str) -> str | None:
    """Attempt generation via local Ollama; return None cleanly if unavailable."""
    try:
        resp = httpx.post(
            f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/generate",
            json={
                "model": settings.OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"temperature": 0.35},
            },
            timeout=15.0,
        )
        if resp.status_code == 200:
            text = (resp.json().get("response") or "").strip()
            if text:
                return text
    except Exception:
        return None
    return None


def generate_followup_questions(
    project_title: str, description: str, tech_stack: list[str]
) -> list[str]:
    """Generate targeted follow-up questions to turn vague project descriptions into quantified bullets."""
    ollama_ans = _try_ollama(
        f"Ask 3 concise follow-up questions to help a student strengthen this project description for a resume.\n"
        f"Project: {project_title}\nTech: {', '.join(tech_stack)}\nDescription: {description}\n"
        f"Return only 3 numbered questions."
    )
    if ollama_ans:
        lines = [re.sub(r"^\d+[\).\s]+", "", ln).strip() for ln in ollama_ans.splitlines() if ln.strip()]
        if len(lines) >= 2:
            return lines[:4]

    questions: list[str] = []
    low = description.lower()
    if not re.search(r"\d+", description):
        questions.append(
            f"What measurable outcome did '{project_title}' achieve (e.g., dataset size, accuracy %, latency reduction, or active users)?"
        )
    if "why" not in low and "solve" not in low and "problem" not in low:
        questions.append(
            f"What specific real-world problem or bottleneck motivated you to build '{project_title}'?"
        )
    if not tech_stack:
        questions.append(
            f"Which exact languages, libraries, or tools did you personally implement inside '{project_title}'?"
        )
    questions.append(
        "Did you deploy this project, write automated tests, or publish architecture notes in the GitHub README?"
    )
    return questions[:4]


def polish_bullet(text: str, tech_stack: list[str] | None = None) -> str:
    """Upgrade a raw student sentence into an action-verb-led resume bullet without inventing metrics."""
    cleaned = text.strip().rstrip(".")
    if not cleaned:
        return ""
    strong_starts = (
        "built", "engineered", "designed", "developed", "implemented", "deployed",
        "analyzed", "optimized", "created", "automated", "trained", "integrated",
    )
    first_word = cleaned.split()[0].lower()
    if first_word not in strong_starts:
        cleaned = f"Engineered {cleaned[0].lower() + cleaned[1:]}" if len(cleaned) > 1 else cleaned
    else:
        cleaned = cleaned[0].upper() + cleaned[1:]
    if tech_stack:
        missing_in_text = [t for t in tech_stack[:3] if t.lower() not in cleaned.lower()]
        if missing_in_text:
            cleaned += f" using {', '.join(missing_in_text)}"
    return cleaned + "."


def build_resume_from_profile(
    profile: StudentProfile,
    target_role: str = "",
    jd: JobDescription | None = None,
    include_sections: list[str] | None = None,
) -> dict[str, Any]:
    """Assemble structured, evidence-backed resume JSON from the Master Student Profile."""
    role = target_role.strip() or (jd.title if jd else "") or profile.target_role or "Software Engineer"
    sections = set(
        include_sections
        or ["summary", "skills", "projects", "experience", "education", "certifications", "achievements"]
    )

    skill_names = [s.name for s in profile.skills]
    jd_must = (jd.parsed or {}).get("must_have_skills", []) if jd else []
    # Prioritize matching skills from profile first without fabricating missing JD skills
    prioritized_skills = sorted(
        skill_names,
        key=lambda sk: (0 if sk in jd_must else 1, sk.lower()),
    )

    skills_grouped: dict[str, list[str]] = {}
    for sk in prioritized_skills:
        cat = skill_category(sk)
        skills_grouped.setdefault(cat, []).append(sk)

    # Summary: try local Ollama first, else crisp deterministic summary
    summary = profile.career_objective.strip()
    if "summary" in sections:
        top_skills = ", ".join(prioritized_skills[:5]) or "modern software engineering"
        prompt = (
            f"Write a concise 2-sentence ATS-friendly resume career summary for a {profile.experience_level} "
            f"targeting '{role}'. Use ONLY these verified skills: {top_skills}. "
            f"Projects count: {len(profile.projects)}. No buzzwords, no unverified claims."
        )
        ai_summary = _try_ollama(prompt)
        if ai_summary and len(ai_summary.split()) <= 70:
            summary = ai_summary
        elif not summary:
            summary = (
                f"{profile.experience_level} targeting {role} roles with hands-on experience in {top_skills}. "
                f"Demonstrated practical delivery across {max(1, len(profile.projects))} technical project(s) "
                f"focused on clean code, measurable outcomes, and continuous learning."
            )

    projects_out = []
    if "projects" in sections:
        for p in profile.projects:
            desc = polish_bullet(p.description, p.tech_stack) if p.description else ""
            outc = polish_bullet(p.outcomes) if p.outcomes else ""
            projects_out.append(
                {
                    "title": p.title,
                    "description": desc,
                    "tech_stack": p.tech_stack or [],
                    "outcomes": outc,
                    "repo_url": p.repo_url,
                    "demo_url": p.demo_url,
                }
            )
        # If targeting a JD, rank projects with highest overlap first
        if jd_must:
            jd_set = {s.lower() for s in jd_must}
            projects_out.sort(
                key=lambda pr: sum(1 for t in pr["tech_stack"] if t.lower() in jd_set),
                reverse=True,
            )

    exp_out = []
    if "experience" in sections:
        for e in profile.experience:
            exp_out.append(
                {
                    "organization": e.organization,
                    "role": e.role,
                    "duration": e.duration,
                    "responsibilities": polish_bullet(e.responsibilities) if e.responsibilities else "",
                    "outcomes": polish_bullet(e.outcomes) if e.outcomes else "",
                }
            )

    edu_out = []
    if "education" in sections:
        for ed in profile.education:
            edu_out.append(
                {
                    "degree": ed.degree,
                    "institution": ed.institution,
                    "branch": ed.branch,
                    "cgpa": ed.cgpa,
                    "start_year": ed.start_year,
                    "end_year": ed.end_year,
                }
            )

    certs_out = []
    if "certifications" in sections:
        for c in profile.certifications:
            certs_out.append(
                {
                    "course_name": c.course_name,
                    "provider": c.provider,
                    "completion_date": c.completion_date,
                    "credential_url": c.credential_url,
                }
            )

    return {
        "header": {
            "full_name": profile.full_name or "Student Candidate",
            "email": profile.email,
            "phone": profile.phone,
            "location": profile.location,
            "linkedin_url": profile.linkedin_url,
            "github_url": profile.github_url,
            "portfolio_url": profile.portfolio_url,
        },
        "target_role": role,
        "summary": summary if "summary" in sections else "",
        "skills": prioritized_skills if "skills" in sections else [],
        "skills_grouped": skills_grouped if "skills" in sections else {},
        "projects": projects_out,
        "experience": exp_out,
        "education": edu_out,
        "certifications": certs_out,
        "achievements": profile.achievements if "achievements" in sections else [],
        "activities": profile.activities,
        "soft_skills": profile.soft_skills,
    }


def improve_resume_content(
    content: dict[str, Any],
    instruction: str,
    section: str = "all",
    jd_skills: list[str] | None = None,
) -> tuple[dict[str, Any], str]:
    """Apply targeted AI/NLP improvements to a resume without fabricating unverified skills."""
    updated = {**content}
    note_parts: list[str] = []

    if section in ("all", "summary"):
        target_role = updated.get("target_role") or "Target Role"
        skills_str = ", ".join(updated.get("skills", [])[:5])
        prompt = (
            f"Rewrite this resume summary according to instruction: '{instruction}'.\n"
            f"Current summary: {updated.get('summary', '')}\n"
            f"Target role: {target_role}. Verified skills: {skills_str}. Keep under 55 words."
        )
        ai_sum = _try_ollama(prompt)
        if ai_sum and len(ai_sum.split()) <= 75:
            updated["summary"] = ai_sum
        else:
            base = updated.get("summary", "").strip()
            if not base:
                updated["summary"] = (
                    f"Results-focused {target_role} candidate with practical projects in {skills_str or 'software engineering'}, "
                    "delivering well-tested code, clean documentation, and measurable outcomes."
                )
            elif "concise" in instruction.lower() or "short" in instruction.lower():
                updated["summary"] = " ".join(base.split()[:35]).rstrip(".") + "."
            else:
                updated["summary"] = (
                    f"{base.rstrip('.')} — tailored for {target_role} with verified hands-on execution."
                )
        note_parts.append("Refined career summary")

    if section in ("all", "projects") and updated.get("projects"):
        new_projects = []
        for proj in updated["projects"]:
            p_copy = {**proj}
            if p_copy.get("description"):
                p_copy["description"] = polish_bullet(p_copy["description"], p_copy.get("tech_stack"))
            if not p_copy.get("outcomes"):
                p_copy["outcomes"] = (
                    "Documented clean setup instructions, modular architecture, and reproducible verification steps."
                )
            else:
                p_copy["outcomes"] = polish_bullet(p_copy["outcomes"])
            new_projects.append(p_copy)
        updated["projects"] = new_projects
        note_parts.append("Strengthened project action verbs & outcomes")

    if section in ("all", "skills") and updated.get("skills"):
        grouped: dict[str, list[str]] = {}
        for sk in updated["skills"]:
            grouped.setdefault(skill_category(sk), []).append(sk)
        updated["skills_grouped"] = grouped
        note_parts.append("Categorized technical skills for ATS clarity")

    if jd_skills:
        existing_lower = {s.lower() for s in updated.get("skills", [])}
        missing = [s for s in jd_skills if s.lower() not in existing_lower]
        if missing:
            note_parts.append(
                f"Skipped fabricating unverified JD skills ({', '.join(missing[:4])}); learn via Roadmap or add project evidence"
            )

    return updated, "; ".join(note_parts) or f"Applied improvement: {instruction[:80]}"


def generate_cover_letter(
    profile: StudentProfile,
    company: str,
    role_title: str,
    jd_text: str = "",
) -> dict[str, str]:
    """Generate a tailored cover letter grounded strictly in the student's profile."""
    company_name = company.strip() or "the Hiring Team"
    role = role_title.strip() or profile.target_role or "the advertised position"
    skills = ", ".join(s.name for s in profile.skills[:5]) or "software development"
    top_project = profile.projects[0] if profile.projects else None
    project_line = (
        f"In my project '{top_project.title}', I applied {', '.join(top_project.tech_stack[:4]) or skills} "
        f"to {top_project.description.rstrip('.')}."
        if top_project
        else f"I have focused my technical preparation on {skills} through hands-on academic builds."
    )

    prompt = (
        f"Write a crisp 3-paragraph cover letter for {profile.full_name} applying to {role} at {company_name}.\n"
        f"Skills: {skills}. Project highlight: {project_line}\n"
        f"JD snippet: {jd_text[:500]}"
    )
    ai_letter = _try_ollama(prompt)
    if ai_letter:
        return {"source": f"ollama:{settings.OLLAMA_MODEL}", "cover_letter": ai_letter}

    letter = (
        f"Dear {company_name} Hiring Team,\n\n"
        f"I am excited to apply for the {role} role at {company_name}. As a {profile.experience_level} "
        f"specializing in {profile.career_category}, I bring verified hands-on experience across {skills} "
        f"and a strong commitment to writing clean, maintainable, and well-documented solutions.\n\n"
        f"{project_line} "
        + (
            f"Additionally, my experience as {profile.experience[0].role} at {profile.experience[0].organization} "
            f"strengthened my ability to collaborate, iterate on feedback, and deliver practical results.\n\n"
            if profile.experience
            else "Through these builds, I have practiced breaking complex requirements into reliable, testable components.\n\n"
        )
        + f"I would welcome the opportunity to discuss how my background and drive align with {company_name}'s engineering goals. "
        f"Thank you for your time and consideration.\n\n"
        f"Sincerely,\n{profile.full_name or 'Candidate'}\n"
        + (f"{profile.email}" if profile.email else "")
    )
    return {"source": "built-in-nlp-engine", "cover_letter": letter}


def generate_interview_prep(
    profile: StudentProfile,
    target_role: str = "",
    jd_text: str = "",
) -> dict[str, Any]:
    """Generate JD- and project-aware technical & behavioral interview prep questions."""
    role = target_role.strip() or profile.target_role or profile.career_category
    skills = [s.name for s in profile.skills[:5]]
    first_proj = profile.projects[0].title if profile.projects else "your flagship project"

    questions = [
        {
            "type": "Project Deep Dive",
            "question": f"Walk me through the architecture of '{first_proj}'. What bottleneck or trade-off was hardest to solve?",
            "tip": "Explain Problem -> Design Choice -> Alternative Considered -> Measurable Outcome.",
        },
        {
            "type": "Technical Core",
            "question": f"How have you used {skills[0] if skills else 'your primary language'} in production or project code to ensure reliability and clean error handling?",
            "tip": "Mention concrete data structures, validation checks, or tests you wrote.",
        },
        {
            "type": "Database & Data",
            "question": "If query latency doubles as user records grow 10x, how would you diagnose and optimize the database layer?",
            "tip": "Discuss indexing, avoiding N+1 queries, EXPLAIN plans, and selective column projections.",
        },
        {
            "type": "Role-Specific",
            "question": f"For a {role} role, how do you validate that your output actually works before shipping or presenting it?",
            "tip": "Talk about unit/integration tests, train/validation splits, or edge-case checks.",
        },
        {
            "type": "Behavioral (STAR)",
            "question": "Tell me about a technical bug or tight deadline where you had to learn something unfamiliar quickly.",
            "tip": "Keep Situation brief; focus 70% on your debugging actions and the final measurable result.",
        },
    ]

    if jd_text and "deploy" in jd_text.lower():
        questions.append(
            {
                "type": "Deployment & Ops",
                "question": "How would you containerize, deploy, and monitor an application or ML model with minimal cost?",
                "tip": "Discuss health endpoints, environment variables, Dockerfiles, and reproducible builds.",
            }
        )

    return {"target_role": role, "questions": questions}


def career_assistant_reply(
    profile: StudentProfile,
    user_message: str,
    jd_text: str = "",
) -> dict[str, Any]:
    """Answer student career questions grounded in their profile & weakness report."""
    report = analyze_weaknesses(profile)
    ollama_ans = _try_ollama(
        f"You are ResuMatch AI Career Assistant. Answer concisely and practically.\n"
        f"Student Role: {profile.target_role}, Completion: {report['profile_completeness']}%, "
        f"Readiness: {report['job_readiness_score']}/100.\n"
        f"Top weaknesses: {'; '.join(report['weaknesses'][:3])}.\n"
        f"JD context: {jd_text[:300]}\n"
        f"Student asks: {user_message}"
    )
    if ollama_ans:
        return {"source": f"ollama:{settings.OLLAMA_MODEL}", "reply": ollama_ans}

    low = user_message.lower()
    if any(k in low for k in ("weak", "improve", "gap", "missing", "score")):
        top_w = report["weaknesses"][:3]
        actions = report["recommended_next_actions"][:3]
        reply = (
            f"Based on your current Master Profile (Readiness estimate: {report['job_readiness_score']}/100, "
            f"Completeness: {report['profile_completeness']}%):\n\n"
            f"**Top Gaps Detected:**\n- " + ("\n- ".join(top_w) if top_w else "No major gaps detected!") + "\n\n"
            f"**Highest-Impact Next Actions:**\n- " + "\n- ".join(actions)
        )
    elif any(k in low for k in ("project", "build", "portfolio")):
        gaps = report["gap_skills"][:2] or ["SQL", "Model Deployment"]
        reply = (
            f"To boost your shortlisting odds for **{profile.target_role or profile.career_category}**, "
            f"focus on proving **{' and '.join(gaps)}** in a working project:\n"
            f"1. Include a clear problem statement and dataset/API scale.\n"
            f"2. Add a live demo or clean GitHub README with screenshots.\n"
            f"3. Write 2 outcome-driven bullets (Action + Stack + Measured Result)."
        )
    elif any(k in low for k in ("interview", "prepare", "hr")):
        reply = (
            f"For **{profile.target_role or profile.career_category}** interviews:\n"
            f"1. Master explaining your top project in 90 seconds (Problem -> Architecture -> Metrics).\n"
            f"2. Be ready for SQL joins, debugging scenarios, and fundamentals of "
            f"{', '.join(s.name for s in profile.skills[:3]) or 'your core stack'}.\n"
            f"3. Check the **Interview Prep** tab inside Career Suite for tailored practice questions!"
        )
    else:
        reply = (
            f"I'm your **ResuMatch AI Career Assistant** (running 100% free via built-in engine; "
            f"connect local Ollama anytime for conversational LLM mode).\n\n"
            f"Right now your Master Profile is **{report['profile_completeness']}% complete** with a "
            f"**{report['job_readiness_score']}/100** readiness estimate for **{profile.target_role or profile.career_category}**.\n"
            f"Ask me about:\n"
            f"- *\"What are my biggest skill weaknesses?\"*\n"
            f"- *\"What project should I build next?\"*\n"
            f"- *\"How should I prepare for interviews?\"*"
        )
    return {"source": "built-in-nlp-engine", "reply": reply}
