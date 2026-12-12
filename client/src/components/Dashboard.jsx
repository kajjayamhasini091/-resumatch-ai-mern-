export function Dashboard({
  resumes,
  history,
  loading,
  onNewResume,
  onEditResume,
  onDeleteResume,
  onAnalyzeResume
}) {
  const latestAts = history.find((item) => typeof item.atsScore === 'number');
  const latestMatch = history.find((item) => item.analysisType === 'job-match');

  return (
    <div className="stack-lg">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Saved Resumes</span>
          <strong className="stat-value">{resumes.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Analyses Run</span>
          <strong className="stat-value">{history.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Latest ATS Score</span>
          <strong className="stat-value">
            {latestAts ? `${latestAts.atsScore}%` : '—'}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Latest JD Match</span>
          <strong className="stat-value">
            {latestMatch && latestMatch.matchPercentage !== null
              ? `${latestMatch.matchPercentage}%`
              : '—'}
          </strong>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Your Saved Resumes</h2>
            <p className="muted">Create, edit, export as PDF, or analyze against a job description.</p>
          </div>
          <button type="button" className="btn primary" onClick={onNewResume}>
            + New Resume
          </button>
        </div>

        {loading ? (
          <p className="muted">Loading resumes...</p>
        ) : resumes.length === 0 ? (
          <div className="empty-box">
            <p>No resumes saved yet. Start your first ATS-ready resume in seconds.</p>
            <button type="button" className="btn secondary" onClick={onNewResume}>
              Build First Resume
            </button>
          </div>
        ) : (
          <div className="cards-grid">
            {resumes.map((resume) => (
              <div key={resume._id} className="item-card">
                <div className="item-top">
                  <h3>{resume.title}</h3>
                  <span className="chip">{resume.template}</span>
                </div>
                <p className="muted small">
                  {resume.personalInfo?.fullName || 'Unnamed'} · {resume.skills?.length || 0} skills ·{' '}
                  Updated {new Date(resume.updatedAt).toLocaleDateString()}
                </p>
                <div className="actions-row">
                  <button
                    type="button"
                    className="btn secondary small"
                    onClick={() => onEditResume(resume)}
                  >
                    Edit &amp; Preview
                  </button>
                  <button
                    type="button"
                    className="btn primary small"
                    onClick={() => onAnalyzeResume(resume)}
                  >
                    Analyze / Match
                  </button>
                  <button
                    type="button"
                    className="btn danger small"
                    onClick={() => onDeleteResume(resume._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Recent Analysis &amp; Job Match History</h2>
            <p className="muted">Persisted in MongoDB so you can track improvement over time.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="muted">No analyses recorded yet. Run an ATS check or Job Match to see history here.</p>
        ) : (
          <div className="history-list">
            {history.map((entry) => (
              <div key={entry._id} className="history-row">
                <div>
                  <strong>
                    {entry.analysisType === 'job-match'
                      ? `JD Match: ${entry.jobTitle || 'Target Role'}`
                      : 'ATS Readiness Check'}
                  </strong>
                  <div className="muted small">
                    Resume: {entry.resumeTitle} · {new Date(entry.createdAt).toLocaleString()}
                  </div>
                  {entry.missingSkills?.length > 0 && (
                    <div className="muted small">
                      Missing: {entry.missingSkills.join(', ')}
                    </div>
                  )}
                </div>
                <div className="score-badges">
                  <span className="chip">ATS {entry.atsScore}%</span>
                  {entry.matchPercentage !== null && entry.matchPercentage !== undefined && (
                    <span className="chip accent">Match {entry.matchPercentage}%</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
