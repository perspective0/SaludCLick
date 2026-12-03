import { Router } from 'express';
import { authMiddleware, roleMiddleware } from '../middleware/auth';
import { requireVerifiedEmail } from '../middleware/emailVerification';
import {
  confirmPatientAppointment,
  getPatientAppointments,
  getPatientDashboard,
  getPatientDocuments,
  getPatientPrescriptionById,
  getPatientPrescriptions,
  getPatientProfile,
  updatePatientProfile,
  reverseGeocodePatientLocation,
} from '../controllers/patientController';

const router = Router();

router.use(authMiddleware, requireVerifiedEmail, roleMiddleware(['patient']));

router.get('/dashboard', getPatientDashboard);
router.get('/location/reverse', reverseGeocodePatientLocation);
router.get('/appointments', getPatientAppointments);
router.put('/appointments/:id/confirm', confirmPatientAppointment);
router.get('/prescriptions', getPatientPrescriptions);
router.get('/prescriptions/:id', getPatientPrescriptionById);
router.get('/documents', getPatientDocuments);
router.get('/profile', getPatientProfile);
router.put('/profile', updatePatientProfile);

export default router;
