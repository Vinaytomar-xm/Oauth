import { Router } from 'express';
import {
  startGoogleLogin,
  handleGoogleCallback,
  getSession,
  logout,
} from '../controllers/authController.js';

const router = Router();

router.get('/google', startGoogleLogin);
router.get('/google/callback', handleGoogleCallback);
router.get('/me', getSession);
router.post('/logout', logout);

export default router;