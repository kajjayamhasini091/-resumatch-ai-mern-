"""Authorized Public GitHub Repository Importer using GitHub REST API v3."""

from typing import Any

import httpx

from app.data.skills_catalog import extract_skills_from_text, normalize_skill


def fetch_github_projects(username: str, max_repos: int = 4) -> list[dict[str, Any]]:
    """Fetch public non-fork repositories for an authorized GitHub username."""
    clean_user = username.strip().lstrip("@").split("/")[-1]
    url = f"https://api.github.com/users/{clean_user}/repos"
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "ResuMatch-AI"}

    resp = httpx.get(
        url,
        params={"sort": "updated", "per_page": max(10, max_repos * 2)},
        headers=headers,
        timeout=10.0,
    )
    if resp.status_code == 404:
        raise ValueError(f"GitHub user '{clean_user}' not found.")
    if resp.status_code == 403:
        raise ValueError("GitHub public API rate limit reached; try again shortly or add projects manually.")
    resp.raise_for_status()

    repos = [r for r in resp.json() if not r.get("fork")]
    repos.sort(key=lambda r: (r.get("stargazers_count", 0), r.get("updated_at", "")), reverse=True)

    projects: list[dict[str, Any]] = []
    for repo in repos[:max_repos]:
        desc = repo.get("description") or f"Open-source repository '{repo.get('name', '')}'."
        lang = repo.get("language")
        topics = repo.get("topics") or []
        detected = extract_skills_from_text(f"{desc} {' '.join(topics)} {lang or ''}")
        if lang:
            norm_lang = normalize_skill(lang)
            if norm_lang not in detected:
                detected.insert(0, norm_lang)

        stars = repo.get("stargazers_count", 0)
        outcomes = (
            f"Published on GitHub with {stars} star(s) and documentation."
            if stars > 0
            else "Published modular source code on GitHub."
        )
        projects.append(
            {
                "title": (repo.get("name") or "GitHub Project").replace("-", " ").replace("_", " ").title(),
                "description": desc,
                "tech_stack": detected[:6],
                "outcomes": outcomes,
                "repo_url": repo.get("html_url") or "",
                "demo_url": repo.get("homepage") or "",
            }
        )
    return projects
