import jwt from 'jsonwebtoken';
import { generateToken, verifyToken, verifyTokenOfType, JWT_ISSUER, JWT_AUDIENCE } from '../src/utils/auth';
import { authMiddleware } from '../src/middleware/auth';
import { isSessionActive } from '../src/services/sessionService';
import { logout } from '../src/controllers/authController';
import { revokeSession } from '../src/services/sessionService';

jest.mock('../src/db', () => ({
  query: jest.fn(async () => ({ rowCount: 1, rows: [] })),
  queryOne: jest.fn(async () => null),
  transaction: jest.fn(async (callback: any) => callback({ query: jest.fn(async () => ({ rowCount: 1, rows: [] })) })),
}));

jest.mock('../src/services/sessionService', () => ({
  isSessionActive: jest.fn(async () => true),
  revokeSession: jest.fn(async () => undefined),
  ensureRevokedSessionsTable: jest.fn(async () => undefined),
}));

const SECRET = process.env.JWT_SECRET || 'development-only-jwt-secret-change-me';

function fakeResponse() {
  const res: any = {
    statusCode: 200,
    body: null,
    status(code: number) { this.statusCode = code; return this; },
    json(payload: any) { this.body = payload; return this; },
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };
  return res;
}

function requestWithToken(token?: string): any {
  return { headers: token ? { authorization: `Bearer ${token}` } : {}, path: '/x', method: 'GET', params: {} };
}

describe('Sesiones firmadas con jti y revocación', () => {
  beforeEach(() => {
    (isSessionActive as jest.Mock).mockReset().mockResolvedValue(true);
    (revokeSession as jest.Mock).mockReset().mockResolvedValue(undefined);
  });

  it('firma los tokens con jti, typ, iss y aud', () => {
    const token = generateToken({ id: 'u1', email: 'a@b.com', role: 'patient' as any }, '30m');
    const payload: any = jwt.verify(token, SECRET, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE });

    expect(typeof payload.jti).toBe('string');
    expect(payload.typ).toBe('session');
    expect(payload.iss).toBe(JWT_ISSUER);
    expect(payload.aud).toBe(JWT_AUDIENCE);
  });

  it('rechaza un token con emisor o audiencia ajenos', () => {
    const forged = jwt.sign({ id: 'u1', email: 'a@b.com', role: 'patient', typ: 'session' }, SECRET, {
      expiresIn: '30m',
      issuer: 'otro-emisor',
      audience: JWT_AUDIENCE,
    });
    expect(() => verifyToken(forged)).toThrow();
  });

  it('no acepta un token de sesión como token de onboarding', () => {
    const sessionToken = generateToken({ id: 'u1', email: 'a@b.com', role: 'patient' as any }, '30m');
    expect(() => verifyTokenOfType(sessionToken, 'onboarding')).toThrow();

    const onboardingToken = generateToken({ id: 'google-onboarding', email: 'a@b.com', role: 'patient' as any }, '10m', 'onboarding');
    expect(verifyTokenOfType(onboardingToken, 'onboarding').id).toBe('google-onboarding');
  });

  it('rechaza en el middleware un token de onboarding', async () => {
    const onboardingToken = generateToken({ id: 'google-onboarding', email: 'a@b.com', role: 'patient' as any }, '10m', 'onboarding');
    const res = fakeResponse();
    const next = jest.fn();

    await authMiddleware(requestWithToken(onboardingToken), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  it('rechaza una sesión revocada aunque el token no haya expirado', async () => {
    const token = generateToken({ id: 'u1', email: 'a@b.com', role: 'patient' as any }, '30m');
    (isSessionActive as jest.Mock).mockResolvedValue(false);
    const res = fakeResponse();
    const next = jest.fn();

    await authMiddleware(requestWithToken(token), res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  it('acepta una sesión válida y devuelve el jti en req.user', async () => {
    const token = generateToken({ id: 'u1', email: 'a@b.com', role: 'patient' as any }, '30m');
    const req = requestWithToken(token);
    const res = fakeResponse();
    const next = jest.fn();

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user.email).toBe('a@b.com');
    expect(typeof req.user.jti).toBe('string');
  });

  it('cerrar sesión revoca el jti en el servidor y limpia la cookie', async () => {
    const token = generateToken({ id: 'u1', email: 'a@b.com', role: 'patient' as any }, '30m');
    const payload = verifyToken(token);
    const req: any = { user: payload };
    const res = fakeResponse();

    await logout(req, res);

    expect(revokeSession).toHaveBeenCalledWith(payload.jti, 'u1', expect.any(Date));
    expect(res.clearCookie).toHaveBeenCalled();
    expect(res.body?.success).toBe(true);
  });
});
