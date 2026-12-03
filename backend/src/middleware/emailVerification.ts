import { NextFunction, Request, Response } from 'express';
import { isUserEmailVerified, roleRequiresEmailVerification } from '../services/emailVerificationService';

/**
 * Bloquea las funciones de la cuenta (paciente o médico) hasta que el correo
 * esté verificado. El estado viaja firmado en el JWT, así que no se consulta la
 * base en cada request: solo los tokens emitidos antes de incorporar el campo
 * `emailVerified` pagan una consulta de compatibilidad hasta que caduquen.
 */
export const requireVerifiedEmail = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'User not authenticated' });
  }

  if (!roleRequiresEmailVerification(req.user.role)) return next();

  if (req.user.emailVerified === true) return next();

  const deny = () =>
    res.status(403).json({
      success: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Verifica tu correo electrónico para acceder a esta función.',
    });

  if (req.user.emailVerified === false) return deny();

  // Token sin el campo (sesión anterior al cambio): se resuelve una vez contra
  // la base; al volver a iniciar sesión el token ya trae el estado.
  try {
    if (await isUserEmailVerified(req.user.id)) return next();
    return deny();
  } catch (error) {
    console.error('Email verification check failed:', error);
    return res.status(500).json({ success: false, message: 'No se pudo validar el estado de la cuenta.' });
  }
};
