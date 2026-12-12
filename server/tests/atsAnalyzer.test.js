import { describe, it, expect } from 'vitest';
import {
  extractSkillsFromText,
  analyzeResumeAts,
  matchResumeWithJob
} from '../services/atsAnalyzer.js';

const sampleStrongResume = {
  title: 'Software Developer Intern Resume',
  personalInfo: {
    fullName: 'Hasini Kajjayam',
    email: 'hasini@example.com',
    phone: '+91-9876543210',
    github: 'https://github.com/hasini'
  },
  summary:
    'Computer Science student focused on building full-stack MERN applications and writing automated API and UI test suites.',
  skills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'Git', 'REST API', 'Vitest'],
  education: [{ institution: 'ABC Institute of Technology', degree: 'B.Tech CSE', year: '2027' }],
  projects: [
    {
      title: 'ResuMatch AI',
      techStack: 'MongoDB, Express.js, React, Node.js',
      description: 'Built a full-stack resume analyzer and automated 15+ API tests, reducing manual review time by 40%.'
    }
  ],
  experience: [
    {
      company: 'Tech Club',
      role: 'Web Developer',
      duration: '2025',
      highlights: 'Developed reusable React components and improved page load speed by 25%.'
    }
  ]
};

describe('ATS Analyzer & Job Matcher', () => {
  it('extracts canonical skills from job descriptions with aliases', () => {
    const jd = 'Looking for ReactJS, NodeJS, Mongo, RESTful APIs, Python, and Git experience.';
    const skills = extractSkillsFromText(jd);

    expect(skills).toEqual(expect.arrayContaining(['React', 'Node.js', 'MongoDB', 'REST API', 'Python', 'Git']));
  });

  it('scores a complete resume highly with minimal weak sections', () => {
    const report = analyzeResumeAts(sampleStrongResume);

    expect(report.atsScore).toBeGreaterThanOrEqual(90);
    expect(report.weakSections).toHaveLength(0);
    expect(report.strengths.length).toBeGreaterThan(0);
  });

  it('flags missing sections and lowers score for a sparse resume', () => {
    const sparseReport = analyzeResumeAts({
      personalInfo: { fullName: 'Student' },
      skills: ['HTML']
    });

    expect(sparseReport.atsScore).toBeLessThan(40);
    expect(sparseReport.weakSections).toEqual(
      expect.arrayContaining(['Contact Information', 'Summary', 'Skills', 'Projects / Experience', 'Education'])
    );
  });

  it('calculates matched skills, missing skills, and match percentage accurately', () => {
    const jd = 'Required Skills: Python, Java, React, MongoDB, Node.js, REST API, Git';
    const result = matchResumeWithJob(sampleStrongResume, jd);

    expect(result.totalRequiredSkills).toBe(7);
    expect(result.matchedSkills).toEqual(
      expect.arrayContaining(['React', 'MongoDB', 'Node.js', 'REST API', 'Git'])
    );
    expect(result.missingSkills).toEqual(expect.arrayContaining(['Python', 'Java']));
    expect(result.matchPercentage).toBe(71);
    expect(result.learningRecommendations).toHaveLength(2);
  });
});
