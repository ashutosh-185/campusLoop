import { Router } from 'express';
import {
  forgotPassword,
  getAuthConfig,
  getProfile,
  login,
  logout,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.ts';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/auth/config', getAuthConfig);
router.get('/auth/session', optionalAuth, (req, res) => {
  res.json({ user: (req as { user?: unknown }).user ?? null });
});
router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/logout', logout);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.get('/auth/me', requireAuth, getProfile);

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);

export default router;
