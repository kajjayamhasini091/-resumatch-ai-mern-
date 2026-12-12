"""Free-first PDF, DOCX, and plain-text resume extraction & structured parsing."""

from io import BytesIO
import re
from typing import Any

import docx
import httpx
from pypdf import PdfReader

from app.config import settings
from app.data.skills_catalog import extract_skills_from_text, skill_category

SECTION_HEADERS = {
    "summary": [
        "summary",
        "professional summary",
        "career objective",
        "objective",
        "profile",
        "about me",
    ],
    "skills": ["skills", "technical skills", "core competencies", "technologies", "tech stack"],
    "projects": ["projects", "academic projects", "personal projects", "key projects"],
    "experience": [
        "experience",
        "work experience",
        "internships",
        "internship",
        "employment",
    ],
    "education": ["education", "academic background", "qualifications"],
    "certifications": ["certifications", "certificates", "courses", "licenses"],
    "achievements": ["achievements", "awards", "honors", "hackathons"],
    "activities": ["activities", "extracurricular", "volunteering", "leadership"],
}


def extract_text_from_bytes(filename: str, data: bytes) -> tuple[str, list[str]]:
    """Extract text from PDF, DOCX, or TXT bytes. Optionally delegates to Apache Tika."""
    warnings: list[str] = []
    lower_name = filename.lower()

    if settings.TIKA_SERVER_URL:
        try:
            resp = httpx.put(
                f"{settings.TIKA_SERVER_URL.rstrip('/')}/tika",
                content=data,
                headers={"Accept": "text/plain"},
                timeout=8.0,
            )
            if resp.status_code == 200 and resp.text.strip():
                return resp.text, warnings
        except Exception:
            warnings.append("Configured Apache Tika server unreachable; used built-in parser.")

    if lower_name.endswith(".pdf"):
        reader = PdfReader(BytesIO(data))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(pages).strip()
        if not text:
            warnings.append(
                "PDF contained no extractable text (possibly a scanned image PDF). Consider rebuilding in an ATS-safe text format."
            )
        return text, warnings

    if lower_name.endswith(".docx"):
        doc = docx.Document(BytesIO(data))
        chunks: list[str] = []
        for p in doc.paragraphs:
            if p.text.strip():
                chunks.append(p.text.strip())
        if doc.tables:
            warnings.append(
                "Tables detected inside DOCX. Some older ATS parsers skip content stored inside multi-column tables."
            )
            for tbl in doc.tables:
                for row in tbl.rows:
                    row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_text:
                        chunks.append(row_text)
        return "\n".join(chunks).strip(), warnings

    try:
        return data.decode("utf-8", errors="ignore").strip(), warnings
    except Exception:
        return "", ["Unsupported file encoding."]


def _detect_section(line: str) -> str | None:
    cleaned = re.sub(r"[^a-zA-Z\s]", "", line).strip().lower()
    if not cleaned or len(cleaned.split()) > 4:
        return None
    for sec, aliases in SECTION_HEADERS.items():
        if cleaned in aliases:
            return sec
    return None


def parse_resume_text(raw_text: str, parser_warnings: list[str] | None = None) -> dict[str, Any]:
    """Convert raw extracted resume text into structured resume content JSON."""
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    warnings = list(parser_warnings or [])

    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", raw_text)
    phone_match = re.search(r"(\+?\d[\d\s\-()]{8,16}\d)", raw_text)
    linkedin_match = re.search(r"(https?://)?(www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+", raw_text, re.I)
    github_match = re.search(r"(https?://)?(www\.)?github\.com/[a-zA-Z0-9_-]+", raw_text, re.I)

    full_name = ""
    for ln in lines[:4]:
        if "@" not in ln and not re.search(r"\d{4}", ln) and len(ln.split()) <= 5:
            full_name = ln
            break

    sections: dict[str, list[str]] = {k: [] for k in SECTION_HEADERS}
    current_sec: str | None = None
    for ln in lines:
        detected = _detect_section(ln)
        if detected:
            current_sec = detected
            continue
        if current_sec:
            sections[current_sec].append(ln)

    detected_skills = extract_skills_from_text(raw_text)
    skills_grouped: dict[str, list[str]] = {}
    for sk in detected_skills:
        cat = skill_category(sk)
        skills_grouped.setdefault(cat, []).append(sk)

    projects: list[dict[str, Any]] = []
    if sections["projects"]:
        buf: list[str] = []
        for ln in sections["projects"]:
            is_bullet = ln.startswith(("-", "•", "*", "▪"))
            if not is_bullet and len(ln.split()) <= 9 and buf:
                projects.append(
                    {
                        "title": buf[0],
                        "description": " ".join(buf[1:]) if len(buf) > 1 else buf[0],
                        "tech_stack": extract_skills_from_text(" ".join(buf)),
                        "outcomes": "",
                    }
                )
                buf = [ln]
            else:
                buf.append(ln.lstrip("-•*▪ ").strip())
        if buf:
            projects.append(
                {
                    "title": buf[0],
                    "description": " ".join(buf[1:]) if len(buf) > 1 else buf[0],
                    "tech_stack": extract_skills_from_text(" ".join(buf)),
                    "outcomes": "",
                }
            )

    experience: list[dict[str, Any]] = []
    if sections["experience"]:
        experience.append(
            {
                "organization": sections["experience"][0][:80],
                "role": "Experience / Internship",
                "duration": "",
                "responsibilities": " ".join(
                    ln.lstrip("-•*▪ ").strip() for ln in sections["experience"][1:]
                )
                or sections["experience"][0],
                "outcomes": "",
            }
        )

    education: list[dict[str, Any]] = []
    if sections["education"]:
        edu_text = " ".join(sections["education"])
        year_match = re.findall(r"(20\d{2}|19\d{2})", edu_text)
        cgpa_match = re.search(r"(cgpa|gpa)[:\s]*(\d\.\d+|\d{1,2}\.\d+)", edu_text, re.I)
        education.append(
            {
                "degree": sections["education"][0][:120],
                "institution": sections["education"][1][:120]
                if len(sections["education"]) > 1
                else "University / College",
                "branch": "",
                "cgpa": cgpa_match.group(2) if cgpa_match else "",
                "start_year": year_match[0] if len(year_match) >= 1 else "",
                "end_year": year_match[-1] if len(year_match) >= 2 else "",
            }
        )

    return {
        "header": {
            "full_name": full_name or "Candidate Name",
            "email": email_match.group(0) if email_match else "",
            "phone": phone_match.group(0).strip() if phone_match else "",
            "location": "",
            "linkedin_url": linkedin_match.group(0) if linkedin_match else "",
            "github_url": github_match.group(0) if github_match else "",
            "portfolio_url": "",
        },
        "summary": " ".join(sections["summary"]) if sections["summary"] else "",
        "skills": detected_skills,
        "skills_grouped": skills_grouped,
        "projects": projects,
        "experience": experience,
        "education": education,
        "certifications": [
            {"course_name": ln.lstrip("-•*▪ ").strip(), "provider": "", "completion_date": ""}
            for ln in sections["certifications"]
        ],
        "achievements": [ln.lstrip("-•*▪ ").strip() for ln in sections["achievements"]],
        "activities": [ln.lstrip("-•*▪ ").strip() for ln in sections["activities"]],
        "soft_skills": [],
        "raw_text": raw_text,
        "parser_warnings": warnings,
    }


def flatten_resume_to_text(content: dict[str, Any]) -> str:
    """Render structured resume JSON back to deterministic plain text for analysis."""
    if not content:
        return ""
    parts: list[str] = []
    header = content.get("header", {})
    parts.append(
        " ".join(
            str(header.get(k, ""))
            for k in ("full_name", "email", "phone", "location", "linkedin_url", "github_url")
            if header.get(k)
        )
    )
    if content.get("summary"):
        parts.append(f"Summary: {content['summary']}")
    if content.get("skills"):
        parts.append("Skills: " + ", ".join(content["skills"]))
    for proj in content.get("projects", []):
        parts.append(
            f"Project {proj.get('title', '')}: {proj.get('description', '')} {proj.get('outcomes', '')} "
            + " ".join(proj.get("tech_stack", []))
        )
    for exp in content.get("experience", []):
        parts.append(
            f"Experience {exp.get('role', '')} at {exp.get('organization', '')} ({exp.get('duration', '')}): "
            f"{exp.get('responsibilities', '')} {exp.get('outcomes', '')}"
        )
    for edu in content.get("education", []):
        parts.append(
            f"Education {edu.get('degree', '')} {edu.get('branch', '')} {edu.get('institution', '')} {edu.get('cgpa', '')}"
        )
    for cert in content.get("certifications", []):
        parts.append(f"Certification {cert.get('course_name', '')} {cert.get('provider', '')}")
    for ach in content.get("achievements", []):
        parts.append(f"Achievement {ach}")
    if content.get("soft_skills"):
        parts.append("Soft Skills: " + ", ".join(content["soft_skills"]))
    return "\n".join(p for p in parts if p.strip())
