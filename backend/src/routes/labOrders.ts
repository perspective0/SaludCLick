import { Router } from 'express';
import {
  cancelLabOrder,
  createLabOrder,
  getDocumentTemplates,
  getLabOrderPrint,
  getPatientLabOrders,
  getStudyCatalog,
  saveDocumentTemplate,
  verifyLabOrder,
} from '../controllers/labOrdersController';
import { authMiddleware } from '../middleware/auth';
import { requireVerifiedEmail } from '../middleware/emailVerification';

const router = Router();

router.get('/verify/:code', verifyLabOrder);
router.post('/', authMiddleware, requireVerifiedEmail, createLabOrder);
router.get('/catalog', authMiddleware, requireVerifiedEmail, getStudyCatalog);
router.get('/document-templates', authMiddleware, requireVerifiedEmail, getDocumentTemplates);
router.post('/document-templates', authMiddleware, requireVerifiedEmail, saveDocumentTemplate);
router.get('/patient/:patientId', authMiddleware, requireVerifiedEmail, getPatientLabOrders);
router.get('/:id/print', authMiddleware, requireVerifiedEmail, getLabOrderPrint);
router.put('/:id/cancel', authMiddleware, requireVerifiedEmail, cancelLabOrder);

export default router;
