import {
  consumeVerificationToken,
  resendVerificationEmail,
  resetEmailVerificationSchemaCache,
  hashVerificationToken,
} from '../src/services/emailVerificationService';
import { query, queryOne, transaction } from '../src/db';
import { sendEmail } from '../src/utils/mailer';

jest.mock('../src/db', () => ({
  query: jest.fn(),
  queryOne: jest.fn(),
  transaction: jest.fn(),
}));

jest.mock('../src/utils/mailer', () => ({
  sendEmail: jest.fn(),
}));

const VALID_TOKEN = 'a'.repeat(64);
const FUTURE = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const PAST = new Date(Date.now() - 60 * 60 * 1000).toISOString();

let tokenRowHandler: () => any;
let userRowHandler: () => any;
let recentHandler: () => any;
let pendingHandler: () => any;

function queryCallsMatching(pattern: RegExp) {
  return (query as jest.Mock).mock.calls.filter(([sql]) => pattern.test(String(sql)));
}

beforeEach(() => {
  resetEmailVerificationSchemaCache();
  tokenRowHandler = () => null;
  userRowHandler = () => null;
  recentHandler = () => null;
  pendingHandler = () => null;

  (queryOne as jest.Mock).mockImplementation(async (sql: string) => {
    const text = String(sql);
    if (/information_schema/.test(text)) return { ok: 1 };
    if (/token_hash/.test(text)) return tokenRowHandler();
    if (/COUNT\(\*\)/.test(text)) return recentHandler();
    if (/pending_patient_claims WHERE user_id/.test(text)) return pendingHandler();
    if (/FROM users/.test(text)) return userRowHandler();
    return null;
  });

  (query as jest.Mock).mockReset();
  (query as jest.Mock).mockResolvedValue({ rowCount: 0, rows: [] });
  (transaction as jest.Mock).mockReset();
  (transaction as jest.Mock).mockImplementation(async (callback: any) => callback({ query }));
  (sendEmail as jest.Mock).mockReset();
  (sendEmail as jest.Mock).mockResolvedValue(true);
});

describe('Consumo del token de verificación', () => {
  it('rechaza un token con formato inválido sin consultar la base', async () => {
    const result = await consumeVerificationToken('no-es-un-token');

    expect(result).toEqual({ status: 'invalid' });
    expect(queryCallsMatching(/FROM email_verification_tokens WHERE token_hash/)).toHaveLength(0);
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('rechaza un token desconocido', async () => {
    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'invalid' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('rechaza un token que ya fue utilizado', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: new Date().toISOString() });

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'invalid' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('informa que el token venció y no activa la cuenta', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: PAST, used_at: null });

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'expired' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('no activa la cuenta si otra cuenta tomó el correo del reclamo pendiente', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: null });
    pendingHandler = () => ({ user_id: 'user-1', email: 'tomado@ejemplo.com' });
    userRowHandler = () => ({ id: 'otro-usuario' });

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'conflict', reason: 'email_taken' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('no activa la cuenta si la ficha ya fue reclamada', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: null });
    pendingHandler = () => ({ user_id: 'user-1', email: 'nuevo@ejemplo.com' });
    (query as jest.Mock).mockImplementation(async (sql: string) =>
      /UPDATE patients/.test(String(sql)) ? { rowCount: 0, rows: [] } : { rowCount: 1, rows: [] }
    );

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'conflict', reason: 'already_claimed' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('no activa la cuenta si otra petición consumió el token primero', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: null });
    (query as jest.Mock).mockResolvedValue({ rowCount: 0, rows: [] });

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'invalid' });
    expect(queryCallsMatching(/UPDATE users/)).toHaveLength(0);
  });

  it('marca el correo como verificado con un token válido', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: null });
    userRowHandler = () => ({ id: 'user-1', email: 'paciente@ejemplo.com' });
    (query as jest.Mock).mockResolvedValue({ rowCount: 1, rows: [] });

    const result = await consumeVerificationToken(VALID_TOKEN);

    expect(result).toEqual({ status: 'verified', userId: 'user-1', email: 'paciente@ejemplo.com' });
    expect(query).toHaveBeenCalledWith(
      'UPDATE users SET email_verified_at = NOW(), updated_at = NOW() WHERE id = $1',
      ['user-1'],
    );
  });

  it('guarda el hash del token, nunca el token en claro', async () => {
    tokenRowHandler = () => ({ id: 'token-1', user_id: 'user-1', expires_at: FUTURE, used_at: null });
    (query as jest.Mock).mockResolvedValue({ rowCount: 1, rows: [] });

    await consumeVerificationToken(VALID_TOKEN);

    const tokenLookup = (queryOne as jest.Mock).mock.calls.find(([sql]) => /SELECT id, user_id, expires_at, used_at/.test(String(sql)));
    expect(tokenLookup?.[1]).toEqual([hashVerificationToken(VALID_TOKEN)]);
    expect(hashVerificationToken(VALID_TOKEN)).not.toEqual(VALID_TOKEN);
  });
});

describe('Reenvío del correo de verificación', () => {
  it('no envía nada si la cuenta no existe', async () => {
    userRowHandler = () => null;

    const result = await resendVerificationEmail('nadie@ejemplo.com');

    expect(result).toBe('not_found');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('no reenvía si el correo ya está verificado', async () => {
    userRowHandler = () => ({ id: 'user-1', email: 'paciente@ejemplo.com', role: 'patient', email_verified_at: FUTURE });

    const result = await resendVerificationEmail('paciente@ejemplo.com');

    expect(result).toBe('already_verified');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('limita el reenvío dentro del minuto de espera', async () => {
    userRowHandler = () => ({ id: 'user-1', email: 'paciente@ejemplo.com', role: 'patient', email_verified_at: null });
    recentHandler = () => ({ total: 1, last_created_at: new Date().toISOString() });

    const result = await resendVerificationEmail('paciente@ejemplo.com');

    expect(result).toBe('throttled');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('limita a 5 reenvíos por hora', async () => {
    userRowHandler = () => ({ id: 'user-1', email: 'paciente@ejemplo.com', role: 'patient', email_verified_at: null });
    recentHandler = () => ({ total: 5, last_created_at: PAST });

    const result = await resendVerificationEmail('paciente@ejemplo.com');

    expect(result).toBe('throttled');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('envía un token nuevo cuando pasó el tiempo de espera', async () => {
    userRowHandler = () => ({ id: 'user-1', email: 'paciente@ejemplo.com', first_name: 'Ana', role: 'patient', email_verified_at: null });
    recentHandler = () => ({ total: 1, last_created_at: PAST });

    const result = await resendVerificationEmail('paciente@ejemplo.com');

    expect(result).toBe('sent');
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const payload = (sendEmail as jest.Mock).mock.calls[0][0];
    expect(payload.to).toBe('paciente@ejemplo.com');
    expect(payload.html).toContain('/verify-email?token=');
  });

  it('no entrega el enlace a roles administrativos', async () => {
    userRowHandler = () => ({ id: 'admin-1', email: 'admin@ejemplo.com', role: 'admin', email_verified_at: null });

    const result = await resendVerificationEmail('admin@ejemplo.com');

    expect(result).toBe('unsupported');
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
