// Canonical skill catalog mapped to lowercase aliases for accurate matching.
const SKILL_CATALOG = {
  JavaScript: ['javascript', 'js', 'es6'],
  TypeScript: ['typescript', 'ts'],
  Python: ['python'],
  Java: ['java'],
  'C++': ['c++', 'cpp'],
  React: ['react', 'reactjs', 'react.js'],
  'Node.js': ['node.js', 'nodejs', 'node'],
  'Express.js': ['express.js', 'expressjs', 'express'],
  MongoDB: ['mongodb', 'mongo', 'mongoose'],
  SQL: ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite'],
  HTML: ['html', 'html5'],
  CSS: ['css', 'css3', 'tailwind', 'tailwindcss'],
  'REST API': ['rest api', 'restful', 'rest apis', 'api'],
  GraphQL: ['graphql'],
  Git: ['git', 'github', 'gitlab'],
  Docker: ['docker', 'containers'],
  Kubernetes: ['kubernetes', 'k8s'],
  AWS: ['aws', 'amazon web services'],
  Linux: ['linux', 'ubuntu'],
  'CI/CD': ['ci/cd', 'github actions', 'jenkins'],
  Jest: ['jest'],
  Vitest: ['vitest'],
  Mocha: ['mocha'],
  Supertest: ['supertest'],
  Postman: ['postman'],
  Selenium: ['selenium'],
  Playwright: ['playwright'],
  Cypress: ['cypress'],
  QA: ['qa', 'quality assurance', 'software testing', 'manual testing', 'regression testing'],
  Agile: ['agile', 'scrum'],
  Redis: ['redis'],
  Nextjs: ['next.js', 'nextjs'],
  Redux: ['redux'],
  Tailwind: ['tailwind', 'tailwindcss'],
  Vite: ['vite']
};

const LEARNING_RESOURCES = {
  JavaScript: 'MDN JavaScript Guide (developer.mozilla.org)',
  TypeScript: 'TypeScript Handbook (typescriptlang.org/docs)',
  Python: 'Official Python Tutorial (docs.python.org)',
  Java: 'Oracle Java Tutorials & Spring Guides',
  React: 'React Official Docs (react.dev/learn)',
  'Node.js': 'Node.js Official Docs & Async Patterns (nodejs.org)',
  'Express.js': 'Express.js Routing & Middleware Guide (expressjs.com)',
  MongoDB: 'MongoDB University Free Courses (learn.mongodb.com)',
  SQL: 'PostgreSQL / SQLBolt Interactive Exercises',
  'REST API': 'MDN HTTP & REST API Design Best Practices',
  Git: 'Pro Git Book & GitHub Skills (skills.github.com)',
  Docker: 'Docker Getting Started Guide (docs.docker.com)',
  AWS: 'AWS Skill Builder Cloud Practitioner Essentials',
  'CI/CD': 'GitHub Actions Quickstart (docs.github.com/actions)',
  Vitest: 'Vitest Testing Guide (vitest.dev/guide)',
  Supertest: 'Supertest HTTP Assertion Docs & Integration Testing',
  QA: 'ISTQB Foundation Concepts & API/E2E Test Design'
};

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'implemented', 'created', 'automated',
  'tested', 'improved', 'optimized', 'deployed', 'reduced', 'increased',
  'integrated', 'refactored', 'led', 'architected'
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(haystack, term) {
  const escaped = escapeRegExp(term.toLowerCase());
  // Exclude '.' before the term so ".js" in "Node.js" or "Express.js" does not match standalone "js".
  const pattern = new RegExp(`(^|[^a-z0-9.])${escaped}($|[^a-z0-9])`, 'i');
  return pattern.test(haystack);
}

/**
 * Extract recognized technical skills from free-form text (resume or job description).
 * @param {string} text
 * @returns {string[]} Deduplicated canonical skill names
 */
export function extractSkillsFromText(text = '') {
  const normalized = String(text).toLowerCase();
  const found = [];

  for (const [canonical, aliases] of Object.entries(SKILL_CATALOG)) {
    if (aliases.some((alias) => containsTerm(normalized, alias))) {
      found.push(canonical);
    }
  }

  return found;
}

/**
 * Combine all resume sections into a single lowercase text block for analysis.
 */
export function buildResumeSearchText(resume = {}) {
  const parts = [
    resume.title || '',
    resume.summary || '',
    ...(Array.isArray(resume.skills) ? resume.skills : []),
    ...(Array.isArray(resume.education)
      ? resume.education.map((e) => `${e.degree || ''} ${e.institution || ''}`)
      : []),
    ...(Array.isArray(resume.projects)
      ? resume.projects.map((p) => `${p.title || ''} ${p.techStack || ''} ${p.description || ''}`)
      : []),
    ...(Array.isArray(resume.experience)
      ? resume.experience.map((ex) => `${ex.role || ''} ${ex.company || ''} ${ex.highlights || ''}`)
      : [])
  ];
  return parts.join(' ').toLowerCase();
}

/**
 * Compute rule-based ATS readiness score (0-100) and section recommendations.
 * Note: This is a structured heuristic readiness check, not a guarantee of passing any proprietary ATS.
 */
export function analyzeResumeAts(resume = {}) {
  const personal = resume.personalInfo || {};
  const skills = Array.isArray(resume.skills) ? resume.skills.filter(Boolean) : [];
  const education = Array.isArray(resume.education) ? resume.education : [];
  const projects = Array.isArray(resume.projects) ? resume.projects : [];
  const experience = Array.isArray(resume.experience) ? resume.experience : [];
  const summary = (resume.summary || '').trim();

  const weakSections = [];
  const strengths = [];
  const recommendations = [];

  // 1. Contact Info (20 pts)
  let contactScore = 0;
  if (personal.fullName?.trim()) contactScore += 6;
  if (personal.email?.trim()) contactScore += 6;
  if (personal.phone?.trim()) contactScore += 4;
  if (personal.linkedin?.trim() || personal.github?.trim() || personal.portfolio?.trim()) {
    contactScore += 4;
  } else {
    recommendations.push('Add a GitHub, LinkedIn, or portfolio URL to strengthen technical credibility.');
  }
  if (contactScore < 16) {
    weakSections.push('Contact Information');
    recommendations.push('Include full name, professional email, and phone number in your header.');
  } else {
    strengths.push('Complete contact and profile links');
  }

  // 2. Professional Summary (15 pts)
  let summaryScore = 0;
  if (summary.length >= 60) {
    summaryScore = 15;
    strengths.push('Clear professional summary');
  } else if (summary.length > 0) {
    summaryScore = 8;
    weakSections.push('Summary');
    recommendations.push('Expand your summary to 2-3 sentences highlighting target role, stack, and impact.');
  } else {
    weakSections.push('Summary');
    recommendations.push('Add a concise Summary section tailored to your target role.');
  }

  // 3. Skills Section (20 pts)
  let skillsScore = 0;
  if (skills.length >= 8) {
    skillsScore = 20;
    strengths.push(`${skills.length} listed skills`);
  } else if (skills.length >= 4) {
    skillsScore = 14;
    recommendations.push('List 6-10 relevant technical skills (languages, frameworks, databases, tools).');
  } else if (skills.length > 0) {
    skillsScore = 7;
    weakSections.push('Skills');
    recommendations.push('Add more role-relevant technical skills so keyword scanners match your profile.');
  } else {
    weakSections.push('Skills');
    recommendations.push('Add a dedicated Skills section with comma-separated technologies.');
  }

  // 4. Projects & Experience Impact (30 pts)
  const workEntries = [...projects, ...experience];
  const combinedWorkText = workEntries
    .map((item) => `${item.description || ''} ${item.highlights || ''} ${item.techStack || ''}`)
    .join(' ')
    .toLowerCase();

  let impactScore = 0;
  if (workEntries.length >= 2) impactScore += 16;
  else if (workEntries.length === 1) impactScore += 10;
  else {
    weakSections.push('Projects / Experience');
    recommendations.push('Add at least 1-2 projects or internships describing what you built and tested.');
  }

  const hasActionVerb = ACTION_VERBS.some((verb) => containsTerm(combinedWorkText, verb));
  const hasMetrics = /\d+%|\d+\+|\b\d+\s*(ms|users|tests|apis|endpoints|hours|days)\b/i.test(combinedWorkText);

  if (hasActionVerb) {
    impactScore += 7;
  } else if (workEntries.length > 0) {
    recommendations.push('Start project or experience bullets with strong action verbs (e.g., Built, Automated, Improved).');
  }

  if (hasMetrics) {
    impactScore += 7;
    strengths.push('Quantified results or technical metrics in descriptions');
  } else if (workEntries.length > 0) {
    recommendations.push('Quantify outcomes in project bullets (e.g., "Reduced API latency by 30%" or "25+ test cases").');
  }

  // 5. Education (15 pts)
  let educationScore = 0;
  const validEdu = education.some((e) => e.institution?.trim() && e.degree?.trim());
  if (validEdu) {
    educationScore = 15;
    strengths.push('Education details present');
  } else {
    weakSections.push('Education');
    recommendations.push('Include your degree and institution name in the Education section.');
  }

  const atsScore = Math.min(100, contactScore + summaryScore + skillsScore + impactScore + educationScore);

  return {
    atsScore,
    breakdown: {
      contact: contactScore,
      summary: summaryScore,
      skills: skillsScore,
      impact: impactScore,
      education: educationScore
    },
    weakSections,
    strengths,
    recommendations
  };
}

/**
 * Match a resume against a pasted job description using transparent keyword matching
 * plus ATS readiness diagnostics.
 */
export function matchResumeWithJob(resume = {}, jobDescription = '') {
  const atsReport = analyzeResumeAts(resume);
  const jdSkills = extractSkillsFromText(jobDescription);
  const resumeText = buildResumeSearchText(resume);
  const resumeDetectedSkills = extractSkillsFromText(resumeText);

  const explicitSkills = (Array.isArray(resume.skills) ? resume.skills : [])
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of jdSkills) {
    const aliases = SKILL_CATALOG[skill] || [skill.toLowerCase()];
    const inExplicit = explicitSkills.some((s) => aliases.includes(s) || s === skill.toLowerCase());
    const inDetected = resumeDetectedSkills.includes(skill);
    const inText = aliases.some((alias) => containsTerm(resumeText, alias));

    if (inExplicit || inDetected || inText) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const matchPercentage =
    jdSkills.length > 0 ? Math.round((matchedSkills.length / jdSkills.length) * 100) : 0;

  const learningRecommendations = missingSkills.map((skill) => ({
    skill,
    resource: LEARNING_RESOURCES[skill] || `Official ${skill} documentation & hands-on mini project`
  }));

  const combinedRecommendations = [...atsReport.recommendations];
  if (jdSkills.length === 0) {
    combinedRecommendations.unshift(
      'No standard technical keywords were detected in the job description. Paste the full Required Skills or Responsibilities section.'
    );
  } else if (missingSkills.length > 0) {
    combinedRecommendations.unshift(
      `Add evidence or projects demonstrating missing skills: ${missingSkills.join(', ')}.`
    );
  } else {
    combinedRecommendations.unshift('Great keyword alignment! All detected job skills appear in your resume.');
  }

  return {
    atsScore: atsReport.atsScore,
    breakdown: atsReport.breakdown,
    weakSections: atsReport.weakSections,
    strengths: atsReport.strengths,
    totalRequiredSkills: jdSkills.length,
    matchedSkills,
    missingSkills,
    matchPercentage,
    learningRecommendations,
    recommendations: combinedRecommendations
  };
}
