import mongoose from 'mongoose';

const analysisHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null
    },
    resumeTitle: {
      type: String,
      trim: true,
      default: 'Ad-hoc Resume'
    },
    analysisType: {
      type: String,
      enum: ['ats', 'job-match'],
      required: true
    },
    jobTitle: {
      type: String,
      trim: true,
      default: ''
    },
    jobDescriptionSnippet: {
      type: String,
      trim: true,
      default: ''
    },
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    matchPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    recommendations: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const AnalysisHistory = mongoose.model('AnalysisHistory', analysisHistorySchema);
