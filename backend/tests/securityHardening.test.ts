import jwt from 'jsonwebtoken';
import { generateToken, verifyToken, verifyTokenOfType, JWT_ISSUER, JWT_AUDIENCE } from '../src/utils/auth';
import { buildLoginAttemptKey, getLoginBlock, registerFailedAttempt, LOGIN_ATTEMPT_WINDOW_MINUTES } from '../src/services/loginAttemptService';
import { resetPasswordWithToken, requestPasswordReset, hashResetToken, buildPasswordResetLink } from '../src/services/passwordResetService';
import { query, queryOne } from '../src/db';

jest.mock('../src/db', () => ({
  query: jest.fn(async () => ({ rowCount: 1, rows: [] })),
  queryOne: jest.fn(async () => null),
  queryOnce: jest.fn(async () => ({ rowCount: 0, rows: [] })),
  transaction: jest.fn(async (callback: any) => callback({ query: jest.fn(async () => ({ rowCount: 1, rows: [] })) })),
}));

jest.mock('../src/utils/mailer', () => ({
  sendEmail: jest.fn(async () => true),
}));

const mockedQuery = query as jest.Mock;
const mockedQueryOne = queryOne as jest.Mock;

function sessionPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u1',
    email: 'paciente@example.com',
    role: 'patient',
    ...overrides,
  } as any;
}

describe('H1: bloqueo de login persistido por email + IP', () => {
  beforeEach(() => {
    mockedQuery.mockReset().mockResolvedValue({ rowCount: 1, rows: [] });
    mockedQueryOne.mockReset().mockResolvedValue(null);
  });

  it('normaliza el correo y separa la clave por IP', () => {
    const a = buildLoginAttemptKey('Paciente@Example.com ', '10.0.0.1');
    const b = buildLoginAttemptKey('paciente@example.com', '10.0.0.2');
    expect(a).toBe('paciente@example.com|10.0.0.1');
    expect(a).not.toBe(b);
  });

  it('no bloquea antes de llegar al máximo de intentos', async () => {
    mockedQueryOne.mockResolvedValueOnce({ attempts: 2, blocked_until: null });
    const result = await registerFailedAttempt('paciente@example.com|10.0.0.1', 5);
    expect(result.blockedUntil).toBeNull();
    expect(result.attempts).toBe(2);
  });

  it('bloquea al alcanzar el máximo y guarda la ventana de 15 minutos', async () => {
    mockedQueryOne.mockResolvedValueOnce({ attempts: 5, blocked_until: null });
    const result = await registerFailedAttempt('paciente@example.com|10.0.0.1', 5);
    expect(result.blockedUntil).toBeInstanceOf(Date);
    const delta = (result.blockedUntil as Date).getTime() - Date.now();
    expect(delta).toBeGreaterThan(LOGIN_ATTEMPT_WINDOW_MINUTES * 60 * 1000 - 5000);
    expect(mockedQuery).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE login_attempts'),
      expect.any(Array)
    );
  });

  it('devuelve null cuando el bloqueo ya venció', async () => {
    mockedQueryOne.mockResolvedValueOnce({ blocked_until: Date.now() - 1000 });
    await expect(getLoginBlock('paciente@example.com|10.0.0.1')).resolves.toBeNull();
  });
});

describe('H2: restablecimiento de contraseña con token de un solo uso', () => {
  beforeEach(() => {
    mockedQuery.mockReset().mockResolvedValue({ rowCount: 1, rows: [] });
    mockedQueryOne.mockReset().mockResolvedValue(null);
  });

  it('responde sin generar token si la cuenta no existe', async () => {
    await requestPasswordReset('nadie@example.com', '10.0.0.1');
    expect(mockedQuery).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO password_reset_tokens'), expect.anything());
  });

  it('rechaza un token desconocido, usado o vencido', async () => {
    mockedQueryOne.mockResolvedValueOnce(null);
    await expect(resetPasswordWithToken('token-invalido', 'NuevaClave123')).resolves.toBe(false);
  });

  it('cambia la contraseña e invalida las sesiones anteriores', async () => {
    mockedQueryOne
      .mockResolvedValueOnce({ id: 't1', user_id: 'u1' }) // token vigente
      .mockResolvedValueOnce({ total: 0 }); // throttle de correos

    await expect(resetPasswordWithToken('token-valido', 'NuevaClave123')).resolves.toBe(true);

    expect(mockedQuery).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET password = $2, session_invalidated_at_ms = $3'),
      ['u1', expect.any(String), expect.any(Number)]
    );
    expect(mockedQuery).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE password_reset_tokens SET used_at'),
      ['t1', expect.any(Number)]
    );
  });

  it('el token se guarda solo como hash y el enlace apunta al frontend', () => {
    const hash = hashResetToken('abc');
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain('abc');
    expect(buildPasswordResetLink('abc')).toContain('/reset-password?token=abc');
  });
});

describe('H5: secreto y tipo de token separados', () => {
  const SECRET = process.env.JWT_SECRET || 'development-only-jwt-secret-change-me';

  it('un token firmado con el secreto de sesión no sirve como onboarding', () => {
    const sessionToken = jwt.sign({ ...sessionPayload(), typ: 'onboarding' }, SECRET, {
      expiresIn: '10m',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    expect(() => verifyTokenOfType(sessionToken, 'onboarding')).toThrow();
  });

  it('un token de onboarding no verifica como sesión', () => {
    const onboardingToken = generateToken(sessionPayload({ id: 'google-onboarding' }), '10m', 'onboarding');
    expect(() => verifyToken(onboardingToken)).toThrow();
  });

  it('emite la sesión con la expiración indicada por el login (30 min)', () => {
    const payload: any = jwt.decode(generateToken(sessionPayload(), '30m'));
    expect(payload.exp - payload.iat).toBe(30 * 60);
  });
});
