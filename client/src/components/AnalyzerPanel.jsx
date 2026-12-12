import { useEffect, useState } from 'react';
import { analysisApi, getErrorMessage } from '../services/api';

const SAMPLE_JD = `Software Developer Intern (Full-Stack MERN)
Required Skills: JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, REST API, Git, Docker, Vitest, CI/CD.
Responsibilities: Build responsive React interfaces, develop Express APIs with MongoDB persistence, write automated tests, and collaborate via Git.`;

export function AnalyzerPanel({ resumes, activeResume, onAnalysisComplete }) {
  const [selectedId, setSelectedId] = useState(activeResume?._id || 'draft');
  const [jobTitle, setJobTitle] = useState('Software Developer Intern');
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeResume?._id) {
      setSelectedId(activeResume._id);
    } else {
      setSelectedId('draft');
    }
  }, [activeResume?._id]);

  const buildPayload = () => {
    if (selectedId !== 'draft') {
      return { resumeId: selectedId };
    }
    return { resume: activeResume };
  };

  const handleRunAts = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await analysisApi.analyzeAts(buildPayload());
      setResult({ mode: 'ats', ...data });
      onAnalysisComplete?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRunMatch = async (e) => {
    e.preventDefault();
    setError('');
    if (jobDescription.trim().length < 20) {
      setError('Paste at least 20 characters of a job description to run matching.');
      return;
    }
    setLoading(true);
    try {
      const data = await analysisApi.matchJob({
        ...buildPayload(),
        jobTitle,
        jobDescription
      });
      setResult({ mode: 'job-match', ...data });
      onAnalysisComplete?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="analyzer-grid">
      <section className="card stack">
        <div className="card-header">
          <div>
            <h2>ATS Analyzer &amp; Job Matcher</h2>
            <p className="muted small">
              Rule-based readiness &amp; keyword overlap check (advisory estimate, not a guarantee of employer ATS outcomes).
            </p>
          </div>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => setJobDescription(SAMPLE_JD)}
          >
            Load Sample JD
          </button>
        </div>

        {error && <div className="alert error">{error}</div>}

        <label className="field">
          <span>Target Resume</span>
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            <option value="draft">
              Current Builder Draft ({activeResume?.title || 'Untitled'})
            </option>
            {resumes.map((r) => (
              <option key={r._id} value={r._id}>
                {r.title} ({r.personalInfo?.fullName || 'Saved'})
              </option>
            ))}
          </select>
        </label>

        <div className="actions-row">
          <button type="button" className="btn secondary" onClick={handleRunAts} disabled={loading}>
            {loading ? 'Analyzing...' : 'Run ATS Readiness Check'}
          </button>
        </div>

        <hr className="divider" />

        <form onSubmit={handleRunMatch} className="stack">
          <label className="field">
            <span>Target Job Title</span>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Full-Stack Intern"
            />
          </label>

          <label className="field">
            <span>Paste Job Description *</span>
            <textarea
              rows={7}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste required skills, tools, and responsibilities from the job posting..."
            />
          </label>

          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? 'Matching...' : 'Match Resume Against Job Description'}
          </button>
        </form>
      </section>

      <section className="card stack">
        <h2>Analysis Report</h2>
        {!result ? (
          <div className="empty-box">
            <p>Run an ATS check or paste a Job Description on the left to inspect scores, missing skills, and tailored improvements.</p>
          </div>
        ) : (
          <div className="stack">
            <div className="stats-grid two">
              <div className="stat-card">
                <span className="stat-label">ATS Readiness Score</span>
                <strong className="stat-value">{result.atsScore}/100</strong>
              </div>
              {result.mode === 'job-match' && (
                <div className="stat-card">
                  <span className="stat-label">Keyword Match</span>
                  <strong className="stat-value">{result.matchPercentage}%</strong>
                </div>
              )}
            </div>

            {result.breakdown && (
              <div className="section-box stack-sm">
                <h3>Section Score Breakdown</h3>
                <div className="breakdown-row">
                  <span>Contact Info (max 20)</span>
                  <strong>{result.breakdown.contact}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Summary (max 15)</span>
                  <strong>{result.breakdown.summary}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Skills (max 20)</span>
                  <strong>{result.breakdown.skills}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Projects &amp; Impact (max 30)</span>
                  <strong>{result.breakdown.impact}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Education (max 15)</span>
                  <strong>{result.breakdown.education}</strong>
                </div>
              </div>
            )}

            {result.mode === 'job-match' && (
              <>
                <div>
                  <h3>Matched Skills ({result.matchedSkills.length})</h3>
                  <div className="chips-wrap">
                    {result.matchedSkills.length > 0 ? (
                      result.matchedSkills.map((skill) => (
                        <span key={skill} className="chip good">
                          ✓ {skill}
                        </span>
                      ))
                    ) : (
                      <span className="muted small">No matching skills detected yet.</span>
                    )}
                  </div>
                </div>

                <div>
                  <h3>Missing Skills ({result.missingSkills.length})</h3>
                  <div className="chips-wrap">
                    {result.missingSkills.length > 0 ? (
                      result.missingSkills.map((skill) => (
                        <span key={skill} className="chip warn">
                          ! {skill}
                        </span>
                      ))
                    ) : (
                      <span className="muted small">None — all detected JD skills are covered!</span>
                    )}
                  </div>
                </div>
              </>
            )}

            <div>
              <h3>Actionable Recommendations</h3>
              <ul className="rec-list">
                {result.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>

            {result.learningRecommendations?.length > 0 && (
              <div>
                <h3>Suggested Learning Resources</h3>
                <ul className="rec-list">
                  {result.learningRecommendations.map((item) => (
                    <li key={item.skill}>
                      <strong>{item.skill}:</strong> {item.resource}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
