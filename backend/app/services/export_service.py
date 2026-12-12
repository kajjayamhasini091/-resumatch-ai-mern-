"""ATS-Safe DOCX Resume Generator using open-source python-docx."""

from io import BytesIO
from typing import Any

from docx import Document
from docx.shared import Inches, Pt, RGBColor


TEMPLATE_ACCENTS = {
    "classic-ats": RGBColor(30, 41, 59),
    "technical-pro": RGBColor(79, 70, 229),
    "analytics-focus": RGBColor(2, 132, 199),
    "fresher-first": RGBColor(5, 150, 105),
    "creative-studio": RGBColor(124, 58, 237),
}


def _add_section_heading(doc: Document, title: str, color: RGBColor) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run(title.upper())
    run.bold = True
    run.font.size = Pt(11)
    run.font.color.rgb = color


def generate_docx_bytes(content: dict[str, Any], template_id: str = "classic-ats") -> bytes:
    """Build a clean, single-column ATS-parseable DOCX document from structured resume JSON."""
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.65)
        section.right_margin = Inches(0.65)

    accent = TEMPLATE_ACCENTS.get(template_id, TEMPLATE_ACCENTS["classic-ats"])
    header = content.get("header", {})

    name_p = doc.add_paragraph()
    name_p.paragraph_format.space_after = Pt(2)
    name_run = name_p.add_run(header.get("full_name") or "Candidate Name")
    name_run.bold = True
    name_run.font.size = Pt(18)
    name_run.font.color.rgb = accent

    contact_parts = [
        header.get("email", ""),
        header.get("phone", ""),
        header.get("location", ""),
        header.get("linkedin_url", ""),
        header.get("github_url", ""),
    ]
    contact_line = "  |  ".join(p for p in contact_parts if p)
    if contact_line:
        cp = doc.add_paragraph()
        cp.paragraph_format.space_after = Pt(6)
        c_run = cp.add_run(contact_line)
        c_run.font.size = Pt(9.5)
        c_run.font.color.rgb = RGBColor(71, 85, 105)

    if content.get("summary"):
        _add_section_heading(doc, "Career Summary", accent)
        sp = doc.add_paragraph(content["summary"])
        sp.paragraph_format.space_after = Pt(4)
        for r in sp.runs:
            r.font.size = Pt(10)

    if content.get("skills_grouped") or content.get("skills"):
        _add_section_heading(doc, "Technical Skills", accent)
        grouped = content.get("skills_grouped") or {}
        if grouped:
            for cat, items in grouped.items():
                p = doc.add_paragraph()
                p.paragraph_format.space_after = Pt(2)
                cat_r = p.add_run(f"{cat}: ")
                cat_r.bold = True
                cat_r.font.size = Pt(10)
                val_r = p.add_run(", ".join(items))
                val_r.font.size = Pt(10)
        else:
            p = doc.add_paragraph(", ".join(content.get("skills", [])))
            for r in p.runs:
                r.font.size = Pt(10)

    if content.get("experience"):
        _add_section_heading(doc, "Experience & Internships", accent)
        for exp in content["experience"]:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            t = p.add_run(f"{exp.get('role', '')} — {exp.get('organization', '')}")
            t.bold = True
            t.font.size = Pt(10.5)
            if exp.get("duration"):
                d = p.add_run(f"  ({exp['duration']})")
                d.font.size = Pt(9.5)
                d.font.color.rgb = RGBColor(100, 116, 139)
            if exp.get("responsibilities"):
                bp = doc.add_paragraph(exp["responsibilities"], style="List Bullet")
                bp.paragraph_format.space_after = Pt(1)
                for r in bp.runs:
                    r.font.size = Pt(9.5)
            if exp.get("outcomes"):
                op = doc.add_paragraph(exp["outcomes"], style="List Bullet")
                op.paragraph_format.space_after = Pt(3)
                for r in op.runs:
                    r.font.size = Pt(9.5)

    if content.get("projects"):
        _add_section_heading(doc, "Projects", accent)
        for proj in content["projects"]:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            t = p.add_run(proj.get("title", "Project"))
            t.bold = True
            t.font.size = Pt(10.5)
            stack = proj.get("tech_stack") or []
            if stack:
                sr = p.add_run(f"  |  {', '.join(stack)}")
                sr.font.size = Pt(9.5)
                sr.font.color.rgb = RGBColor(71, 85, 105)
            if proj.get("description"):
                dp = doc.add_paragraph(proj["description"], style="List Bullet")
                dp.paragraph_format.space_after = Pt(1)
                for r in dp.runs:
                    r.font.size = Pt(9.5)
            if proj.get("outcomes"):
                op = doc.add_paragraph(proj["outcomes"], style="List Bullet")
                op.paragraph_format.space_after = Pt(3)
                for r in op.runs:
                    r.font.size = Pt(9.5)

    if content.get("education"):
        _add_section_heading(doc, "Education", accent)
        for ed in content["education"]:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            r1 = p.add_run(f"{ed.get('degree', '')} {ed.get('branch', '')}".strip())
            r1.bold = True
            r1.font.size = Pt(10)
            details = [ed.get("institution", ""), ed.get("end_year", ""), f"CGPA: {ed['cgpa']}" if ed.get("cgpa") else ""]
            r2 = p.add_run(" — " + " | ".join(d for d in details if d))
            r2.font.size = Pt(9.5)

    if content.get("certifications"):
        _add_section_heading(doc, "Certifications", accent)
        for cert in content["certifications"]:
            line = cert.get("course_name", "")
            if cert.get("provider"):
                line += f" — {cert['provider']}"
            if cert.get("completion_date"):
                line += f" ({cert['completion_date']})"
            cp = doc.add_paragraph(line, style="List Bullet")
            cp.paragraph_format.space_after = Pt(1)
            for r in cp.runs:
                r.font.size = Pt(9.5)

    if content.get("achievements"):
        _add_section_heading(doc, "Achievements & Activities", accent)
        for ach in content["achievements"]:
            ap = doc.add_paragraph(ach, style="List Bullet")
            ap.paragraph_format.space_after = Pt(1)
            for r in ap.runs:
                r.font.size = Pt(9.5)

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()
