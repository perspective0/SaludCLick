import {query, queryOne, transaction} from '../db';
import { queryOnce } from '../db/once';

/**
 * Un paciente que se registra con los datos de una ficha creada manualmente por
 * un médico no obtiene esa ficha en el registro: queda como reclamo pendiente y
 * solo se aplica cuando confirma su correo. Así nadie puede apropiarse de una
 * historia clínica usando un correo que no controla.
 */

let schemaPromise: Promise<void> | null = null;

export function ensurePendingPatientClaimsTable(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await queryOnce(`
        CREATE TABLE IF NOT EXISTS pending_patient_claims (
          email VARCHAR(255) PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          password_hash VARCHAR(255) NOT NULL,
          first_name VARCHAR(100) NOT NULL,
          last_name VARCHAR(100) NOT NULL,
          phone VARCHAR(30),
          document_number VARCHAR(30),
          has_insurance BOOLEAN DEFAULT false,
          insurance_provider VARCHAR(255),
          insurance_number VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      // Un solo reclamo por ficha: `user_id` es el id de la ficha clínica
      // (patients.id = users.id). Si ya hay duplicados de antes, se conserva el
      // registro más antiguo antes de imponer la unicidad.
      await query(`
        DELETE FROM pending_patient_claims p
        USING pending_patient_claims q
        WHERE p.user_id = q.user_id
          AND (q.created_at, q.email) < (p.created_at, p.email)
      `);
      await queryOnce('CREATE UNIQUE INDEX IF NOT EXISTS uq_pending_patient_claims_patient ON pending_patient_claims(user_id)');
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetPendingPatientClaimsCache() {
  schemaPromise = null;
}

export type PendingPatientClaimInput = {
  userId: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  documentNumber?: string;
  hasInsurance?: boolean;
  insuranceProvider?: string;
  insuranceNumber?: string;
};

export type SavePendingClaimResult = 'saved' | 'claimed_by_other_email';

/**
 * Un reclamo solo bloquea la ficha mientras su token de verificación siga
 * vigente (sin usar y sin vencer). Si nadie confirmó el correo y el enlace
 * caducó, la ficha no debe quedar bloqueada para siempre.
 */
async function hasLiveVerificationToken(userId: string) {
  try {
    const live = await queryOne(
      `SELECT 1 AS ok
       FROM email_verification_tokens
       WHERE user_id = $1 AND used_at IS NULL AND expires_at > NOW()
       LIMIT 1`,
      [userId]
    );
    return Boolean(live);
  } catch (error) {
    // La tabla todavía no existe: no hay ningún token que bloquee la ficha.
    if ((error as any)?.code === '42P01') return false;
    throw error;
  }
}

/**
 * Guarda el reclamo de una ficha. La ficha admite un solo reclamo pendiente:
 * si otro correo ya la está reclamando, no se escribe nada y se informa
 * `claimed_by_other_email` (el segundo correo no debe poder llevarse la ficha
 * ni cambiar el correo de la cuenta).
 */
export async function savePendingPatientClaim(input: PendingPatientClaimInput): Promise<SavePendingClaimResult> {
  await ensurePendingPatientClaimsTable();

  const existing = await queryOne('SELECT email FROM pending_patient_claims WHERE user_id = $1 LIMIT 1', [input.userId]);
  if (existing && String(existing.email || '').toLowerCase() !== input.email.toLowerCase()) {
    if (await hasLiveVerificationToken(input.userId)) return 'claimed_by_other_email';

    // Reclamo abandonado (enlace vencido o ya consumido): se libera la ficha y
    // el registro nuevo reemplaza al anterior.
    await query('DELETE FROM pending_patient_claims WHERE user_id = $1 AND LOWER(email) = LOWER($2)', [input.userId, existing.email]);
  }

  try {
    await query(
      `INSERT INTO pending_patient_claims (
         email, user_id, password_hash, first_name, last_name, phone,
         document_number, has_insurance, insurance_provider, insurance_number, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,NULLIF($7,''),$8,NULLIF($9,''),NULLIF($10,''),NOW())
       ON CONFLICT (email) DO UPDATE SET
         user_id = EXCLUDED.user_id,
         password_hash = EXCLUDED.password_hash,
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         phone = EXCLUDED.phone,
         document_number = EXCLUDED.document_number,
         has_insurance = EXCLUDED.has_insurance,
         insurance_provider = EXCLUDED.insurance_provider,
         insurance_number = EXCLUDED.insurance_number,
         created_at = NOW()`,
      [
        input.email,
        input.userId,
        input.passwordHash,
        input.firstName,
        input.lastName,
        input.phone || null,
        String(input.documentNumber || '').trim(),
        Boolean(input.hasInsurance),
        String(input.insuranceProvider || '').trim(),
        String(input.insuranceNumber || '').trim(),
      ]
    );
  } catch (error) {
    // Carrera con otro correo por la misma ficha: la unicidad la impone el
    // índice `uq_pending_patient_claims_patient`.
    if ((error as any)?.code === '23505') return 'claimed_by_other_email';
    throw error;
  }

  return 'saved';
}

export async function getPendingPatientClaimByEmail(email: string) {
  await ensurePendingPatientClaimsTable();
  return queryOne('SELECT * FROM pending_patient_claims WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
}

export type ApplyPendingClaimResult = 'applied' | 'none' | 'already_claimed' | 'email_taken';

class PendingClaimError extends Error {
  constructor(public reason: 'already_claimed' | 'email_taken') {
    super(reason);
    this.name = 'PendingClaimError';
  }
}

/**
 * Aplica el reclamo pendiente del usuario. La ficha se toma solo si sigue sin
 * reclamar y el correo sigue libre; en cualquier otro caso no se modifica nada
 * (todo ocurre en una transacción que se revierte).
 */
export async function applyPendingPatientClaim(userId: string): Promise<ApplyPendingClaimResult> {
  await ensurePendingPatientClaimsTable();

  const claim = await queryOne('SELECT * FROM pending_patient_claims WHERE user_id = $1 LIMIT 1', [userId]);
  if (!claim) return 'none';

  const emailInUse = await queryOne(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2 LIMIT 1',
    [claim.email, userId]
  );
  if (emailInUse) return 'email_taken';

  try {
    return await transaction(async (client) => {
      // El guardia `account_claimed_at IS NULL` es lo que impide quedarse con
      // una ficha que otro usuario reclamó entre el registro y la verificación.
      const claimed = await client.query(
        `UPDATE patients
         SET account_claimed_at = NOW(),
             document_number = COALESCE(NULLIF($1, ''), document_number),
             has_insurance = COALESCE($2, has_insurance),
             insurance_provider = COALESCE(NULLIF($3, ''), insurance_provider),
             insurance_number = COALESCE(NULLIF($4, ''), insurance_number)
         WHERE id = $5
           AND account_claimed_at IS NULL
           AND manual_patient_created_at IS NOT NULL`,
        [String(claim.document_number || '').trim(), claim.has_insurance, String(claim.insurance_provider || '').trim(), String(claim.insurance_number || '').trim(), userId]
      );
      if (!claimed.rowCount) throw new PendingClaimError('already_claimed');

      await client.query(
        `UPDATE users
         SET email = $1, password = $2, first_name = $3, last_name = $4, phone = COALESCE($5, phone), is_active = true, updated_at = NOW()
         WHERE id = $6`,
        [claim.email, claim.password_hash, claim.first_name, claim.last_name, claim.phone, userId]
      );
      await client.query('DELETE FROM pending_patient_claims WHERE user_id = $1', [userId]);

      return 'applied' as const;
    });
  } catch (error) {
    if (error instanceof PendingClaimError) return error.reason;
    // Carrera con otro registro por el mismo correo.
    if ((error as any)?.code === '23505') return 'email_taken';
    throw error;
  }
}
