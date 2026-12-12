import { Resume } from '../models/Resume.js';
import { AnalysisHistory } from '../models/AnalysisHistory.js';
import { analyzeResumeAts, matchResumeWithJob } from '../services/atsAnalyzer.js';

async function resolveTargetResume(userId, resumeId, inlineResume) {
  if (resumeId) {
    const existing = await Resume.findOne({ _id: resumeId, user: userId });
    if (!existing) {
      const err = new Error('Selected resume was not found.');
      err.statusCode = 404;
      throw err;
    }
    return existing;
  }

  if (inlineResume && typeof inlineResume === 'object') {
    return inlineResume;
  }

  const err = new Error('Provide either a resumeId or resume data to analyze.');
  err.statusCode = 400;
  throw err;
}

/**
 * Analyze a resume for ATS completeness and save snapshot in AnalysisHistory.
 */
export async function analyzeResume(req, res, next) {
  try {
    const { resumeId, resume: inlineResume } = req.body || {};
    const target = await resolveTargetResume(req.user._id, resumeId, inlineResume);
    const result = analyzeResumeAts(target);

    const history = await AnalysisHistory.create({
      user: req.user._id,
      resume: target._id || null,
      resumeTitle: target.title || target.personalInfo?.fullName || 'Untitled Resume',
      analysisType: 'ats',
      atsScore: result.atsScore,
      recommendations: result.recommendations
    });

    return res.json({ ...result, historyId: history._id });
  } catch (err) {
    return next(err);
  }
}

/**
 * Match a resume against a pasted job description and persist match history.
 */
export async function matchJobDescription(req, res, next) {
  try {
    const { resumeId, resume: inlineResume, jobTitle = '', jobDescription } = req.body || {};
    if (!jobDescription?.trim() || jobDescription.trim().length < 20) {
      return res.status(400).json({
        message: 'Please paste a job description (at least 20 characters).'
      });
    }

    const target = await resolveTargetResume(req.user._id, resumeId, inlineResume);
    const result = matchResumeWithJob(target, jobDescription);

    const history = await AnalysisHistory.create({
      user: req.user._id,
      resume: target._id || null,
      resumeTitle: target.title || target.personalInfo?.fullName || 'Untitled Resume',
      analysisType: 'job-match',
      jobTitle: jobTitle.trim() || 'Target Role',
      jobDescriptionSnippet: jobDescription.trim().slice(0, 180),
      atsScore: result.atsScore,
      matchPercentage: result.matchPercentage,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      recommendations: result.recommendations
    });

    return res.json({ ...result, historyId: history._id });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieve authenticated user's past ATS and job-match analyses.
 */
export async function getAnalysisHistory(req, res, next) {
  try {
    const history = await AnalysisHistory.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(25);
    return res.json({ history });
  } catch (err) {
    return next(err);
  }
}
