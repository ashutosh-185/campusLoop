import { Router } from 'express';
import { createReport } from '../controllers/reportsController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.post('/reports', requireAuth, createReport);

export default router;
