import { createSampleResume, formatSkillsInput, parseSkillsInput } from '../utils/resumeHelpers';

export function ResumeForm({
  resume,
  onChange,
  onSave,
  onAnalyzeCurrent,
  saving,
  error,
  statusMsg
}) {
  const updatePersonal = (field, value) => {
    onChange({
      ...resume,
      personalInfo: { ...resume.personalInfo, [field]: value }
    });
  };

  const updateArrayItem = (section, idx, field, value) => {
    const nextList = resume[section].map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    onChange({ ...resume, [section]: nextList });
  };

  const addArrayItem = (section, blankItem) => {
    onChange({ ...resume, [section]: [...resume[section], blankItem] });
  };

  const removeArrayItem = (section, idx) => {
    const nextList = resume[section].filter((_, i) => i !== idx);
    onChange({ ...resume, [section]: nextList.length ? nextList : resume[section] });
  };

  const handleLoadSample = () => {
    const sample = createSampleResume();
    onChange(resume._id ? { ...sample, _id: resume._id } : sample);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="card stack">
      <div className="card-header">
        <div>
          <h2>{resume._id ? 'Edit Resume' : 'Build New Resume'}</h2>
          <p className="muted small">Changes update the live preview immediately.</p>
        </div>
        <button type="button" className="btn secondary small" onClick={handleLoadSample}>
          Load Sample Student Resume
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}
      {statusMsg && <div className="alert success">{statusMsg}</div>}

      <label className="field">
        <span>Resume Title *</span>
        <input
          type="text"
          placeholder="e.g. Software Developer Intern Resume"
          value={resume.title || ''}
          onChange={(e) => onChange({ ...resume, title: e.target.value })}
          required
        />
      </label>

      <div className="section-box">
        <h3>Personal Information</h3>
        <div className="two-col">
          <label className="field">
            <span>Full Name *</span>
            <input
              type="text"
              value={resume.personalInfo?.fullName || ''}
              onChange={(e) => updatePersonal('fullName', e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={resume.personalInfo?.email || ''}
              onChange={(e) => updatePersonal('email', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Phone</span>
            <input
              type="text"
              value={resume.personalInfo?.phone || ''}
              onChange={(e) => updatePersonal('phone', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Location</span>
            <input
              type="text"
              value={resume.personalInfo?.location || ''}
              onChange={(e) => updatePersonal('location', e.target.value)}
            />
          </label>
          <label className="field">
            <span>LinkedIn</span>
            <input
              type="text"
              placeholder="linkedin.com/in/..."
              value={resume.personalInfo?.linkedin || ''}
              onChange={(e) => updatePersonal('linkedin', e.target.value)}
            />
          </label>
          <label className="field">
            <span>GitHub</span>
            <input
              type="text"
              placeholder="github.com/..."
              value={resume.personalInfo?.github || ''}
              onChange={(e) => updatePersonal('github', e.target.value)}
            />
          </label>
        </div>
      </div>

      <label className="field">
        <span>Professional Summary</span>
        <textarea
          rows={3}
          placeholder="2-3 sentences describing your stack, projects, and internship goals..."
          value={resume.summary || ''}
          onChange={(e) => onChange({ ...resume, summary: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Skills (comma-separated)</span>
        <input
          type="text"
          placeholder="JavaScript, React, Node.js, Express.js, MongoDB, Git"
          value={formatSkillsInput(resume.skills)}
          onChange={(e) => onChange({ ...resume, skills: parseSkillsInput(e.target.value) })}
        />
      </label>

      <div className="section-box stack">
        <div className="section-head">
          <h3>Education</h3>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => addArrayItem('education', { institution: '', degree: '', year: '', gpa: '' })}
          >
            + Add Education
          </button>
        </div>
        {(resume.education || []).map((ed, idx) => (
          <div key={idx} className="sub-card">
            <div className="two-col">
              <input
                type="text"
                placeholder="Institution"
                value={ed.institution}
                onChange={(e) => updateArrayItem('education', idx, 'institution', e.target.value)}
              />
              <input
                type="text"
                placeholder="Degree (e.g. B.Tech CSE)"
                value={ed.degree}
                onChange={(e) => updateArrayItem('education', idx, 'degree', e.target.value)}
              />
              <input
                type="text"
                placeholder="Year (e.g. 2023 - 2027)"
                value={ed.year}
                onChange={(e) => updateArrayItem('education', idx, 'year', e.target.value)}
              />
              <input
                type="text"
                placeholder="GPA / Percentage"
                value={ed.gpa}
                onChange={(e) => updateArrayItem('education', idx, 'gpa', e.target.value)}
              />
            </div>
            {resume.education.length > 1 && (
              <button
                type="button"
                className="link-danger"
                onClick={() => removeArrayItem('education', idx)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="section-box stack">
        <div className="section-head">
          <h3>Projects</h3>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => addArrayItem('projects', { title: '', techStack: '', description: '', link: '' })}
          >
            + Add Project
          </button>
        </div>
        {(resume.projects || []).map((proj, idx) => (
          <div key={idx} className="sub-card stack-sm">
            <div className="two-col">
              <input
                type="text"
                placeholder="Project Title"
                value={proj.title}
                onChange={(e) => updateArrayItem('projects', idx, 'title', e.target.value)}
              />
              <input
                type="text"
                placeholder="Tech Stack (e.g. React, Node.js, MongoDB)"
                value={proj.techStack}
                onChange={(e) => updateArrayItem('projects', idx, 'techStack', e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="GitHub / Live Link"
              value={proj.link}
              onChange={(e) => updateArrayItem('projects', idx, 'link', e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Describe what you built, tested, and quantified impact..."
              value={proj.description}
              onChange={(e) => updateArrayItem('projects', idx, 'description', e.target.value)}
            />
            {resume.projects.length > 1 && (
              <button
                type="button"
                className="link-danger"
                onClick={() => removeArrayItem('projects', idx)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="section-box stack">
        <div className="section-head">
          <h3>Experience / Internships</h3>
          <button
            type="button"
            className="btn secondary small"
            onClick={() => addArrayItem('experience', { company: '', role: '', duration: '', highlights: '' })}
          >
            + Add Experience
          </button>
        </div>
        {(resume.experience || []).map((exp, idx) => (
          <div key={idx} className="sub-card stack-sm">
            <div className="two-col">
              <input
                type="text"
                placeholder="Company / Organization"
                value={exp.company}
                onChange={(e) => updateArrayItem('experience', idx, 'company', e.target.value)}
              />
              <input
                type="text"
                placeholder="Role"
                value={exp.role}
                onChange={(e) => updateArrayItem('experience', idx, 'role', e.target.value)}
              />
            </div>
            <input
              type="text"
              placeholder="Duration (e.g. May 2025 - Jul 2025)"
              value={exp.duration}
              onChange={(e) => updateArrayItem('experience', idx, 'duration', e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Key achievements & metrics..."
              value={exp.highlights}
              onChange={(e) => updateArrayItem('experience', idx, 'highlights', e.target.value)}
            />
            {resume.experience.length > 1 && (
              <button
                type="button"
                className="link-danger"
                onClick={() => removeArrayItem('experience', idx)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="actions-row">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving...' : resume._id ? 'Update Resume in MongoDB' : 'Save Resume to MongoDB'}
        </button>
        <button type="button" className="btn secondary" onClick={onAnalyzeCurrent}>
          Analyze This Resume →
        </button>
      </div>
    </form>
  );
}
