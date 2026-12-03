import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { consumeVerificationToken, resendVerificationEmail } from '../services/emailVerificationService';

const resendAttempts = new Map<string, { count: number; resetAt: number }>();
const RESEND_WINDOW_MS = 15 * 60 * 1000;
const RESEND_MAX_ATTEMPTS = 5;

function getRequestAddress(req: Request) {
  return String(req.ip || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
}

function canRequestResend(key: string) {
  const now = Date.now();
  const previous = resendAttempts.get(key);
  if (!previous || previous.resetAt <= now) {
    resendAttempts.set(key, { count: 1, resetAt: now + RESEND_WINDOW_MS });
    return true;
  }
  if (previous.count >= RESEND_MAX_ATTEMPTS) return false;
  previous.count += 1;
  return true;
}

/**
 * POST /api/auth/verify-email
 * Consume el token enviado por correo y activa la cuenta.
 */
export const verifyEmail = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, code: 'INVALID_TOKEN', message: 'El enlace de verificación no es válido.' });
  }

  try {
    const result = await consumeVerificationToken(String(req.body?.token || ''));
    if (result.status === 'conflict') {
      const alreadyClaimed = result.reason === 'already_claimed';
      return res.status(409).json({
        success: false,
        code: alreadyClaimed ? 'PATIENT_RECORD_ALREADY_CLAIMED' : 'EMAIL_IN_USE',
        message: alreadyClaimed
          ? 'Esa ficha clínica ya fue vinculada a otra cuenta. Escríbenos para revisar tu caso.'
          : 'Otra cuenta tomó ese correo mientras verificabas. Escríbenos para resolver el acceso a tu ficha clínica.',
      });
    }
    if (result.status === 'expired') {
      return res.status(400).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'El enlace de verificación venció. Solicita uno nuevo.',
      });
    }
    if (result.status !== 'verified') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'El enlace de verificación no es válido o ya fue utilizado.',
      });
    }

    return res.json({
      success: true,
      message: 'Correo verificado. Ya puedes iniciar sesión.',
      data: { email: result.email, verified: true },
    });
  } catch (error) {
    console.error('verifyEmail error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo verificar el correo. Inténtalo nuevamente.' });
  }
};

/**
 * POST /api/auth/resend-verification
 * Reenvía el correo. Respuesta genérica para no revelar si la cuenta existe.
 */
export const resendVerification = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Indica un correo electrónico válido.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const key = `${getRequestAddress(req)}:${email}`;
  if (!canRequestResend(key)) {
    return res.status(429).json({
      success: false,
      message: 'Demasiadas solicitudes. Espera unos minutos antes de volver a intentarlo.',
    });
  }

  try {
    const result = await resendVerificationEmail(email);
    if (result === 'throttled') {
      return res.status(429).json({
        success: false,
        message: 'Ya enviamos un correo hace poco. Revisa tu bandeja o espera un minuto antes de pedir otro.',
      });
    }
    if (result === 'delivery_failed') {
      return res.status(503).json({
        success: false,
        message: 'No pudimos enviar el correo en este momento. Inténtalo más tarde.',
      });
    }

    return res.json({
      success: true,
      message: 'Si existe una cuenta pendiente con ese correo, enviamos un nuevo enlace de verificación.',
    });
  } catch (error) {
    console.error('resendVerification error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo procesar la solicitud.' });
  }
};
