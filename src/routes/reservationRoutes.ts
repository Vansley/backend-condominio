import { Router } from 'express';
import {
  getReservations,
  createReservation,
  updateReservation,
  deleteReservation,
  getAvailableDates,
  generateReservationBoleto,
  generateReservationsReport,
  getUnavailableDates,
  getReservationById
} from '../controllers/reservationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', getReservations);
router.get('/:id', getReservationById); 
router.post('/', createReservation);
router.put('/:id', authenticate, updateReservation);
router.delete('/:id', authenticate, deleteReservation);
router.get('/available-dates', getAvailableDates);
router.get('/:id/boleto', generateReservationBoleto);
router.get('/report', generateReservationsReport);
router.get("/available-dates", getAvailableDates);
router.get("/unavailable-dates", getUnavailableDates);

export default router;