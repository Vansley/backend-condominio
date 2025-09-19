import { Router } from 'express';
import {
  getNews,
  getNewsById,
  createNews,
  updateNews,
  deleteNews,
  upload
} from '../controllers/newsController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getNews);
router.get('/:id', getNewsById);
router.post('/', authenticate, requireAdmin, upload.single('image'), createNews);
router.put('/:id', authenticate, requireAdmin, upload.single('image'), updateNews);
router.delete('/:id', authenticate, requireAdmin, deleteNews);

export default router;