"""5-Scan Explainable ATS Compatibility Engine (100% deterministic, zero paid APIs)."""

from collections import Counter
import math
import re
from typing import Any

from app.data.skills_catalog import extract_skills_from_text
from app.services.jd_analyzer import analyze_job_description
from app.services.parser_service import flatten_resume_to_text

STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "will", "have", "has", "had", "you", "your", "our", "into", "using", "used",
    "able", "about", "across", "work", "working", "team", "role", "looking", "build",
}

ACTION_VERBS = {
    "built", "engineered", "designed", "developed", "implemented", "deployed",
    "optimized", "reduced", "improved", "automated", "analyzed", "architected",
    "led", "created", "launched", "migrated", "integrated", "trained", "evaluated",
}


def _tokenize(text: str) -> list[str]:
    tokens = re.findall(r"[a-zA-Z0-9+#.]{2,}", text.lower())
    return [t for t in tokens if t not in STOP_WORDS]


def _cosine_tfidf_similarity(doc_a: str, doc_b: str) -> float:
    """Compute lightweight 2-document TF-IDF cosine similarity in [0.0, 1.0]."""
    toks_a = _tokenize(doc_a)
    toks_b = _tokenize(doc_b)
    if not toks_a or not toks_b:
        return 0.0
    tf_a = Counter(toks_a)
    tf_b = Counter(toks_b)
    vocab = set(tf_a) | set(tf_b)
    vec_a: list[float] = []
    vec_b: list[float] = []
    for term in vocab:
        df = (1 if term in tf_a else 0) + (1 if term in tf_b else 0)
        idf = math.log((2 + 1) / (df + 1)) + 1.0
        vec_a.append((tf_a[term] / len(toks_a)) * idf)
        vec_b.append((tf_b[term] / len(toks_b)) * idf)
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def _evidence_corpus(content: dict[str, Any]) -> str:
    """Text exclusively from Projects, Experience, and Certifications (excludes bare Skills list)."""
    chunks: list[str] = []
    for proj in content.get("projects", []):
        chunks.append(
            f"{proj.get('title', '')} {proj.get('description', '')} {proj.get('outcomes', '')} "
            + " ".join(proj.get("tech_stack", []))
        )
    for exp in content.get("experience", []):
        chunks.append(
            f"{exp.get('role', '')} {exp.get('organization', '')} "
            f"{exp.get('responsibilities', '')} {exp.get('outcomes', '')}"
        )
    for cert in content.get("certifications", []):
        chunks.append(f"{cert.get('course_name', '')} {cert.get('provider', '')}")
    return "\n".join(chunks)


def run_ats_scan(
    resume_content: dict[str, Any],
    template_id: str,
    jd_text: str | None = None,
    parsed_jd: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Run all 5 ATS scans and return scores, matched/missing/unverified skills, and findings."""
    resume_text = flatten_resume_to_text(resume_content)
    if not resume_text.strip() and resume_content.get("raw_text"):
        resume_text = resume_content["raw_text"]

    if parsed_jd is None and jd_text:
        parsed_jd = analyze_job_description(jd_text)

    findings: list[dict[str, str]] = []
    resume_skills = set(extract_skills_from_text(resume_text))
    for sk in resume_content.get("skills", []):
        resume_skills.add(sk)

    evidence_text = _evidence_corpus(resume_content)
    evidenced_skills = set(extract_skills_from_text(evidence_text))

    # 1. Keyword & Required Skills Scan (0-35)
    matched_skills: list[str] = []
    missing_skills: list[str] = []
    unverified_skills: list[str] = []

    if parsed_jd and (parsed_jd.get("must_have_skills") or parsed_jd.get("good_to_have_skills")):
        must_have = parsed_jd.get("must_have_skills", [])
        good_have = parsed_jd.get("good_to_have_skills", [])
        total_weight = 0.0
        matched_weight = 0.0
        for sk in must_have:
            total_weight += 2.0
            if sk in resume_skills:
                matched_weight += 2.0
                matched_skills.append(sk)
            else:
                missing_skills.append(sk)
        for sk in good_have:
            total_weight += 1.0
            if sk in resume_skills:
                matched_weight += 1.0
                matched_skills.append(sk)
            else:
                missing_skills.append(sk)
        keyword_score = round((matched_weight / total_weight) * 35.0, 1) if total_weight else 24.0
    else:
        # General ATS baseline when scanning without a JD
        matched_skills = sorted(resume_skills)
        keyword_score = min(35.0, round(len(resume_skills) * 3.8, 1))

    if missing_skills:
        findings.append(
            {
                "severity": "critical" if len(missing_skills) >= 3 else "warning",
                "category": "Keyword Match",
                "message": f"Missing {len(missing_skills)} JD skill(s): {', '.join(missing_skills[:6])}.",
                "recommendation": "Only add missing skills if you have real experience, or complete a quick project in the Learning Roadmap first.",
            }
        )

    # 2. Semantic Alignment Scan (0-25)
    if jd_text:
        sim = _cosine_tfidf_similarity(resume_text, jd_text)
        # Scale realistic TF-IDF overlap (usually 0.15-0.65) smoothly into [0, 25]
        semantic_score = round(min(25.0, sim * 45.0), 1)
    else:
        semantic_score = 18.0 if len(resume_text.split()) >= 150 else 10.0

    # 3. Evidence Verification Scan (0-20)
    target_skills_to_verify = matched_skills if matched_skills else list(resume_skills)
    if target_skills_to_verify:
        backed = [s for s in target_skills_to_verify if s in evidenced_skills]
        unverified_skills = [s for s in target_skills_to_verify if s not in evidenced_skills]
        evidence_score = round((len(backed) / len(target_skills_to_verify)) * 20.0, 1)
    else:
        evidence_score = 0.0

    if unverified_skills:
        findings.append(
            {
                "severity": "warning",
                "category": "Evidence Verification",
                "message": f"Skills listed without project/internship proof: {', '.join(unverified_skills[:5])}.",
                "recommendation": "Describe where you used these skills inside a Project or Internship bullet with measurable outcomes.",
            }
        )

    # 4. Formatting & Parseability Scan (0-10)
    format_score = 10.0
    header = resume_content.get("header", {})
    if not header.get("email"):
        format_score -= 2.5
        findings.append(
            {
                "severity": "critical",
                "category": "Formatting & Contact",
                "message": "Email address is missing or unparseable in the contact header.",
                "recommendation": "Place your email in plain text at the top of the resume.",
            }
        )
    if not header.get("phone"):
        format_score -= 1.0
        findings.append(
            {
                "severity": "warning",
                "category": "Formatting & Contact",
                "message": "Phone number not detected.",
                "recommendation": "Include a clean phone number for recruiter outreach.",
            }
        )
    word_count = len(resume_text.split())
    if word_count < 140:
        format_score -= 2.5
        findings.append(
            {
                "severity": "warning",
                "category": "Resume Density",
                "message": f"Resume text is sparse ({word_count} words).",
                "recommendation": "Expand project descriptions and outcomes toward 300–650 words for a crisp 1-page resume.",
            }
        )
    elif word_count > 1050:
        format_score -= 1.5
        findings.append(
            {
                "severity": "warning",
                "category": "Resume Length",
                "message": f"Resume is lengthy ({word_count} words) for an entry-level/early-career profile.",
                "recommendation": "Trim redundant bullets so key technical achievements stay on page 1.",
            }
        )
    if template_id == "creative-studio":
        format_score -= 2.0
        findings.append(
            {
                "severity": "warning",
                "category": "Template Compatibility",
                "message": "Multi-column / decorative layout may cause column-ordering errors in legacy ATS parsers.",
                "recommendation": "Switch to Classic ATS, Technical Pro, Analytics Focus, or Fresher First for formal portals.",
            }
        )
    for w in resume_content.get("parser_warnings", []):
        format_score -= 1.0
        findings.append(
            {
                "severity": "warning",
                "category": "Document Parsing",
                "message": w,
                "recommendation": "Export directly from ResuMatch AI using a single-column ATS template.",
            }
        )
    format_score = max(0.0, round(format_score, 1))

    # 5. Completeness & Quantifiable Impact Scan (0-10)
    completeness_score = 0.0
    if resume_content.get("summary") and len(resume_content["summary"].split()) >= 12:
        completeness_score += 2.0
    else:
        findings.append(
            {
                "severity": "info",
                "category": "Career Summary",
                "message": "Career summary is missing or too brief.",
                "recommendation": "Add a concise 2–3 line summary highlighting your target role, core stack, and strongest project.",
            }
        )
    if resume_content.get("education"):
        completeness_score += 2.0
    else:
        findings.append(
            {
                "severity": "warning",
                "category": "Education",
                "message": "Education section is incomplete.",
                "recommendation": "Include degree, institution, branch, graduation year, and CGPA (if strong).",
            }
        )
    if resume_content.get("projects") or resume_content.get("experience"):
        completeness_score += 2.0
    else:
        findings.append(
            {
                "severity": "critical",
                "category": "Projects & Experience",
                "message": "No projects or internship experience found.",
                "recommendation": "Add at least 2 practical projects with tech stack and outcomes.",
            }
        )

    # Check action verbs + numbers/metrics
    lower_tokens = set(re.findall(r"[a-z]+", resume_text.lower()))
    verb_hits = len(lower_tokens & ACTION_VERBS)
    metric_hits = len(re.findall(r"(\d+%|\$\d+|\d+x|\d+\+?\s*(users|ms|sec|records|rows|projects|models))", resume_text, re.I))
    if verb_hits >= 3:
        completeness_score += 2.0
    else:
        findings.append(
            {
                "severity": "info",
                "category": "Impact Writing",
                "message": "Few strong action verbs detected (e.g., Built, Engineered, Deployed, Optimized).",
                "recommendation": "Begin project and internship bullets with crisp action verbs.",
            }
        )
    if metric_hits >= 1:
        completeness_score += 2.0
    else:
        findings.append(
            {
                "severity": "warning",
                "category": "Measurable Outcomes",
                "message": "No quantifiable results (e.g., %, latency, dataset size, accuracy) detected.",
                "recommendation": "Quantify project impact—for example: 'Improved accuracy to 91%' or 'Processed 10,000+ rows'.",
            }
        )

    overall = round(
        min(100.0, keyword_score + semantic_score + evidence_score + format_score + completeness_score),
        1,
    )

    if not findings:
        findings.append(
            {
                "severity": "info",
                "category": "Overall Health",
                "message": "Strong alignment across skills, evidence, formatting, and measurable impact.",
                "recommendation": "Consider tailoring one final project bullet to the company's top priority before applying.",
            }
        )

    return {
        "overall_score": overall,
        "keyword_score": keyword_score,
        "semantic_score": semantic_score,
        "evidence_score": evidence_score,
        "format_score": format_score,
        "completeness_score": completeness_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "unverified_skills": unverified_skills,
        "findings": findings,
        "disclaimer": (
            "ATS Compatibility Estimate is an internal heuristic guidance score—not a prediction of an employer's proprietary ATS or hiring outcome."
        ),
    }
