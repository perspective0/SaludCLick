import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, logout, getCurrentUser, startGoogleLogin, finishGoogleLogin, completeGoogleRegistration, requestPasswordRecovery, resetPassword } from '../controllers/authController';
import { verifyEmail, resendVerification } from '../controllers/emailVerificationController';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth';

const router = Router();

const passwordPolicy = [
  body('password')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/[A-Za-z]/).withMessage('La contraseña debe incluir al menos una letra')
    .matches(/[0-9]/).withMessage('La contraseña debe incluir al menos un número'),
];

router.get('/google', startGoogleLogin);
router.get('/google/callback', finishGoogleLogin);
router.post('/google/register', completeGoogleRegistration);

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('role').isIn(['patient', 'doctor']),
  ],
  register
);

/**
 * POST /api/auth/login
 * Login user
 */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  login
);

/**
 * POST /api/auth/verify-email
 * Consume the emailed token and activate the account
 */
router.post(
  '/verify-email',
  [body('token').trim().notEmpty()],
  verifyEmail
);

/**
 * POST /api/auth/resend-verification
 * Send a new verification email
 */
router.post(
  '/resend-verification',
  [body('email').isEmail().normalizeEmail()],
  resendVerification
);

/**
 * POST /api/auth/password-recovery-request
 */
router.post(
  '/password-recovery-request',
  [body('email').isEmail().normalizeEmail()],
  requestPasswordRecovery
);

/**
 * POST /api/auth/forgot-password
 * Solicita el enlace de restablecimiento (respuesta genérica, con throttling).
 */
router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail()],
  requestPasswordRecovery
);

/**
 * POST /api/auth/reset-password
 * Consume el token de un solo uso y define la nueva contraseña.
 */
router.post(
  '/reset-password',
  [body('token').trim().notEmpty().withMessage('Falta el token'), ...passwordPolicy],
  resetPassword
);

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', optionalAuthMiddleware, logout);

/**
 * GET /api/auth/me
 * Get current user
 */
router.get('/me', authMiddleware, getCurrentUser);

export default router;
