import { rateLimit } from 'express-rate-limit';
import express from 'express';
import { login, getProfile } from '../controllers/authController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = express.Router();

const limitLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
});
router.post('/login', limitLogin, login);
router.get('/profile', authenticateToken, getProfile);

export default router;