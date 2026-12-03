import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {query, queryOne} from '../db';
import { queryOnce } from '../db/once';
import { hashPassword } from '../utils/auth';
import { sendEmail } from '../utils/mailer';
import { buildPasswordResetEmail } from '../utils/passwordResetEmail';

/**
 * Autoservicio de restablecimiento de contraseña.
 *
 * - Token aleatorio de un solo uso, guardado solo como hash SHA-256.
 * - Vence a los 60 minutos y se invalida al usarse.
 * - La respuesta HTTP es siempre la misma exista o no la cuenta.
 * - Al cambiar la contraseña se invalidan todas las sesiones previas
 *   (`users.session_invalidated_at_ms`), no solo la del navegador actual.
 * - `expires_at`/`created_at` se guardan como epoch en ms (BIGINT) para no
 *   depender de la zona horaria del servidor de base de datos.
 */
export const RESET_TOKEN_TTL_MINUTES = 60;
export const RESET_EMAIL_WINDOW_MINUTES = 60;
export const RESET_EMAIL_WINDOW_LIMIT = 3;

let schemaPromise: Promise<void> | null = null;

export function ensurePasswordResetSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await queryOnce(`
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash VARCHAR(64) NOT NULL UNIQUE,
          expires_at BIGINT NOT NULL,
          used_at BIGINT,
          requested_ip VARCHAR(64),
          created_at BIGINT NOT NULL
        )
      `);
      await queryOnce('CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id)');
      await queryOnce('ALTER TABLE users ADD COLUMN IF NOT EXISTS session_invalidated_at_ms BIGINT');
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetPasswordResetSchemaCache() {
  schemaPromise = null;
}

export function hashResetToken(rawToken: string) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function getFrontendUrl() {
  return process.env.FRONTEND_URL || process.env.PUBLIC_APP_URL || 'http://localhost:3000';
}

export function buildPasswordResetLink(rawToken: string) {
  return `${getFrontendUrl().replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`;
}

/**
 * Genera el token y manda el correo si la cuenta existe. Devuelve siempre
 * `undefined`: el controlador responde igual en todos los casos.
 */
export async function requestPasswordReset(email: string, ip: string): Promise<void> {
  await ensurePasswordResetSchema();
  const user = await queryOne(
    `SELECT id, email, first_name FROM users
     WHERE LOWER(email) = LOWER($1) AND COALESCE(is_active, true) = true
     LIMIT 1`,
    [email]
  );
  if (!user) return;

  const since = Date.now() - RESET_EMAIL_WINDOW_MINUTES * 60 * 1000;
  const recent = await queryOne(
    'SELECT COUNT(*)::int AS total FROM password_reset_tokens WHERE user_id = $1 AND created_at > $2',
    [user.id, since]
  );
  if (Number(recent?.total || 0) >= RESET_EMAIL_WINDOW_LIMIT) return;

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  await query('UPDATE password_reset_tokens SET used_at = $2 WHERE user_id = $1 AND used_at IS NULL', [user.id, now]);
  await query(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, requested_ip, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [uuidv4(), user.id, hashResetToken(rawToken), now + RESET_TOKEN_TTL_MINUTES * 60 * 1000, ip.slice(0, 64), now]
  );

  const mail = buildPasswordResetEmail({
    name: user.first_name,
    link: buildPasswordResetLink(rawToken),
    expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
  });
  await sendEmail({ to: user.email, ...mail });
}

/**
 * Consume el token y cambia la contraseña. Devuelve `false` si el token no
 * existe, ya se usó o venció.
 */
export async function resetPasswordWithToken(rawToken: string, newPassword: string): Promise<boolean> {
  await ensurePasswordResetSchema();
  const token = String(rawToken || '').trim();
  if (!token) return false;

  const row = await queryOne(
    `SELECT t.id, t.user_id
     FROM password_reset_tokens t
     WHERE t.token_hash = $1 AND t.used_at IS NULL AND t.expires_at > $2
     LIMIT 1`,
    [hashResetToken(token), Date.now()]
  );
  if (!row) return false;

  const ahora = Date.now();
  const passwordHash = await hashPassword(newPassword);
  await query(
    'UPDATE users SET password = $2, session_invalidated_at_ms = $3 WHERE id = $1',
    [row.user_id, passwordHash, ahora]
  );
  await query('UPDATE password_reset_tokens SET used_at = $2 WHERE id = $1', [row.id, ahora]);
  await query('UPDATE password_reset_tokens SET used_at = $2 WHERE user_id = $1 AND used_at IS NULL', [row.user_id, ahora]);
  return true;
}
