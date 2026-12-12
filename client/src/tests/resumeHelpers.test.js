import { describe, it, expect } from 'vitest';
import {
  createEmptyResume,
  createSampleResume,
  parseSkillsInput,
  formatSkillsInput
} from '../utils/resumeHelpers.js';

describe('resumeHelpers', () => {
  it('parses comma-separated skills and trims extra whitespace', () => {
    expect(parseSkillsInput(' React , Node.js, , MongoDB , Git ')).toEqual([
      'React',
      'Node.js',
      'MongoDB',
      'Git'
    ]);
  });

  it('formats skill array back into comma-separated string', () => {
    expect(formatSkillsInput(['React', 'Express.js'])).toBe('React, Express.js');
  });

  it('creates an empty resume with default template and section arrays', () => {
    const empty = createEmptyResume();
    expect(empty.template).toBe('modern');
    expect(empty.education).toHaveLength(1);
    expect(empty.projects).toHaveLength(1);
  });

  it('provides a complete sample student resume for quick demos', () => {
    const sample = createSampleResume();
    expect(sample.personalInfo.fullName).toBeTruthy();
    expect(sample.skills.length).toBeGreaterThanOrEqual(6);
  });
});
