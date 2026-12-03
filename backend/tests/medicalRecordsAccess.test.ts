import { getPatientMedicalHistory, getPatientPrescriptions } from '../src/controllers/medicalController';
import { query, queryOne, queryMany } from '../src/db';

jest.mock('../src/db', () => ({
  query: jest.fn(),
  queryOne: jest.fn(),
  queryMany: jest.fn(),
}));

const PATIENT_ID = '550e8400-e29b-41d4-a716-446655440000';
const OTHER_PATIENT_ID = '550e8400-e29b-41d4-a716-446655440001';

function createRes() {
  const res: any = {};
  res.status = jest.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn((payload: any) => {
    res.body = payload;
    return res;
  });
  return res;
}

function createReq(user: any, patientId = PATIENT_ID) {
  return { params: { patientId }, query: {}, user } as any;
}

describe('Autorización de historia clínica (GET /api/medical-records/:patientId)', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (query as jest.Mock).mockResolvedValue({});
    (queryOne as jest.Mock).mockResolvedValue(null);
    (queryMany as jest.Mock).mockResolvedValue([]);
  });

  it('rechaza a un médico sin relación con el paciente', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'doctor-1', role: 'doctor' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ success: false });
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('permite al médico con relación con el paciente', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce({ relation: 1 });
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'doctor-1', role: 'doctor' }),
      res,
    );

    expect(res.statusCode).toBeUndefined();
    expect(res.body).toMatchObject({ success: true });
    expect(queryMany).toHaveBeenCalledTimes(1);
  });

  it('rechaza a una secretaria no asignada al médico del paciente', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'secretary-1', role: 'secretary' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('permite a la secretaria asignada al médico del paciente', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce({ relation: 1 });
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'secretary-1', role: 'secretary' }),
      res,
    );

    expect(res.body).toMatchObject({ success: true });
    expect(queryMany).toHaveBeenCalledTimes(1);
  });

  it('rechaza a un paciente que consulta la historia de otro', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: OTHER_PATIENT_ID, role: 'patient' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryOne).not.toHaveBeenCalled();
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('permite al paciente consultar su propia historia', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: PATIENT_ID, role: 'patient' }),
      res,
    );

    expect(res.body).toMatchObject({ success: true });
    expect(queryMany).toHaveBeenCalledWith(
      expect.any(String),
      [PATIENT_ID, 20, 0],
    );
  });

  it('permite al administrador', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'admin-1', role: 'admin' }),
      res,
    );

    expect(res.body).toMatchObject({ success: true });
    expect(queryOne).not.toHaveBeenCalled();
  });

  it('rechaza una petición sin usuario autenticado', async () => {
    const res = createRes();

    await getPatientMedicalHistory(createReq(undefined), res);

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('rechaza un rol desconocido', async () => {
    const res = createRes();

    await getPatientMedicalHistory(
      createReq({ id: 'user-1', role: 'nurse' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });
});

describe('Autorización de recetas legacy (GET /api/medical-records/patient/:patientId)', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (query as jest.Mock).mockResolvedValue({});
    (queryOne as jest.Mock).mockResolvedValue(null);
    (queryMany as jest.Mock).mockResolvedValue([]);
  });

  it('rechaza a un médico sin relación con el paciente', async () => {
    const res = createRes();

    await getPatientPrescriptions(
      createReq({ id: 'doctor-1', role: 'doctor' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('permite al médico con relación con el paciente', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce({ relation: 1 });
    const res = createRes();

    await getPatientPrescriptions(
      createReq({ id: 'doctor-1', role: 'doctor' }),
      res,
    );

    expect(res.body).toMatchObject({ success: true });
    expect(queryMany).toHaveBeenCalledTimes(1);
  });

  it('rechaza a una secretaria no asignada', async () => {
    const res = createRes();

    await getPatientPrescriptions(
      createReq({ id: 'secretary-1', role: 'secretary' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('rechaza a un paciente que consulta recetas ajenas', async () => {
    const res = createRes();

    await getPatientPrescriptions(
      createReq({ id: OTHER_PATIENT_ID, role: 'patient' }),
      res,
    );

    expect(res.statusCode).toBe(403);
    expect(queryMany).not.toHaveBeenCalled();
  });

  it('permite al paciente consultar sus propias recetas', async () => {
    const res = createRes();

    await getPatientPrescriptions(
      createReq({ id: PATIENT_ID, role: 'patient' }),
      res,
    );

    expect(res.body).toMatchObject({ success: true });
    expect(queryMany).toHaveBeenCalledTimes(1);
  });
});
