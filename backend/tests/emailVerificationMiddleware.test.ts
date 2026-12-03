import { requireVerifiedEmail } from '../src/middleware/emailVerification';
import { isUserEmailVerified } from '../src/services/emailVerificationService';

jest.mock('../src/services/emailVerificationService', () => ({
  isUserEmailVerified: jest.fn(),
  roleRequiresEmailVerification: (role?: string | null) => role === 'patient' || role === 'doctor',
}));

function mockResponse() {
  const res: any = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

beforeEach(() => {
  (isUserEmailVerified as jest.Mock).mockReset();
});

describe('requireVerifiedEmail', () => {
  it('deja pasar sin consultar la base cuando el token está verificado', async () => {
    const req: any = { user: { id: 'user-1', email: 'paciente@ejemplo.com', role: 'patient', emailVerified: true } };
    const next = jest.fn();

    await requireVerifiedEmail(req, mockResponse(), next);

    expect(next).toHaveBeenCalled();
    expect(isUserEmailVerified).not.toHaveBeenCalled();
  });

  it('bloquea sin consultar la base cuando el token dice no verificado', async () => {
    const req: any = { user: { id: 'user-1', email: 'paciente@ejemplo.com', role: 'patient', emailVerified: false } };
    const res = mockResponse();
    const next = jest.fn();

    await requireVerifiedEmail(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(isUserEmailVerified).not.toHaveBeenCalled();
  });

  it('consulta la base solo para tokens emitidos antes del cambio', async () => {
    (isUserEmailVerified as jest.Mock).mockResolvedValue(true);
    const req: any = { user: { id: 'user-1', email: 'paciente@ejemplo.com', role: 'doctor' } };
    const next = jest.fn();

    await requireVerifiedEmail(req, mockResponse(), next);

    expect(next).toHaveBeenCalled();
    expect(isUserEmailVerified).toHaveBeenCalledWith('user-1');
  });

  it('no aplica verificación a roles administrativos', async () => {
    const req: any = { user: { id: 'admin-1', email: 'admin@ejemplo.com', role: 'admin' } };
    const next = jest.fn();

    await requireVerifiedEmail(req, mockResponse(), next);

    expect(next).toHaveBeenCalled();
    expect(isUserEmailVerified).not.toHaveBeenCalled();
  });
});
