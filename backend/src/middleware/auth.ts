import { Request, Response, NextFunction } from 'express';
import { JWTPayload } from '../types';
import { verifyToken } from '../utils/auth';
import { queryOne } from '../db';
import { isSessionActive } from '../services/sessionService';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

function getCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';').map((cookie) => cookie.trim());
  const prefix = `${name}=`;
  const match = cookies.find((cookie) => cookie.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : null;
}

function readSessionToken(req: Request): string | null {
  const bearerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  return bearerToken || getCookie(req, 'saludclick_session');
}

/**
 * Comprueba firma, emisor, audiencia, tipo y revocación del token.
 * El `jti` se consulta en `revoked_sessions` para que cerrar sesión invalide el
 * token de inmediato, no cuando expire.
 */
async function resolveSession(req: Request): Promise<JWTPayload | null> {
  const token = readSessionToken(req);
  if (!token) return null;

  const decoded = verifyToken(token);
  // Un token de onboarding no es una sesión.
  if (decoded.typ === 'onboarding') return null;
  const issuedAtMs = (decoded.iat || 0) * 1000;
  if (!(await isSessionActive(decoded.id, decoded.jti, issuedAtMs))) return null;
  return decoded;
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await resolveSession(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No authorization token provided',
      });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

export const optionalAuthMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    req.user = (await resolveSession(req)) || undefined;
  } catch {
    req.user = undefined;
  }
  next();
};

export const roleMiddleware = (allowedRoles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
      });
    }

    if (req.user.role === 'doctor') {
      try {
        const doctor = await queryOne('SELECT COALESCE(is_verified, false) AS is_verified FROM doctors WHERE id = $1', [req.user.id]);
        const isOwnProfileUpdate =
          req.params.id === req.user.id &&
          ['GET', 'PUT'].includes(req.method) &&
          /^\/api\/doctors\/[^/]+$/.test(req.path);
        if (!doctor?.is_verified && !isOwnProfileUpdate) {
          return res.status(403).json({
            success: false,
            code: 'DOCTOR_PENDING_APPROVAL',
            message: 'Tu cuenta de médico está pendiente de aprobación.',
          });
        }
      } catch (error) {
        console.error('Doctor approval check failed:', error);
        return res.status(500).json({ success: false, message: 'No se pudo validar el estado de la cuenta médica.' });
      }
    }

    next();
  };
};
