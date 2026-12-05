import { createAppointment, cancelAppointment, updateAppointment } from '../src/controllers/appointmentController';
import { queryOne, query, queryMany } from '../src/db';

jest.mock('../src/db', () => ({
  queryOne: jest.fn(),
  query: jest.fn(),
  queryMany: jest.fn(),
}));

describe('Appointment controller', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creates an appointment when the doctor exists and the slot is free', async () => {
    const req: any = {
      body: {
        doctorId: 'doctor-123',
        appointmentDate: '2026-06-15',
        appointmentTime: '10:00',
        reasonForVisit: 'Consulta general',
      },
      user: {
        id: 'patient-123',
        role: 'patient',
      },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = {
      status: statusMock,
      json: jsonMock,
    };

    (queryOne as jest.Mock)
      .mockResolvedValueOnce({ id: 'patient-123' })
      .mockResolvedValueOnce({
        health_center_id: 'center-123',
        teleconsultation_enabled: false,
        vacation_mode: false,
      })
      .mockResolvedValueOnce({ health_center_id: 'center-123' })
      .mockResolvedValueOnce({
        start_time: '09:00',
        end_time: '17:00',
        is_available: true,
      })
      .mockResolvedValueOnce(null);
    (query as jest.Mock).mockResolvedValue({});
    (queryMany as jest.Mock).mockResolvedValue([]);

    await createAppointment(req, res);

    expect(queryOne).toHaveBeenCalledWith(
      'SELECT id FROM patients WHERE id = $1',
      ['patient-123']
    );
    expect(queryOne).toHaveBeenCalledWith(
      'SELECT health_center_id, teleconsultation_enabled, vacation_mode FROM doctors WHERE id = $1',
      ['doctor-123']
    );
    expect(queryOne).toHaveBeenCalledWith(
      expect.stringContaining('SELECT id FROM appointments'),
      ['doctor-123', '2026-06-15', '10:00']
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO appointments'),
      expect.any(Array)
    );
    expect(statusMock).toHaveBeenCalledWith(201);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'Appointment scheduled successfully',
      })
    );
  });

  it('cancels an appointment when the patient is authorized', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { reason: 'Enfermedad' },
      user: { id: 'patient-123', role: 'patient' },
    };

    const jsonMock = jest.fn();
    const res: any = {
      json: jsonMock,
      status: jest.fn().mockReturnThis(),
    };

    (queryOne as jest.Mock).mockResolvedValueOnce({ patient_id: 'patient-123', doctor_id: 'doctor-123' });
    (query as jest.Mock).mockResolvedValue({});

    await cancelAppointment(req, res);

    expect(queryOne).toHaveBeenCalledWith(
      'SELECT patient_id, doctor_id FROM appointments WHERE id = $1',
      ['appointment-123']
    );
    expect(query).toHaveBeenCalledWith(
      'UPDATE appointments SET status = $1, canceled_at = NOW(), canceled_by = $2, canceled_reason = $3 WHERE id = $4',
      ['cancelled', 'patient-123', 'Enfermedad', 'appointment-123']
    );
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'Appointment cancelled successfully',
      })
    );
  });

  it('rejects cancellation when the patient does not own the appointment', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { reason: 'No puedo asistir' },
      user: { id: 'other-patient', role: 'patient' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = {
      status: statusMock,
      json: jsonMock,
    };

    (queryOne as jest.Mock).mockResolvedValueOnce({ patient_id: 'patient-123', doctor_id: 'doctor-123' });

    await cancelAppointment(req, res);

    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('rejects cancellation when the secretary is not assigned to the doctor', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { reason: 'Agenda llena' },
      user: { id: 'secretary-123', role: 'secretary' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = {
      status: statusMock,
      json: jsonMock,
    };

    (queryOne as jest.Mock)
      .mockResolvedValueOnce({ patient_id: 'patient-123', doctor_id: 'doctor-123' })
      .mockResolvedValueOnce(null);

    await cancelAppointment(req, res);

    expect(queryOne).toHaveBeenCalledWith(
      'SELECT doctor_id FROM secretaries WHERE id = $1 AND doctor_id = $2',
      ['secretary-123', 'doctor-123']
    );
    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('blocks a patient from changing the appointment status', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { status: 'completed' },
      user: { id: 'patient-123', role: 'patient' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock).mockResolvedValueOnce({
      patient_id: 'patient-123',
      doctor_id: 'doctor-123',
      current_status: 'scheduled',
    });

    await updateAppointment(req, res);

    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: expect.stringContaining('estado') })
    );
  });

  it('blocks a patient from changing clinical notes', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { notes: 'Nota escrita por el paciente' },
      user: { id: 'patient-123', role: 'patient' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock).mockResolvedValueOnce({
      patient_id: 'patient-123',
      doctor_id: 'doctor-123',
      current_status: 'scheduled',
    });

    await updateAppointment(req, res);

    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: expect.stringContaining('notas') })
    );
  });

  it('blocks a patient from changing the teleconsultation link', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { videoRoomUrl: 'https://example.test/sala' },
      user: { id: 'patient-123', role: 'patient' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock).mockResolvedValueOnce({
      patient_id: 'patient-123',
      doctor_id: 'doctor-123',
      current_status: 'scheduled',
    });

    await updateAppointment(req, res);

    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: expect.stringContaining('enlace') })
    );
  });

  it('blocks a patient from changing the appointment type', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { appointmentType: 'teleconsulta' },
      user: { id: 'patient-123', role: 'patient' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock).mockResolvedValueOnce({
      patient_id: 'patient-123',
      doctor_id: 'doctor-123',
      current_status: 'scheduled',
      appointment_type: 'presencial',
      video_room_id: null,
      video_room_url: null,
    });

    await updateAppointment(req, res);

    expect(query).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: expect.stringContaining('tipo') })
    );
  });

  it('allows a doctor to change the status and clinical notes', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { status: 'completed', notes: 'Paciente recuperado' },
      user: { id: 'doctor-123', role: 'doctor' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock).mockResolvedValueOnce({
      patient_id: 'patient-123',
      doctor_id: 'doctor-123',
      current_status: 'confirmed',
      appointment_type: 'presencial',
      video_room_id: null,
      video_room_url: null,
    });
    (query as jest.Mock).mockResolvedValue({});

    await updateAppointment(req, res);

    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/^UPDATE appointments SET notes = \$1, status = \$2 WHERE id = \$3$/),
      ['Paciente recuperado', 'completed', 'appointment-123']
    );
    expect(statusMock).not.toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, message: 'Appointment updated successfully' })
    );
  });

  it('allows an assigned secretary to change the status and clinical notes', async () => {
    const req: any = {
      params: { id: 'appointment-123' },
      body: { status: 'confirmed', notes: 'Confirmada por telefono' },
      user: { id: 'secretary-123', role: 'secretary' },
    };

    const statusMock = jest.fn().mockReturnThis();
    const jsonMock = jest.fn();
    const res: any = { status: statusMock, json: jsonMock };

    (queryOne as jest.Mock)
      .mockResolvedValueOnce({
        patient_id: 'patient-123',
        doctor_id: 'doctor-123',
        current_status: 'scheduled',
        appointment_type: 'presencial',
        video_room_id: null,
        video_room_url: null,
      })
      .mockResolvedValueOnce({ doctor_id: 'doctor-123' });
    (query as jest.Mock).mockResolvedValue({});

    await updateAppointment(req, res);

    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/^UPDATE appointments SET notes = \$1, status = \$2 WHERE id = \$3$/),
      ['Confirmada por telefono', 'confirmed', 'appointment-123']
    );
    expect(statusMock).not.toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, message: 'Appointment updated successfully' })
    );
  });
});
