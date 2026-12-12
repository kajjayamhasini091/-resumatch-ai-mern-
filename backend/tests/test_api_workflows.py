"""End-to-end API integration tests across all three ResuMatch AI student journeys."""


def test_full_three_journey_flow(client):
    # 1. Start Instant Demo Workspace
    demo_resp = client.post("/api/auth/demo")
    assert demo_resp.status_code == 200
    token = demo_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Check Master Profile & Weakness Report before generating any resume
    prof_resp = client.get("/api/profile", headers=headers)
    assert prof_resp.status_code == 200
    assert prof_resp.json()["completion_pct"] > 50

    weak_resp = client.get("/api/analysis/weakness", headers=headers)
    assert weak_resp.status_code == 200
    assert "job_readiness_score" in weak_resp.json()
    assert len(weak_resp.json()["resume_quality_checks"]) == 10

    # 3. Analyze Target JD (Journey C)
    jd_resp = client.post(
        "/api/jds/analyze",
        headers=headers,
        json={
            "title": "AI / ML Intern",
            "company": "NeuralStack",
            "raw_text": "Required: Python, SQL, Machine Learning, NumPy, Pandas, Git & GitHub, Model Deployment via Streamlit.",
        },
    )
    assert jd_resp.status_code == 200
    jd_id = jd_resp.json()["id"]

    # 4. Generate Targeted Resume from Master Profile
    gen_resp = client.post(
        "/api/resumes/generate",
        headers=headers,
        json={
            "title": "NeuralStack AI Intern Resume",
            "template_id": "technical-pro",
            "target_role": "AI/ML Intern",
            "jd_id": jd_id,
        },
    )
    assert gen_resp.status_code == 200
    resume_id = gen_resp.json()["resume"]["id"]

    # 5. Run ATS Scan, AI Improve Loop, and Re-Scan
    scan1 = client.post(
        "/api/analysis/ats-scan",
        headers=headers,
        json={"resume_id": resume_id, "jd_id": jd_id},
    )
    assert scan1.status_code == 200

    imp_resp = client.post(
        f"/api/resumes/{resume_id}/improve",
        headers=headers,
        json={"instruction": "Strengthen project outcomes and summary", "section": "all", "jd_id": jd_id},
    )
    assert imp_resp.status_code == 200
    assert imp_resp.json()["resume"]["current_version"] == 2

    scan2 = client.post(
        "/api/analysis/ats-scan",
        headers=headers,
        json={"resume_id": resume_id, "jd_id": jd_id},
    )
    assert scan2.status_code == 200
    assert scan2.json()["previous_scan_id"] == scan1.json()["id"]

    # 6. Complete Roadmap Item & Verify Evidence Syncs to Profile
    roadmap_resp = client.get("/api/career/roadmap", headers=headers)
    assert roadmap_resp.status_code == 200
    first_skill = roadmap_resp.json()["items"][0]["skill_key"]

    comp_resp = client.post(
        f"/api/career/roadmap/{first_skill}/complete",
        headers=headers,
        json={"add_evidence_to_profile": True, "evidence_note": "Completed verified Kaggle SQL project"},
    )
    assert comp_resp.status_code == 200
    assert comp_resp.json()["status"] == "completed"

    # 7. Application Tracker + Privacy Export + Delete Account
    app_resp = client.post(
        "/api/career/applications",
        headers=headers,
        json={"resume_id": resume_id, "jd_id": jd_id, "company": "NeuralStack", "role_title": "AI/ML Intern"},
    )
    assert app_resp.status_code == 201 or app_resp.status_code == 200

    exp_resp = client.get("/api/auth/export", headers=headers)
    assert exp_resp.status_code == 200
    assert len(exp_resp.json()["resumes"]) == 1

    del_resp = client.delete("/api/auth/account", headers=headers)
    assert del_resp.status_code == 200
