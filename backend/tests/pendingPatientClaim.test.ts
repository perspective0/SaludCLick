import {
  applyPendingPatientClaim,
  savePendingPatientClaim,
  resetPendingPatientClaimsCache,
} from '../src/services/patientClaimService';
import { query, queryOne, transaction } from '../src/db';

jest.mock('../src/db', () => ({
  query: jest.fn(),
  queryOne: jest.fn(),
  transaction: jest.fn(),
}));

let claimRow: any;
let emailOwner: any;
let liveTokenRow: any;
let patientUpdateRowCount: number;

function queryCallsMatching(pattern: RegExp) {
  return (query as jest.Mock).mock.calls.filter(([sql]) => pattern.test(String(sql)));
}

beforeEach(() => {
  resetPendingPatientClaimsCache();
  claimRow = null;
  emailOwner = null;
  liveTokenRow = { ok: 1 };
  patientUpdateRowCount = 1;

  (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
    const text = String(sql);
    if (/pending_patient_claims WHERE user_id/.test(text)) return claimRow;
    if (/email_verification_tokens/.test(text)) return liveTokenRow;
    if (/FROM users/.test(text)) return emailOwner;
    return null;
  });

  (query as jest.Mock).mockReset();
  (query as jest.Mock).mockImplementation(async (sql: string) => {
    if (/UPDATE patients/.test(String(sql))) return { rowCount: patientUpdateRowCount, rows: [] };
    return { rowCount: 1, rows: [] };
  });
  (transaction as jest.Mock).mockReset();
  (transaction as jest.Mock).mockImplementation(async (callback: any) => callback({ query }));
});

describe('Reclamo de ficha clínica diferido', () => {
  it('no toca nada cuando no hay reclamo pendiente', async () => {
    const result = await applyPendingPatientClaim('user-1');

    expect(result).toBe('none');
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
    expect(queryCallsMatching(/UPDATE patients/)).toHaveLength(0);
  });

  it('no aplica el reclamo si otra cuenta ya usa ese correo', async () => {
    claimRow = { user_id: 'user-1', email: 'paciente@ejemplo.com', password_hash: 'hash' };
    emailOwner = { id: 'otro-usuario' };

    const result = await applyPendingPatientClaim('user-1');

    expect(result).toBe('email_taken');
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
    expect(queryCallsMatching(/DELETE FROM pending_patient_claims WHERE user_id/)).toHaveLength(0);
  });

  it('no aplica el reclamo si la ficha ya fue reclamada por otra cuenta', async () => {
    claimRow = { user_id: 'user-1', email: 'paciente@ejemplo.com', password_hash: 'hash' };
    patientUpdateRowCount = 0;

    const result = await applyPendingPatientClaim('user-1');

    expect(result).toBe('already_claimed');
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
    expect(queryCallsMatching(/DELETE FROM pending_patient_claims WHERE user_id/)).toHaveLength(0);
  });

  it('aplica credenciales y ficha cuando el correo está libre', async () => {
    claimRow = {
      user_id: 'user-1',
      email: 'paciente@ejemplo.com',
      password_hash: 'hash-nuevo',
      first_name: 'Ana',
      last_name: 'Pérez',
      phone: '8090000000',
      document_number: '001-0000000-1',
      has_insurance: true,
      insurance_provider: 'ARS',
      insurance_number: '123',
    };

    const result = await applyPendingPatientClaim('user-1');

    expect(result).toBe('applied');
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users'),
      ['paciente@ejemplo.com', 'hash-nuevo', 'Ana', 'Pérez', '8090000000', 'user-1'],
    );
    const patientUpdate = queryCallsMatching(/UPDATE patients/);
    expect(patientUpdate).toHaveLength(1);
    expect(String(patientUpdate[0][0])).toContain('account_claimed_at IS NULL');
    expect(queryCallsMatching(/DELETE FROM pending_patient_claims WHERE user_id/)).toHaveLength(1);
  });

  it('no deja dos reclamos para la misma ficha con correos distintos', async () => {
    claimRow = { email: 'primero@ejemplo.com' };

    const result = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
    });

    expect(result).toBe('claimed_by_other_email');
    expect(queryCallsMatching(/INSERT INTO pending_patient_claims/)).toHaveLength(0);
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('libera y reemplaza el reclamo cuando el enlace ya caducó', async () => {
    claimRow = { email: 'primero@ejemplo.com' };
    (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
      const text = String(sql);
      if (/pending_patient_claims WHERE user_id/.test(text)) return claimRow;
      if (/email_verification_tokens/.test(text)) return null; // sin token vigente
      if (/FROM users/.test(text)) return emailOwner;
      return null;
    });

    const result = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
    });

    expect(result).toBe('saved');
    expect(queryCallsMatching(/DELETE FROM pending_patient_claims WHERE user_id/)).toHaveLength(1);
    expect(queryCallsMatching(/INSERT INTO pending_patient_claims/)).toHaveLength(1);
  });

  it('no reemplaza el reclamo mientras el enlace siga vigente', async () => {
    claimRow = { email: 'primero@ejemplo.com' };
    (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
      const text = String(sql);
      if (/pending_patient_claims WHERE user_id/.test(text)) return claimRow;
      if (/email_verification_tokens/.test(text)) return { ok: 1 };
      if (/FROM users/.test(text)) return emailOwner;
      return null;
    });

    const result = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
    });

    expect(result).toBe('claimed_by_other_email');
    expect(queryCallsMatching(/DELETE FROM pending_patient_claims WHERE user_id/)).toHaveLength(0);
    expect(queryCallsMatching(/INSERT INTO pending_patient_claims/)).toHaveLength(0);
  });

  it('no bloquea la ficha si la tabla de tokens todavía no existe', async () => {
    claimRow = { email: 'primero@ejemplo.com' };
    (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
      const text = String(sql);
      if (/pending_patient_claims WHERE user_id/.test(text)) return claimRow;
      if (/email_verification_tokens/.test(text)) {
        throw Object.assign(new Error('relation "email_verification_tokens" does not exist'), { code: '42P01' });
      }
      if (/FROM users/.test(text)) return emailOwner;
      return null;
    });

    const result = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
    });

    expect(result).toBe('saved');
  });

  it('traduce la carrera por la misma ficha a un conflicto', async () => {
    (query as jest.Mock).mockImplementation(async (sql: string) => {
      if (/INSERT INTO pending_patient_claims/.test(String(sql))) {
        throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' });
      }
      return { rowCount: 1, rows: [] };
    });

    const result = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
    });

    expect(result).toBe('claimed_by_other_email');
  });

  it('el segundo token no puede activar la cuenta con el correo del primero', async () => {
    claimRow = {
      user_id: 'ficha-1',
      email: 'primero@ejemplo.com',
      password_hash: 'hash-primero',
      first_name: 'Ana',
      last_name: 'Pérez',
    };

    const rejected = await savePendingPatientClaim({
      userId: 'ficha-1',
      email: 'segundo@ejemplo.com',
      passwordHash: 'hash-segundo',
      firstName: 'Ana',
      lastName: 'Pérez',
    });
    expect(rejected).toBe('claimed_by_other_email');

    // El único reclamo que queda es el del primer correo.
    const applied = await applyPendingPatientClaim('ficha-1');
    expect(applied).toBe('applied');
    const userUpdates = queryCallsMatching(/UPDATE users/);
    expect(userUpdates).toHaveLength(1);
    expect(userUpdates[0][1][0]).toBe('primero@ejemplo.com');
    expect(userUpdates[0][1][1]).toBe('hash-primero');
  });

  it('guarda el reclamo como pendiente con upsert por correo', async () => {
    await savePendingPatientClaim({
      userId: 'user-1',
      email: 'paciente@ejemplo.com',
      passwordHash: 'hash',
      firstName: 'Ana',
      lastName: 'Pérez',
      documentNumber: '',
      insuranceProvider: '',
      insuranceNumber: '',
    });

    const insert = (query as jest.Mock).mock.calls.find(([sql]) => /INSERT INTO pending_patient_claims/.test(String(sql)));
    expect(insert).toBeDefined();
    expect(String(insert[0])).toContain('ON CONFLICT (email) DO UPDATE');
    expect(insert[1][0]).toBe('paciente@ejemplo.com');
    expect(String(insert[0])).not.toContain('UPDATE users SET email');
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
    expect(queryCallsMatching(/UPDATE patients/)).toHaveLength(0);
  });
});
