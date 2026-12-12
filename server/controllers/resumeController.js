import { Resume } from '../models/Resume.js';

function sanitizeResumePayload(body = {}) {
  const skills = Array.isArray(body.skills)
    ? body.skills.map((s) => String(s).trim()).filter(Boolean)
    : typeof body.skills === 'string'
      ? body.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    title: body.title,
    template: body.template || 'modern',
    personalInfo: {
      fullName: body.personalInfo?.fullName || '',
      email: body.personalInfo?.email || '',
      phone: body.personalInfo?.phone || '',
      location: body.personalInfo?.location || '',
      linkedin: body.personalInfo?.linkedin || '',
      github: body.personalInfo?.github || '',
      portfolio: body.personalInfo?.portfolio || ''
    },
    summary: body.summary || '',
    skills,
    education: Array.isArray(body.education) ? body.education : [],
    projects: Array.isArray(body.projects) ? body.projects : [],
    experience: Array.isArray(body.experience) ? body.experience : []
  };
}

export async function getResumes(req, res, next) {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({ updatedAt: -1 });
    return res.json({ resumes });
  } catch (err) {
    return next(err);
  }
}

export async function createResume(req, res, next) {
  try {
    const payload = sanitizeResumePayload(req.body);
    if (!payload.title?.trim() || !payload.personalInfo?.fullName?.trim()) {
      return res.status(400).json({ message: 'Resume title and full name are required.' });
    }

    const resume = await Resume.create({ ...payload, user: req.user._id });
    return res.status(201).json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function getResumeById(req, res, next) {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }
    return res.json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function updateResume(req, res, next) {
  try {
    const payload = sanitizeResumePayload(req.body);
    if (!payload.title?.trim() || !payload.personalInfo?.fullName?.trim()) {
      return res.status(400).json({ message: 'Resume title and full name are required.' });
    }

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      payload,
      { new: true, runValidators: true }
    );
    if (!resume) {
      return res.status(404).json({ message: 'Resume not found.' });
    }
    return res.json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function deleteResume(req, res, next) {
  try {
    const deleted = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Resume not found.' });
    }
    return res.json({ message: 'Resume deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}
