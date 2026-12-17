import { Router } from 'express';
import {
  createRequest,
  getRequestMessages,
  getRequests,
  sendRequestMessage,
  updateRequestStatus,
} from '../controllers/requestsController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/requests', requireAuth, getRequests);
router.post('/requests', requireAuth, createRequest);
router.patch('/requests/:id', requireAuth, updateRequestStatus);
router.get('/requests/:id/messages', requireAuth, getRequestMessages);
router.post('/requests/:id/messages', requireAuth, sendRequestMessage);

export default router;
