import {query, queryOne} from '../db';
import { queryOnce } from '../db/once';

/**
 * Revocación de sesiones: el JWT deja de valer en el servidor al cerrar sesión,
 * aunque el token robado no haya expirado. Se guarda el `jti` del token hasta
 * su vencimiento; después la fila se puede purgar.
 *
 * `expires_at` se guarda como epoch en milisegundos (BIGINT) para no depender
 * de la zona horaria del servidor de base de datos.
 */

let schemaPromise: Promise<void> | null = null;

export function ensureRevokedSessionsTable(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await queryOnce(`
        CREATE TABLE IF NOT EXISTS revoked_sessions (
          jti VARCHAR(64) PRIMARY KEY,
          user_id UUID,
          expires_at BIGINT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        )
      `);
      // Tablas creadas por una versión anterior guardaban TIMESTAMP.
      await query(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'revoked_sessions' AND column_name = 'expires_at' AND data_type <> 'bigint'
          ) THEN
            ALTER TABLE revoked_sessions
              ALTER COLUMN expires_at TYPE BIGINT
              USING (EXTRACT(EPOCH FROM expires_at) * 1000)::BIGINT;
          END IF;
        END $$;
      `);
      await queryOnce('CREATE INDEX IF NOT EXISTS idx_revoked_sessions_expires ON revoked_sessions(expires_at)');
      // Al restablecer la contraseña se invalida todo lo emitido antes.
      await queryOnce('ALTER TABLE users ADD COLUMN IF NOT EXISTS session_invalidated_at_ms BIGINT').catch(() => null);
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetRevokedSessionsCache() {
  schemaPromise = null;
}

export async function revokeSession(jti: string, userId: string | null, expiresAt: Date) {
  await ensureRevokedSessionsTable();
  await query(
    `INSERT INTO revoked_sessions (jti, user_id, expires_at) VALUES ($1, $2, $3)
     ON CONFLICT (jti) DO NOTHING`,
    [jti, userId, expiresAt.getTime()]
  );
  // Limpieza oportunista de revocaciones ya vencidas.
  await query('DELETE FROM revoked_sessions WHERE expires_at < $1', [Date.now()]);
}

/**
 * Comprueba en una sola consulta que la sesión siga viva: el usuario existe,
 * no se invalidaron sus sesiones después de emitir el token y el `jti` no está
 * revocado.
 */
export async function isSessionActive(userId: string, jti: string | undefined, issuedAtMs: number): Promise<boolean> {
  await ensureRevokedSessionsTable();
  try {
    const row = await queryOne(
      `SELECT 1 AS ok
       FROM users u
       WHERE u.id = $1
         AND COALESCE(u.session_invalidated_at_ms, 0) <= $2
         AND NOT EXISTS (
           SELECT 1 FROM revoked_sessions r WHERE r.jti = $3 AND r.expires_at > $4
         )
       LIMIT 1`,
      [userId, issuedAtMs, jti || '', Date.now()]
    );
    return Boolean(row);
  } catch (error) {
    if ((error as any)?.code === '42P01') return true;
    throw error;
  }
}

export async function isSessionRevoked(jti: string): Promise<boolean> {
  if (!jti) return false;
  try {
    await ensureRevokedSessionsTable();
    const row = await queryOne(
      'SELECT 1 AS ok FROM revoked_sessions WHERE jti = $1 AND expires_at > $2 LIMIT 1',
      [jti, Date.now()]
    );
    return Boolean(row);
  } catch (error) {
    // Si la tabla no existe todavía no hay ninguna sesión revocada.
    if ((error as any)?.code === '42P01') return false;
    throw error;
  }
}
