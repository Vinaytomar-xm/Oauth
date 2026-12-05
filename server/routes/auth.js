import { Router } from 'express';
import {
  startGoogleLogin,
  handleGoogleCallback,
  exchangeCode,
  getSession,
} from '../controllers/authController.js';

const router = Router();

router.get('/google', startGoogleLogin);
router.get('/google/callback', handleGoogleCallback);
router.post('/exchange', exchangeCode);
router.get('/me', getSession);

export default router;