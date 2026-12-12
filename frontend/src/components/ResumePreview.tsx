import React from "react";
import { AlertTriangle } from "lucide-react";
import type { ResumeContent } from "../types";

interface ResumePreviewProps {
  content: ResumeContent;
  templateId: string;
}

const TEMPLATE_STYLES: Record<
  string,
  { accentText: string; borderAccent: string; pillBg: string; headerBar: string }
> = {
  "classic-ats": {
    accentText: "text-slate-900",
    borderAccent: "border-slate-800",
    pillBg: "bg-slate-100 text-slate-800",
    headerBar: "border-b-2 border-slate-900 pb-3",
  },
  "technical-pro": {
    accentText: "text-indigo-700",
    borderAccent: "border-indigo-600",
    pillBg: "bg-indigo-50 text-indigo-700 border border-indigo-100",
    headerBar: "border-b-2 border-indigo-600 pb-3",
  },
  "analytics-focus": {
    accentText: "text-sky-700",
    borderAccent: "border-sky-600",
    pillBg: "bg-sky-50 text-sky-700 border border-sky-100",
    headerBar: "border-b-2 border-sky-600 pb-3",
  },
  "fresher-first": {
    accentText: "text-emerald-700",
    borderAccent: "border-emerald-600",
    pillBg: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    headerBar: "border-b-2 border-emerald-600 pb-3",
  },
  "creative-studio": {
    accentText: "text-violet-700",
    borderAccent: "border-violet-600",
    pillBg: "bg-violet-50 text-violet-700 border border-violet-100",
    headerBar: "border-b-2 border-violet-600 pb-3",
  },
};

export const ResumePreview: React.FC<ResumePreviewProps> = ({ content, templateId }) => {
  const st = TEMPLATE_STYLES[templateId] || TEMPLATE_STYLES["classic-ats"];
  const header = content.header || { full_name: "Student Candidate", email: "" };
  const contactItems = [
    header.email,
    header.phone,
    header.location,
    header.linkedin_url,
    header.github_url,
    header.portfolio_url,
  ].filter(Boolean);

  const groupedSkills = content.skills_grouped || {};
  const isFresherFirst = templateId === "fresher-first";
  const isCreative = templateId === "creative-studio";

  const renderEducation = () =>
    content.education?.length > 0 && (
      <section className="mt-4">
        <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
          Education
        </h3>
        <div className="mt-2 space-y-1.5">
          {content.education.map((ed, idx) => (
            <div key={idx} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-900">
                  {ed.degree}
                  {ed.branch ? ` — ${ed.branch}` : ""}
                </span>
                <span className="text-slate-600"> | {ed.institution}</span>
              </div>
              <div className="text-slate-500">
                {[ed.start_year && ed.end_year ? `${ed.start_year}–${ed.end_year}` : ed.end_year, ed.cgpa ? `CGPA: ${ed.cgpa}` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
          ))}
        </div>
      </section>
    );

  const renderProjects = () =>
    content.projects?.length > 0 && (
      <section className="mt-4">
        <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
          Projects
        </h3>
        <div className="mt-2 space-y-2.5">
          {content.projects.map((proj, idx) => (
            <div key={idx} className="text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold text-slate-900">{proj.title}</span>
                {proj.tech_stack?.length > 0 && (
                  <span className="font-mono text-[11px] text-slate-500">
                    {proj.tech_stack.join(" · ")}
                  </span>
                )}
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                {proj.description && <li>{proj.description}</li>}
                {proj.outcomes && <li className="font-medium text-slate-800">{proj.outcomes}</li>}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );

  const renderExperience = () =>
    content.experience?.length > 0 && (
      <section className="mt-4">
        <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
          Experience & Internships
        </h3>
        <div className="mt-2 space-y-2.5">
          {content.experience.map((exp, idx) => (
            <div key={idx} className="text-xs">
              <div className="flex justify-between">
                <span className="font-bold text-slate-900">
                  {exp.role} — {exp.organization}
                </span>
                {exp.duration && <span className="text-slate-500">{exp.duration}</span>}
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                {exp.responsibilities && <li>{exp.responsibilities}</li>}
                {exp.outcomes && <li>{exp.outcomes}</li>}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );

  return (
    <div>
      {isCreative && (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">ATS Compatibility Warning:</span> Creative Studio uses a
            two-column visual layout. Prefer <strong>Classic ATS</strong>, <strong>Technical Pro</strong>,
            or <strong>Fresher First</strong> when submitting to automated job portals.
          </div>
        </div>
      )}

      <div
        id="printable-resume"
        className="mx-auto w-full rounded-lg border border-slate-200 bg-white p-7 text-slate-900 shadow-lg"
      >
        {/* Header */}
        <header className={st.headerBar}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className={`font-display text-2xl font-extrabold tracking-tight ${st.accentText}`}>
              {header.full_name || "Your Name"}
            </h1>
            {content.target_role && (
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {content.target_role}
              </span>
            )}
          </div>
          {contactItems.length > 0 && (
            <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
              {contactItems.map((item, i) => (
                <span key={i}>{item}</span>
              ))}
            </p>
          )}
        </header>

        <div className={isCreative ? "mt-4 grid grid-cols-1 gap-5 md:grid-cols-3" : ""}>
          {isCreative && (
            <aside className="rounded-lg bg-violet-50/70 p-4 md:col-span-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-700">Skills</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {(content.skills || []).map((sk, idx) => (
                  <span key={idx} className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-violet-800 shadow-sm">
                    {sk}
                  </span>
                ))}
              </div>
              {content.certifications?.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-violet-700">
                    Certifications
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-700">
                    {content.certifications.map((c, idx) => (
                      <li key={idx}>
                        <div className="font-semibold">{c.course_name}</div>
                        <div className="text-slate-500">{c.provider}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          )}

          <div className={isCreative ? "md:col-span-2" : ""}>
            {content.summary && (
              <section className="mt-3">
                <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
                  Career Summary
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{content.summary}</p>
              </section>
            )}

            {isFresherFirst && renderEducation()}

            {!isCreative && (content.skills?.length > 0 || Object.keys(groupedSkills).length > 0) && (
              <section className="mt-4">
                <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
                  Technical Skills
                </h3>
                {Object.keys(groupedSkills).length > 0 ? (
                  <div className="mt-2 space-y-1 text-xs">
                    {Object.entries(groupedSkills).map(([cat, list]) => (
                      <div key={cat}>
                        <span className="font-semibold text-slate-800">{cat}: </span>
                        <span className="text-slate-700">{list.join(", ")}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {content.skills.map((sk, idx) => (
                      <span key={idx} className={`rounded px-2 py-0.5 text-[11px] font-medium ${st.pillBg}`}>
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {isFresherFirst ? (
              <>
                {renderProjects()}
                {renderExperience()}
              </>
            ) : (
              <>
                {renderExperience()}
                {renderProjects()}
                {renderEducation()}
              </>
            )}

            {!isCreative && content.certifications?.length > 0 && (
              <section className="mt-4">
                <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
                  Certifications
                </h3>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                  {content.certifications.map((c, idx) => (
                    <li key={idx}>
                      <span className="font-medium text-slate-900">{c.course_name}</span>
                      {c.provider ? ` — ${c.provider}` : ""}
                      {c.completion_date ? ` (${c.completion_date})` : ""}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {content.achievements && content.achievements.length > 0 && (
              <section className="mt-4">
                <h3 className={`border-b ${st.borderAccent} pb-0.5 text-xs font-bold uppercase tracking-wider ${st.accentText}`}>
                  Achievements & Activities
                </h3>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                  {content.achievements.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
