export function createEmptyResume() {
  return {
    title: 'Software Engineer Intern Resume',
    template: 'modern',
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: ''
    },
    summary: '',
    skills: [],
    education: [{ institution: '', degree: '', year: '', gpa: '' }],
    projects: [{ title: '', techStack: '', description: '', link: '' }],
    experience: [{ company: '', role: '', duration: '', highlights: '' }]
  };
}

export function createSampleResume() {
  return {
    title: 'Full-Stack MERN Intern Resume',
    template: 'modern',
    personalInfo: {
      fullName: 'Hasini Kajjayam',
      email: 'hasini.dev@example.com',
      phone: '+91 98765 43210',
      location: 'Hyderabad, India',
      linkedin: 'linkedin.com/in/hasini',
      github: 'github.com/hasini',
      portfolio: ''
    },
    summary:
      'Computer Science undergraduate passionate about building reliable MERN stack web applications, REST APIs, and automated test suites.',
    skills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'REST API', 'Git', 'Vitest'],
    education: [
      {
        institution: 'KL University',
        degree: 'B.Tech in Computer Science & Engineering',
        year: '2023 - 2027',
        gpa: '9.1 CGPA'
      }
    ],
    projects: [
      {
        title: 'ResuMatch AI — ATS Resume Builder & Matcher',
        techStack: 'MongoDB, Express.js, React.js, Node.js, Vitest',
        description:
          'Built a full-stack resume builder and rule-based ATS job matcher with JWT authentication, REST APIs, and 10+ automated unit and integration tests.',
        link: 'github.com/hasini/resumatch-ai'
      }
    ],
    experience: [
      {
        company: 'University Coding Club',
        role: 'Web Development Mentor',
        duration: '2025 - Present',
        highlights:
          'Guided 30+ peers on React components, Git workflows, and debugging REST APIs, improving project completion rates by 35%.'
      }
    ]
  };
}

export function parseSkillsInput(raw = '') {
  return String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatSkillsInput(skills = []) {
  return Array.isArray(skills) ? skills.join(', ') : '';
}
