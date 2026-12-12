"""Tests for DOCX export generation and round-trip resume upload parsing."""

from app.services.export_service import generate_docx_bytes
from app.services.parser_service import extract_text_from_bytes, parse_resume_text


def test_docx_export_and_parser_round_trip():
    sample_content = {
        "header": {
            "full_name": "Priya Nair",
            "email": "priya.nair@example.com",
            "phone": "+91-9123456789",
            "linkedin_url": "linkedin.com/in/priyanair",
            "github_url": "github.com/priyanair",
        },
        "summary": "Final-year Data Analytics student experienced in SQL, Python, and Pandas visualization.",
        "skills": ["Python", "SQL", "Pandas", "Data Visualization"],
        "skills_grouped": {"Languages": ["Python"], "Databases": ["SQL"], "Data & ML": ["Pandas", "Data Visualization"]},
        "projects": [
            {
                "title": "Retail Sales Forecasting",
                "description": "Engineered time-series sales pipelines using Python and SQL",
                "tech_stack": ["Python", "SQL", "Pandas"],
                "outcomes": "Reduced inventory stockouts by 18%",
            }
        ],
        "education": [
            {"degree": "B.Sc. Computer Science", "institution": "State University", "cgpa": "8.9", "end_year": "2026"}
        ],
    }

    docx_bytes = generate_docx_bytes(sample_content, "analytics-focus")
    assert len(docx_bytes) > 1000

    extracted_text, warnings = extract_text_from_bytes("priya_resume.docx", docx_bytes)
    assert "Priya Nair" in extracted_text
    assert "priya.nair@example.com" in extracted_text
    assert warnings == []

    parsed = parse_resume_text(extracted_text, warnings)
    assert parsed["header"]["email"] == "priya.nair@example.com"
    assert "Python" in parsed["skills"]
    assert "SQL" in parsed["skills"]
