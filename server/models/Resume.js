import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    gpa: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    techStack: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, default: '' },
    role: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    highlights: { type: String, trim: true, default: '' }
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      maxlength: [100, 'Resume title cannot exceed 100 characters']
    },
    template: {
      type: String,
      enum: ['modern', 'classic', 'compact'],
      default: 'modern'
    },
    personalInfo: {
      fullName: { type: String, required: [true, 'Full name is required'], trim: true },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' }
    },
    summary: { type: String, trim: true, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [educationSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    experience: { type: [experienceSchema], default: [] }
  },
  { timestamps: true }
);

export const Resume = mongoose.model('Resume', resumeSchema);
