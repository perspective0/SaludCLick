import { getTeleconsultationRoom } from '../src/controllers/appointmentController';
import { queryOne } from '../src/db';

jest.mock('../src/db', () => ({
  queryOne: jest.fn(),
  query: jest.fn(),
  queryMany: jest.fn(),
  transaction: jest.fn(),
}));

const baseAppointment = {
  id: 'appointment-123',
  patient_id: 'patient-123',
  doctor_id: 'doctor-123',
  status: 'confirmed',
  appointment_type: 'teleconsulta',
  video_room_id: 'room-123',
  video_room_url: '/teleconsulta/room-123',
  appointment_day: '2026-06-15',
  appointment_clock: '10:00',
  doctor_first_name: 'Ana',
  doctor_last_name: 'Perez',
  doctor_email: 'ana@example.test',
  patient_first_name: 'Luis',
  patient_last_name: 'Gomez',
  patient_email: 'luis@example.test',
};

function buildResponse() {
  const status = jest.fn().mockReturnThis();
  const json = jest.fn();
  return { res: { status, json } as any, status, json };
}

function buildRequest(userId: string, role = 'patient') {
  return { params: { roomId: 'room-123' }, user: { id: userId, role } } as any;
}

describe('Teleconsultation room authorization', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();
    // 10:00 en America/Santo_Domingo (UTC-4), la zona de la agenda. Los
    // instantes se anclan en UTC para que la prueba no dependa de la zona del
    // proceso que corre Jest (en producción el servidor puede estar en UTC).
    jest.setSystemTime(new Date('2026-06-15T14:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens the room for the patient inside the join window', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce(baseAppointment);
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('patient-123'), res);

    expect(status).not.toHaveBeenCalled();
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ id: 'appointment-123', is_moderator: false }),
      })
    );
  });

  it('allows joining up to two hours after the scheduled start', async () => {
    jest.setSystemTime(new Date('2026-06-15T15:59:00Z'));
    (queryOne as jest.Mock).mockResolvedValueOnce(baseAppointment);
    const { res, status } = buildResponse();

    await getTeleconsultationRoom(buildRequest('doctor-123', 'doctor'), res);

    expect(status).not.toHaveBeenCalled();
  });

  it('rejects the room when the appointment was cancelled', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce({ ...baseAppointment, status: 'cancelled' });
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('patient-123'), res);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, code: 'TELECONSULTATION_INACTIVE' })
    );
  });

  it('rejects the room when the appointment was completed', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce({ ...baseAppointment, status: 'completed' });
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('patient-123'), res);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, code: 'TELECONSULTATION_INACTIVE' })
    );
  });

  it('rejects the room before the join window opens', async () => {
    // La cita es a las 10:00 y la sala abre a las 09:45.
    jest.setSystemTime(new Date('2026-06-15T13:44:00Z'));
    (queryOne as jest.Mock).mockResolvedValueOnce(baseAppointment);
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('patient-123'), res);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, code: 'TELECONSULTATION_CLOSED' })
    );
  });

  it('rejects the room after the join window closes', async () => {
    jest.setSystemTime(new Date('2026-06-15T16:01:00Z'));
    (queryOne as jest.Mock).mockResolvedValueOnce(baseAppointment);
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('patient-123'), res);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, code: 'TELECONSULTATION_CLOSED' })
    );
  });

  it('keeps rejecting someone who is not a participant of the appointment', async () => {
    (queryOne as jest.Mock).mockResolvedValueOnce(baseAppointment);
    const { res, status, json } = buildResponse();

    await getTeleconsultationRoom(buildRequest('other-patient'), res);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: expect.stringContaining('permiso') })
    );
  });
});
