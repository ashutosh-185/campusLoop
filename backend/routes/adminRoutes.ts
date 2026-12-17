import { Router } from 'express';
import {
  getAdminListings,
  getAdminReports,
  getAdminStats,
  getAdminUsers,
  moderateListing,
  resolveReport,
  toggleUserSuspension,
} from '../controllers/adminController.ts';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/admin/stats', getAdminStats);
router.get('/admin/users', getAdminUsers);
router.patch('/admin/users/:id', toggleUserSuspension);
router.get('/admin/listings', getAdminListings);
router.patch('/admin/listings/:id', moderateListing);
router.get('/admin/reports', getAdminReports);
router.patch('/admin/reports/:id', resolveReport);

export default router;
