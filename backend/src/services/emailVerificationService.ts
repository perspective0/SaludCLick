import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {query, queryOne} from '../db';
import { queryOnce } from '../db/once';
import { sendEmail } from '../utils/mailer';
import { buildVerificationEmail } from '../utils/verificationEmail';
import { applyPendingPatientClaim, getPendingPatientClaimByEmail } from './patientClaimService';

export const VERIFICATION_TOKEN_TTL_MINUTES = 24 * 60;
export const VERIFICATION_RESEND_COOLDOWN_SECONDS = 60;
export const VERIFICATION_RESEND_WINDOW_MINUTES = 60;
export const VERIFICATION_RESEND_WINDOW_LIMIT = 5;

const VERIFIABLE_ROLES = ['patient', 'doctor'];

let schemaPromise: Promise<void> | null = null;

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetEmailVerificationSchemaCache() {
  schemaPromise = null;
}

export function ensureEmailVerificationSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = createSchema().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

async function createSchema() {
  const columnExists = await queryOne(
    `SELECT 1 AS ok
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'email_verified_at'`
  );

  if (!columnExists) {
    await queryOnce('ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMP');
    // Las cuentas creadas antes de esta función no deben quedar bloqueadas.
    await query('UPDATE users SET email_verified_at = COALESCE(created_at, NOW())');
  }

  await queryOnce(`
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash VARCHAR(64) NOT NULL UNIQUE,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await queryOnce('CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user ON email_verification_tokens(user_id)');
}

export function hashVerificationToken(rawToken: string) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function getFrontendUrl() {
  return process.env.FRONTEND_URL || process.env.PUBLIC_APP_URL || 'http://localhost:3000';
}

export function buildVerificationLink(rawToken: string) {
  return `${getFrontendUrl().replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(rawToken)}`;
}

/**
 * Crea un token nuevo, invalida los anteriores y envía el correo.
 * Devuelve true solo si el correo salió del servidor.
 */
export async function issueVerificationToken(user: { id: string; email: string; firstName?: string | null }): Promise<boolean> {
  await ensureEmailVerificationSchema();

  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MINUTES * 60 * 1000);

  await query('DELETE FROM email_verification_tokens WHERE user_id = $1 AND used_at IS NULL', [user.id]);
  await query(
    'INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [uuidv4(), user.id, hashVerificationToken(rawToken), expiresAt]
  );

  const email = buildVerificationEmail({
    name: user.firstName,
    link: buildVerificationLink(rawToken),
    expiresInHours: VERIFICATION_TOKEN_TTL_MINUTES / 60,
  });

  try {
    const sent = await sendEmail({
      to: user.email,
      subject: email.subject,
      text: email.text,
      html: email.html,
      attachments: email.attachments,
    });
    if (!sent) {
      console.warn('Verificación de correo: el envío SMTP no está activo para', user.email);
    }
    return sent;
  } catch (error) {
    console.error('Verificación de correo: fallo al enviar el mensaje', error);
    return false;
  }
}

export type ConsumeVerificationResult =
  | { status: 'verified'; userId: string; email: string | null }
  | { status: 'expired' }
  | { status: 'conflict'; reason: 'email_taken' | 'already_claimed' }
  | { status: 'invalid' };

export async function consumeVerificationToken(rawToken: string): Promise<ConsumeVerificationResult> {
  await ensureEmailVerificationSchema();

  const token = String(rawToken || '').trim();
  if (!/^[a-f0-9]{64}$/.test(token)) return { status: 'invalid' };

  const record = await queryOne(
    'SELECT id, user_id, expires_at, used_at FROM email_verification_tokens WHERE token_hash = $1',
    [hashVerificationToken(token)]
  );
  if (!record || record.used_at) return { status: 'invalid' };
  if (new Date(record.expires_at).getTime() <= Date.now()) return { status: 'expired' };

  // El reclamo de ficha clínica se aplica aquí, nunca en el registro.
  const claim = await applyPendingPatientClaim(record.user_id);
  if (claim === 'email_taken' || claim === 'already_claimed') return { status: 'conflict', reason: claim };

  const claimed = await query(
    'UPDATE email_verification_tokens SET used_at = NOW() WHERE id = $1 AND used_at IS NULL',
    [record.id]
  );
  // Un solo uso: si otra petición ya lo consumió, esta no marca la cuenta.
  if (!claimed.rowCount) return { status: 'invalid' };

  await query('UPDATE users SET email_verified_at = NOW(), updated_at = NOW() WHERE id = $1', [record.user_id]);
  await query('UPDATE email_verification_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL', [record.user_id]);

  const user = await queryOne('SELECT id, email FROM users WHERE id = $1', [record.user_id]);
  return { status: 'verified', userId: record.user_id, email: user?.email || null };
}

export type ResendVerificationResult = 'sent' | 'already_verified' | 'not_found' | 'unsupported' | 'throttled' | 'delivery_failed';

export async function resendVerificationEmail(rawEmail: string): Promise<ResendVerificationResult> {
  await ensureEmailVerificationSchema();

  const email = String(rawEmail || '').trim().toLowerCase();
  if (!email) return 'not_found';

  let user: any = await queryOne(
    'SELECT id, email, first_name, role, email_verified_at FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (!user) {
    // El reclamo pendiente aún no cambió el correo del registro manual.
    const pendingClaim = await getPendingPatientClaimByEmail(email);
    if (!pendingClaim) return 'not_found';
    user = {
      id: pendingClaim.user_id,
      email: pendingClaim.email,
      first_name: pendingClaim.first_name,
      role: 'patient',
      email_verified_at: null,
    };
  }
  if (user.email_verified_at) return 'already_verified';
  if (!VERIFIABLE_ROLES.includes(user.role)) return 'unsupported';

  const recent = await queryOne(
    `SELECT COUNT(*)::int AS total, MAX(created_at) AS last_created_at
     FROM email_verification_tokens
     WHERE user_id = $1 AND created_at > NOW() - ($2 || ' minutes')::interval`,
    [user.id, VERIFICATION_RESEND_WINDOW_MINUTES]
  );

  const lastCreatedAt = recent?.last_created_at ? new Date(recent.last_created_at).getTime() : 0;
  const withinCooldown = lastCreatedAt > 0 && Date.now() - lastCreatedAt < VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000;
  if (withinCooldown || Number(recent?.total || 0) >= VERIFICATION_RESEND_WINDOW_LIMIT) return 'throttled';

  const sent = await issueVerificationToken({ id: user.id, email: user.email, firstName: user.first_name });
  return sent ? 'sent' : 'delivery_failed';
}

export async function isUserEmailVerified(userId: string) {
  await ensureEmailVerificationSchema();
  const row = await queryOne('SELECT email_verified_at FROM users WHERE id = $1', [userId]);
  return Boolean(row?.email_verified_at);
}

export function roleRequiresEmailVerification(role?: string | null) {
  return VERIFIABLE_ROLES.includes(String(role || ''));
}
