import { Router } from 'express';
import {
  analyzeResume,
  matchJobDescription,
  getAnalysisHistory
} from '../controllers/analysisController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Attach requireAuth per route so unmatched /api/* paths fall through to notFoundHandler (404).
router.post('/analyze', requireAuth, analyzeResume);
router.post('/match', requireAuth, matchJobDescription);
router.get('/analysis/history', requireAuth, getAnalysisHistory);

export default router;
