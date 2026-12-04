import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  startGoogleLogin,
  handleGoogleCallback,
  getCurrentUser,
  logout,
} from '../controllers/authController.js';

const router = Router();

router.get('/google', startGoogleLogin);
router.get('/google/callback', handleGoogleCallback);
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', logout);

export default router;