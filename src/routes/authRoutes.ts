import { Router } from 'express';
import { signin, getProfile, refreshToken } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/signin', signin);
router.get('/profile', authenticate, getProfile);
router.post('/refresh', authenticate, refreshToken);

export default router;