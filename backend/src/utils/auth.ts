import crypto from 'crypto';
import { sign, verify, decode, Secret, SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { JWTPayload } from '../types';
import { requireEnv } from '../config/env';

const JWT_SECRET: Secret = requireEnv('JWT_SECRET', 'development-only-jwt-secret-change-me');
export const JWT_ISSUER = process.env.JWT_ISSUER || 'saludclick-api';
export const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'saludclick-app';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '30m';

/**
 * Tipo del token. La sesión y el onboarding de Google no deben poder usarse
 * indistintamente: el middleware de sesión rechaza `onboarding` y el onboarding
 * exige `onboarding`.
 */
export type TokenType = 'session' | 'onboarding';

/**
 * Secreto propio para los tokens de onboarding. Si no se configura
 * `JWT_ONBOARDING_SECRET`, se deriva con HMAC del secreto de sesión: así nunca
 * es el mismo material criptográfico y un token de un tipo no verifica contra
 * el secreto del otro.
 */
const ONBOARDING_SECRET: Secret = process.env.JWT_ONBOARDING_SECRET
  ? (process.env.JWT_ONBOARDING_SECRET as Secret)
  : crypto.createHmac('sha256', String(JWT_SECRET)).update('saludclick:google-onboarding').digest();

const secretFor = (typ: TokenType): Secret => (typ === 'onboarding' ? ONBOARDING_SECRET : JWT_SECRET);

/**
 * Generate JWT token. Cada token lleva `jti` (para poder revocarlo en el
 * servidor al cerrar sesión), `typ`, `iss` y `aud`.
 */
export const generateToken = (
  payload: JWTPayload,
  expiresIn: string = JWT_EXPIRE,
  typ: TokenType = 'session',
): string => {
  return sign(
    { ...payload, typ, jti: uuidv4() },
    secretFor(typ),
    { expiresIn, issuer: JWT_ISSUER, audience: JWT_AUDIENCE } as SignOptions,
  );
};

/**
 * Verify JWT token (firma, emisor, audiencia y expiración). Solo acepta tokens
 * de sesión: los de onboarding se verifican con `verifyTokenOfType`.
 */
export const verifyToken = (token: string): JWTPayload => {
  const payload = verify(token, JWT_SECRET, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  }) as JWTPayload;
  if (payload.typ && payload.typ !== 'session') throw new Error('Unexpected token type');
  return payload;
};

/** Verifica el token con el secreto de su tipo y exige que coincida con `typ`. */
export const verifyTokenOfType = (token: string, typ: TokenType): JWTPayload => {
  const payload = verify(token, secretFor(typ), {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  }) as JWTPayload;
  if (payload.typ !== typ) throw new Error('Unexpected token type');
  return payload;
};

/**
 * Hash password
 */
export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

/**
 * Compare password with hash
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

/**
 * Decode token without verification (for debugging)
 */
export const decodeToken = (token: string): any => {
  return decode(token);
};
