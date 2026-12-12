export function ResumePreview({ resume, onTemplateChange }) {
  const info = resume.personalInfo || {};
  const templateClass = `resume-sheet template-${resume.template || 'modern'}`;

  const contactItems = [
    info.email,
    info.phone,
    info.location,
    info.linkedin,
    info.github,
    info.portfolio
  ].filter((item) => item && item.trim());

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="preview-wrapper">
      <div className="preview-toolbar no-print">
        <div className="template-switcher">
          <span>Template:</span>
          {['modern', 'classic', 'compact'].map((tpl) => (
            <button
              key={tpl}
              type="button"
              className={resume.template === tpl ? 'chip-btn active' : 'chip-btn'}
              onClick={() => onTemplateChange(tpl)}
            >
              {tpl.charAt(0).toUpperCase() + tpl.slice(1)}
            </button>
          ))}
        </div>
        <button type="button" className="btn primary small" onClick={handlePrint}>
          Download / Print PDF
        </button>
      </div>

      <article className={templateClass}>
        <header className="sheet-header">
          <h1>{info.fullName || 'Your Full Name'}</h1>
          <p className="sheet-contact">
            {contactItems.length > 0 ? contactItems.join('  •  ') : 'email@example.com • +91-0000000000 • github.com/username'}
          </p>
        </header>

        {resume.summary?.trim() && (
          <section className="sheet-section">
            <h2>Summary</h2>
            <p>{resume.summary}</p>
          </section>
        )}

        {resume.skills?.length > 0 && (
          <section className="sheet-section">
            <h2>Technical Skills</h2>
            <p>{resume.skills.join(' · ')}</p>
          </section>
        )}

        {resume.experience?.some((ex) => ex.company || ex.role || ex.highlights) && (
          <section className="sheet-section">
            <h2>Experience</h2>
            {resume.experience
              .filter((ex) => ex.company || ex.role || ex.highlights)
              .map((ex, idx) => (
                <div key={idx} className="sheet-item">
                  <div className="sheet-item-head">
                    <strong>{ex.role || 'Role'}</strong>
                    <span>{ex.duration}</span>
                  </div>
                  <div className="sheet-sub">{ex.company}</div>
                  {ex.highlights && <p>{ex.highlights}</p>}
                </div>
              ))}
          </section>
        )}

        {resume.projects?.some((p) => p.title || p.description) && (
          <section className="sheet-section">
            <h2>Projects</h2>
            {resume.projects
              .filter((p) => p.title || p.description)
              .map((p, idx) => (
                <div key={idx} className="sheet-item">
                  <div className="sheet-item-head">
                    <strong>{p.title || 'Project'}</strong>
                    <span>{p.link}</span>
                  </div>
                  {p.techStack && <div className="sheet-sub">Stack: {p.techStack}</div>}
                  {p.description && <p>{p.description}</p>}
                </div>
              ))}
          </section>
        )}

        {resume.education?.some((ed) => ed.institution || ed.degree) && (
          <section className="sheet-section">
            <h2>Education</h2>
            {resume.education
              .filter((ed) => ed.institution || ed.degree)
              .map((ed, idx) => (
                <div key={idx} className="sheet-item">
                  <div className="sheet-item-head">
                    <strong>{ed.degree || 'Degree'}</strong>
                    <span>{ed.year}</span>
                  </div>
                  <div className="sheet-sub">
                    {ed.institution}
                    {ed.gpa ? ` — ${ed.gpa}` : ''}
                  </div>
                </div>
              ))}
          </section>
        )}
      </article>
    </div>
  );
}
