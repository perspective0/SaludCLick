import {query, queryOne} from '../db';
import { queryOnce } from '../db/once';

/**
 * Intentos de inicio de sesión fallidos.
 *
 * Antes vivían en un `Map` en memoria: no se compartían entre instancias y
 * nunca se purgaban. Ahora se guardan en PostgreSQL y la clave es
 * `email + IP`, de modo que un atacante desde otra IP no puede bloquear la
 * cuenta de la víctima (el bloqueo por email a secas permitía un DoS trivial).
 */
export const LOGIN_ATTEMPT_WINDOW_MINUTES = 15;
const PURGE_INTERVAL_MS = 10 * 60 * 1000;
let lastPurge = 0;

let schemaPromise: Promise<void> | null = null;

export function ensureLoginAttemptsSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await queryOnce(`
        CREATE TABLE IF NOT EXISTS login_attempts (
          attempt_key VARCHAR(320) PRIMARY KEY,
          attempts INTEGER NOT NULL DEFAULT 0,
          blocked_until BIGINT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await queryOnce('CREATE INDEX IF NOT EXISTS idx_login_attempts_updated ON login_attempts(updated_at)');
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetLoginAttemptsSchemaCache() {
  schemaPromise = null;
}

export function buildLoginAttemptKey(email: string, ip: string) {
  return `${email.trim().toLowerCase()}|${ip || 'unknown'}`.slice(0, 320);
}

async function purgeExpired() {
  const now = Date.now();
  if (now - lastPurge < PURGE_INTERVAL_MS) return;
  lastPurge = now;
  await query(
    `DELETE FROM login_attempts
     WHERE updated_at < NOW() - INTERVAL '1 day'
       AND (blocked_until IS NULL OR blocked_until < $1)`,
    [now]
  );
}

/** Devuelve la fecha de desbloqueo si la clave está bloqueada ahora mismo. */
export async function getLoginBlock(attemptKey: string): Promise<Date | null> {
  await ensureLoginAttemptsSchema();
  const row = await queryOne(
    'SELECT blocked_until FROM login_attempts WHERE attempt_key = $1',
    [attemptKey]
  );
  if (!row?.blocked_until) return null;
  const blockedUntil = new Date(Number(row.blocked_until));
  return blockedUntil.getTime() > Date.now() ? blockedUntil : null;
}

/** Registra un intento fallido y bloquea la clave al llegar al máximo. */
export async function registerFailedAttempt(attemptKey: string, maxAttempts: number) {
  await ensureLoginAttemptsSchema();
  await purgeExpired();
  const row = await queryOne(
    `INSERT INTO login_attempts (attempt_key, attempts, updated_at)
     VALUES ($1, 1, NOW())
     ON CONFLICT (attempt_key) DO UPDATE SET
       attempts = login_attempts.attempts + 1,
       updated_at = NOW()
     RETURNING attempts, blocked_until`,
    [attemptKey]
  );
  const attempts = Number(row?.attempts || 1);
  const max = Math.max(1, maxAttempts);
  if (attempts < max) return { attempts, blockedUntil: null as Date | null };

  const blockedUntil = new Date(Date.now() + LOGIN_ATTEMPT_WINDOW_MINUTES * 60 * 1000);
  await query('UPDATE login_attempts SET blocked_until = $2 WHERE attempt_key = $1', [attemptKey, blockedUntil.getTime()]);
  return { attempts, blockedUntil };
}

export async function clearLoginAttempts(attemptKey: string) {
  await ensureLoginAttemptsSchema();
  await query('DELETE FROM login_attempts WHERE attempt_key = $1', [attemptKey]);
}
