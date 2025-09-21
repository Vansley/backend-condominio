// src/routes/avisosRoutes.ts
import { Router } from 'express';
import {
  getAvisos,
  getAvisoById,
  createAviso,
  updateAviso,
  deleteAviso,
  upload
} from '../controllers/avisosController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Rotas públicas
router.get('/', getAvisos);
router.get('/:id', getAvisoById);

// Rotas protegidas (apenas admin)
router.post('/', authenticate, requireAdmin, upload.single('image'), createAviso);
router.put('/:id', authenticate, requireAdmin, upload.single('image'), updateAviso);
router.delete('/:id', authenticate, requireAdmin, deleteAviso);

export default router;
