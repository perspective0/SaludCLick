import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import {query, queryOne, queryMany, transaction} from '../db';
import { queryOnce } from '../db/once';
import { v4 as uuidv4 } from 'uuid';
import { notifyAppointmentUsers, notifyUser } from './notificationController';
import jwt from 'jsonwebtoken';

const validAppointmentStatuses = ['scheduled', 'confirmed', 'waiting', 'completed', 'cancelled', 'no-show'];
type TeleconsultationSignal = {
  id: number;
  roomId: string;
  senderId: string;
  senderRole: string;
  type: string;
  payload: any;
  createdAt: number;
};

const teleconsultationSignals = new Map<string, TeleconsultationSignal[]>();
let teleconsultationSignalId = 0;

const teleconsultationActiveStatuses = ['scheduled', 'confirmed', 'waiting'];
// La sala abre 15 minutos antes y cierra 2 horas después del inicio de la cita.
const teleconsultationJoinMinutesBefore = 15;
const teleconsultationJoinMinutesAfter = 120;

const teleconsultationBlockedMessages = {
  inactive: 'Esta cita ya no está activa; la teleconsulta no está disponible.',
  window: 'La teleconsulta solo está disponible desde 15 minutos antes hasta 2 horas después de la hora de la cita.',
} as const;

function sendTeleconsultationBlocked(res: Response, reason: 'inactive' | 'window') {
  return res.status(403).json({
    success: false,
    code: reason === 'inactive' ? 'TELECONSULTATION_INACTIVE' : 'TELECONSULTATION_CLOSED',
    message: teleconsultationBlockedMessages[reason],
  });
}

/**
 * Zona horaria de la agenda. La cita guarda fecha y hora de reloj de la
 * clínica, sin zona, así que la ventana debe resolverse con una zona explícita:
 * usar la del servidor bloquearía la sala cuando el proceso corre en UTC.
 */
function resolveAppointmentTimeZone() {
  const configured = process.env.APPOINTMENT_TIME_ZONE || 'America/Santo_Domingo';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: configured }).format(new Date());
    return configured;
  } catch {
    console.error(`APPOINTMENT_TIME_ZONE inválida (${configured}); se usa America/Santo_Domingo.`);
    return 'America/Santo_Domingo';
  }
}

const appointmentTimeZone = resolveAppointmentTimeZone();

/** Desfase de la zona respecto de UTC en un instante dado, en milisegundos. */
function getTimeZoneOffsetMs(utcMs: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const wallClockAsUtc = Date.UTC(
    read('year'),
    read('month') - 1,
    read('day'),
    read('hour') === 24 ? 0 : read('hour'),
    read('minute'),
    read('second')
  );
  return wallClockAsUtc - utcMs;
}

/**
 * Convierte una hora de reloj de la clínica al instante UTC real. La segunda
 * pasada corrige el desfase cuando un cambio de horario cae el mismo día.
 */
function zonedDateTimeToUtc(year: number, month: number, day: number, hour: number, minute: number, timeZone: string) {
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstGuess = wallClockAsUtc - getTimeZoneOffsetMs(wallClockAsUtc, timeZone);
  return wallClockAsUtc - getTimeZoneOffsetMs(firstGuess, timeZone);
}

function isTeleconsultationJoinWindowOpen(appointment: any, now = new Date()) {
  const day = String(appointment?.appointment_day || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const clock = String(appointment?.appointment_clock || '').match(/^(\d{2}):(\d{2})$/);
  if (!day || !clock) return false;

  const startMs = zonedDateTimeToUtc(
    Number(day[1]),
    Number(day[2]),
    Number(day[3]),
    Number(clock[1]),
    Number(clock[2]),
    appointmentTimeZone
  );
  if (Number.isNaN(startMs)) return false;

  const nowMs = now.getTime();
  return (
    nowMs >= startMs - teleconsultationJoinMinutesBefore * 60 * 1000 &&
    nowMs <= startMs + teleconsultationJoinMinutesAfter * 60 * 1000
  );
}

function getDayOfWeekFromISODate(value?: string) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed.getUTCDay();
}

function timeToMinutes(value?: string) {
  const match = String(value || '').match(/^(\d{2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

async function getDoctorAvailabilityForDate(doctorId: string, date: string, healthCenterId?: string | null) {
  const dayOfWeek = getDayOfWeekFromISODate(date);
  if (dayOfWeek === null) return null;

  return queryOne(
    `SELECT start_time, end_time
     FROM doctor_availability
     WHERE doctor_id = $1
       AND day_of_week = $2
       AND is_break = false
       AND ($3::uuid IS NULL OR health_center_id = $3 OR health_center_id IS NULL)
     ORDER BY health_center_id NULLS LAST
     LIMIT 1`,
    [doctorId, dayOfWeek, healthCenterId || null]
  );
}

function isAppointmentTimeInsideAvailability(appointmentTime: string, availability: any) {
  const appointmentMinutes = timeToMinutes(appointmentTime);
  const startMinutes = timeToMinutes(availability?.start_time);
  const endMinutes = timeToMinutes(availability?.end_time);
  if (appointmentMinutes === null || startMinutes === null || endMinutes === null) return false;
  return appointmentMinutes >= startMinutes && appointmentMinutes < endMinutes && (appointmentMinutes - startMinutes) % 30 === 0;
}

async function ensureAppointmentStatusValue(status?: string) {
  if (!['confirmed', 'waiting'].includes(String(status || ''))) return;

  try {
    await query("ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'confirmed'");
    if (status === 'waiting') await query("ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'waiting'");
  } catch (error: any) {
    if (error?.code !== '42710') {
      throw error;
    }
  }
}

async function ensureQueueFields() {
  await ensureAppointmentStatusValue('waiting');
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS queue_number INTEGER').catch(() => null);
  await query("ALTER TABLE appointments ADD COLUMN IF NOT EXISTS queue_status VARCHAR(30) DEFAULT 'not_checked_in'").catch(() => null);
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMP').catch(() => null);
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS called_at TIMESTAMP').catch(() => null);
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS started_at TIMESTAMP').catch(() => null);
  await queryOnce('CREATE INDEX IF NOT EXISTS idx_appointments_queue ON appointments(doctor_id, appointment_date, health_center_id, queue_status, queue_number)').catch(() => null);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

async function authorizeQueueDoctor(req: Request, doctorId: string) {
  const role = req.user?.role;
  const userId = req.user?.id;
  if (!userId || !doctorId) return false;
  if (role === 'doctor') return userId === doctorId;
  if (role === 'admin') return true;
  if (role === 'secretary') {
    return Boolean(await queryOne('SELECT 1 FROM secretaries WHERE id = $1 AND doctor_id = $2', [userId, doctorId]));
  }
  return false;
}

async function ensurePatientAppointmentFields() {
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS document_number VARCHAR(30)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS has_insurance BOOLEAN DEFAULT false');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS insurance_provider VARCHAR(255)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS insurance_number VARCHAR(255)');
}

async function ensureAppointmentPriceFields() {
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS consultation_price DECIMAL(10, 2)').catch(() => null);
  await queryOnce('ALTER TABLE appointments ADD COLUMN IF NOT EXISTS insurance_price_applied BOOLEAN DEFAULT false').catch(() => null);
}

function createJitsiJwt(params: {
  roomId: string;
  userId: string;
  userName: string;
  userEmail?: string | null;
  isModerator: boolean;
}) {
  const secret = process.env.JITSI_JWT_SECRET;
  const appId = process.env.JITSI_APP_ID || process.env.JITSI_JWT_APP_ID;

  if (!secret || !appId) {
    return null;
  }

  const domain = process.env.JITSI_JWT_SUB || appId;
  const roomName = buildJitsiRoomName(params.roomId);

  return jwt.sign(
    {
      aud: process.env.JITSI_JWT_AUD || 'jitsi',
      iss: appId,
      sub: domain,
      room: roomName,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 4,
      context: {
        user: {
          id: params.userId,
          name: params.userName,
          email: params.userEmail || undefined,
          moderator: params.isModerator,
        },
      },
      moderator: params.isModerator,
    },
    secret,
    { algorithm: 'HS256' }
  );
}

function buildJitsiRoomName(roomId: string) {
  return `SaludClick-${roomId}`.replace(/[^a-zA-Z0-9-]/g, '');
}

function buildJitsiRoomPath(roomId: string) {
  const roomName = buildJitsiRoomName(roomId);
  const appId = process.env.JITSI_APP_ID || process.env.JITSI_JWT_APP_ID;
  const domain = process.env.JITSI_DOMAIN || process.env.NEXT_PUBLIC_JITSI_DOMAIN || 'meet.jit.si';
  const usesJaas = domain === '8x8.vc' || domain.endsWith('.8x8.vc');

  return appId && usesJaas ? `${appId}/${roomName}` : roomName;
}

function normalizeVideoRoomUrl(value?: string | null) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function getAuthorizedTeleconsultation(roomId: string, req: Request) {
  const userId = req.user?.id;
  const userRole = req.user?.role;
  if (!userId) return { appointment: null, authorized: false, isDoctor: false, blockedReason: null };

  const appointment = await queryOne(
    `SELECT a.id, a.patient_id, a.doctor_id, a.appointment_date, a.appointment_time, a.status,
            a.appointment_type, a.video_room_id, a.video_room_url,
            to_char(a.appointment_date, 'YYYY-MM-DD') AS appointment_day,
            to_char(a.appointment_time, 'HH24:MI') AS appointment_clock,
            du.first_name AS doctor_first_name, du.last_name AS doctor_last_name, du.email AS doctor_email,
            pu.first_name AS patient_first_name, pu.last_name AS patient_last_name, pu.email AS patient_email
     FROM appointments a
     JOIN users du ON du.id = a.doctor_id
     JOIN users pu ON pu.id = a.patient_id
     WHERE a.video_room_id = $1 AND a.appointment_type = 'teleconsulta'`,
    [roomId]
  );

  if (!appointment) return { appointment: null, authorized: false, isDoctor: false, blockedReason: null };

  let authorized = appointment.patient_id === userId || appointment.doctor_id === userId;
  if (!authorized && userRole === 'secretary') {
    const sec = await queryOne('SELECT 1 FROM secretaries WHERE id = $1 AND doctor_id = $2', [userId, appointment.doctor_id]);
    authorized = Boolean(sec);
  }

  const isDoctor = userId === appointment.doctor_id;
  if (!authorized) return { appointment, authorized: false, isDoctor, blockedReason: null };

  // El enlace del cuarto vive mientras viva la cita: se cierra cuando la cita
  // deja de estar activa o cuando se sale de la ventana de atención.
  if (!teleconsultationActiveStatuses.includes(String(appointment.status))) {
    return { appointment, authorized: true, isDoctor, blockedReason: 'inactive' as const };
  }
  if (!isTeleconsultationJoinWindowOpen(appointment)) {
    return { appointment, authorized: true, isDoctor, blockedReason: 'window' as const };
  }

  return { appointment, authorized: true, isDoctor, blockedReason: null };
}

/**
 * Create appointment
 */
export const createAppointment = async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    await ensureAppointmentPriceFields();
    const { doctorId, patientId: requestedPatientId, appointmentDate, appointmentTime, reasonForVisit, appointmentType = 'presencial', healthCenterId, videoRoomUrl } = req.body;
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const normalizedType = appointmentType === 'teleconsulta' ? 'teleconsulta' : 'presencial';

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Debes iniciar sesion para agendar una cita.' });
    }

    let patientId = userId;
    let appointmentDoctorId = doctorId;

    if (userRole === 'doctor') {
      appointmentDoctorId = userId;
      patientId = requestedPatientId;
      if (!patientId) {
        return res.status(400).json({ success: false, message: 'Selecciona el paciente para crear la cita.' });
      }
    } else if (userRole === 'secretary') {
      patientId = requestedPatientId;
      if (!patientId || !appointmentDoctorId) {
        return res.status(400).json({ success: false, message: 'Selecciona medico y paciente para crear la cita.' });
      }
      const assigned = await queryOne(
        'SELECT 1 FROM secretaries WHERE id = $1 AND doctor_id = $2',
        [userId, appointmentDoctorId]
      );
      if (!assigned) {
        return res.status(403).json({ success: false, message: 'No tienes permiso para agendar citas de este medico.' });
      }
    }

    const patient = await queryOne('SELECT id FROM patients WHERE id = $1', [patientId]);
    const patientInsuranceResult = await query('SELECT insurance_provider FROM patients WHERE id = $1', [patientId]);
    const patientInsurance = patientInsuranceResult.rows?.[0];
    if (!patient) {
      return res.status(400).json({
        success: false,
        message: 'Tu usuario no tiene un perfil de paciente activo. Completa tu registro antes de agendar una cita.',
      });
    }

    if (userRole === 'doctor' || userRole === 'secretary') {
      const linkedPatient = await queryOne(
        `SELECT 1
         FROM (
           SELECT patient_id FROM appointments WHERE doctor_id = $1
           UNION
           SELECT patient_id FROM medical_records WHERE doctor_id = $1
         ) patients
         WHERE patient_id = $2
         LIMIT 1`,
        [appointmentDoctorId, patientId]
      );
      if (!linkedPatient) {
        return res.status(403).json({ success: false, message: 'Solo puedes agendar citas a pacientes asociados a este medico.' });
      }
    }

    // Get doctor's health center
    const doctor = await queryOne(
      'SELECT health_center_id, teleconsultation_enabled, vacation_mode FROM doctors WHERE id = $1',
      [appointmentDoctorId]
    );
    const doctorPricingResult = await query(
      'SELECT consultation_price, insured_consultation_price, accepted_insurances FROM doctors WHERE id = $1',
      [appointmentDoctorId]
    );
    const doctorPricing = doctorPricingResult.rows?.[0];

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    if (doctor.vacation_mode) {
      return res.status(400).json({ success: false, message: 'Este medico no esta recibiendo nuevas citas.' });
    }

    if (normalizedType === 'teleconsulta' && !doctor.teleconsultation_enabled) {
      return res.status(400).json({ success: false, message: 'Este médico no tiene teleconsulta disponible.' });
    }

    const selectedHealthCenterId = await resolveDoctorHealthCenter(appointmentDoctorId, healthCenterId, doctor.health_center_id);
    if (!selectedHealthCenterId) {
      return res.status(400).json({ success: false, message: 'Selecciona un centro de salud asociado a este medico.' });
    }

    const availability = await getDoctorAvailabilityForDate(appointmentDoctorId, appointmentDate, selectedHealthCenterId);
    if (!availability) {
      return res.status(400).json({ success: false, message: 'El medico no consulta en la fecha seleccionada.' });
    }
    if (!isAppointmentTimeInsideAvailability(appointmentTime, availability)) {
      return res.status(400).json({ success: false, message: 'La hora seleccionada no esta dentro del horario de consulta del medico.' });
    }

    const patientInsurer = String(patientInsurance?.insurance_provider || '').trim().toLowerCase();
    const acceptedInsurers = Array.isArray(doctorPricing?.accepted_insurances) ? doctorPricing.accepted_insurances : [];
    const insurancePriceApplied = Boolean(
      patientInsurer &&
      doctorPricing?.insured_consultation_price !== null &&
      doctorPricing?.insured_consultation_price !== undefined &&
      acceptedInsurers.some((insurer: string) => String(insurer).trim().toLowerCase() === patientInsurer)
    );
    const consultationPrice = insurancePriceApplied
      ? doctorPricing.insured_consultation_price
      : doctorPricing?.consultation_price;

    // Check for conflicts
    const conflict = await queryOne(
      `SELECT id FROM appointments 
       WHERE doctor_id = $1 AND appointment_date = $2 AND appointment_time = $3 AND status != 'cancelled'`,
      [appointmentDoctorId, appointmentDate, appointmentTime]
    );

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked',
      });
    }

    // Create appointment
    const appointmentId = uuidv4();
    const externalVideoRoomUrl = normalizedType === 'teleconsulta' ? normalizeVideoRoomUrl(videoRoomUrl) : null;
    if (normalizedType === 'teleconsulta' && videoRoomUrl && !externalVideoRoomUrl) {
      return res.status(400).json({ success: false, message: 'El enlace de teleconsulta debe ser una URL valida.' });
    }
    const videoRoomId = normalizedType === 'teleconsulta' && !externalVideoRoomUrl ? uuidv4() : null;
    const nextVideoRoomUrl = externalVideoRoomUrl || (videoRoomId ? `/teleconsulta/${videoRoomId}` : null);
    await query(
      `INSERT INTO appointments 
      (id, patient_id, doctor_id, health_center_id, appointment_date, appointment_time, appointment_type, video_room_id, video_room_url, reason_for_visit, consultation_price, insurance_price_applied, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'scheduled')`,
          [appointmentId, patientId, appointmentDoctorId, selectedHealthCenterId, appointmentDate, appointmentTime, normalizedType, videoRoomId, nextVideoRoomUrl, reasonForVisit || null, consultationPrice, insurancePriceApplied]
    );

    notifyAppointmentUsers(appointmentId, {
      title: 'Nueva cita medica',
      body: `Tienes una nueva cita el ${appointmentDate} a las ${appointmentTime}.`,
      url: `/appointments/${appointmentId}`,
      type: 'appointment',
      entityType: 'appointment',
      entityId: appointmentId,
      priority: 'normal',
    }).catch((notificationError) => {
      console.error('Create appointment notification error:', notificationError);
    });

    res.status(201).json({
      success: true,
      message: 'Appointment scheduled successfully',
      data: { id: appointmentId, status: 'scheduled', appointmentType: normalizedType, consultationPrice, insurancePriceApplied, videoRoomId, videoRoomUrl: nextVideoRoomUrl },
    });
  } catch (error: any) {
    console.error('Create appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating appointment',
    });
  }
};

/** Register a patient's arrival in the daily queue. */
export const checkInAppointment = async (req: Request, res: Response) => {
  try {
    await ensureQueueFields();
    const appointment = await queryOne(
      `SELECT id, doctor_id, health_center_id, appointment_date, status
       FROM appointments WHERE id = $1`,
      [req.params.id]
    );
    if (!appointment) return res.status(404).json({ success: false, message: 'Cita no encontrada.' });
    if (!(await authorizeQueueDoctor(req, appointment.doctor_id))) return res.status(403).json({ success: false, message: 'No tienes permiso para gestionar esta cola.' });
    if (['cancelled', 'completed', 'no-show'].includes(appointment.status)) return res.status(400).json({ success: false, message: 'Esta cita no puede entrar a la cola.' });

    const result = await queryOne(
      `WITH next_number AS (
         SELECT COALESCE(MAX(queue_number), 0) + 1 AS number
         FROM appointments
         WHERE doctor_id = $1 AND appointment_date = $2 AND health_center_id = $3
       )
       UPDATE appointments
       SET status = 'waiting', queue_status = 'waiting', queue_number = (SELECT number FROM next_number), checked_in_at = COALESCE(checked_in_at, NOW()), updated_at = NOW()
       WHERE id = $4
       RETURNING id, queue_number, queue_status, checked_in_at`,
      [appointment.doctor_id, appointment.appointment_date, appointment.health_center_id, appointment.id]
    );
    return res.json({ success: true, data: result });
  } catch (error) {
    console.error('Check-in appointment error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo registrar la llegada.' });
  }
};

/** Get the queue for a doctor, health center and date. */
export const getQueue = async (req: Request, res: Response) => {
  try {
    await ensureQueueFields();
    const doctorId = String(req.query.doctorId || (req.user?.role === 'doctor' ? req.user.id : ''));
    const date = String(req.query.date || todayISO());
    if (!(await authorizeQueueDoctor(req, doctorId))) return res.status(403).json({ success: false, message: 'No tienes permiso para ver esta cola.' });
    const healthCenterId = req.query.healthCenterId ? String(req.query.healthCenterId) : null;
    const rows = await queryMany(
      `SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.queue_number, a.queue_status, a.checked_in_at, a.called_at, a.started_at,
              a.doctor_id, a.health_center_id, u.first_name, u.last_name, u.email, u.phone, hc.name AS health_center_name
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users u ON u.id = p.id
       LEFT JOIN health_centers hc ON hc.id = a.health_center_id
       WHERE a.doctor_id = $1 AND a.appointment_date = $2
         AND ($3::uuid IS NULL OR a.health_center_id = $3)
         AND a.status NOT IN ('cancelled', 'completed', 'no-show')
       ORDER BY CASE COALESCE(a.queue_status, 'not_checked_in') WHEN 'in-consultation' THEN 1 WHEN 'called' THEN 2 WHEN 'waiting' THEN 3 WHEN 'not_checked_in' THEN 4 ELSE 5 END, a.queue_number NULLS LAST, a.appointment_time`,
      [doctorId, date, healthCenterId]
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Get appointment queue error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo cargar la cola.' });
  }
};

/** Call the next waiting patient. */
export const callNextInQueue = async (req: Request, res: Response) => {
  try {
    await ensureQueueFields();
    const doctorId = String(req.body.doctorId || (req.user?.role === 'doctor' ? req.user.id : ''));
    const date = String(req.body.date || todayISO());
    const healthCenterId = req.body.healthCenterId ? String(req.body.healthCenterId) : null;
    if (!(await authorizeQueueDoctor(req, doctorId))) return res.status(403).json({ success: false, message: 'No tienes permiso para gestionar esta cola.' });
    const result = await transaction(async (client) => {
      const next = await client.query(
        `SELECT id FROM appointments
         WHERE doctor_id = $1 AND appointment_date = $2 AND queue_status = 'waiting'
           AND ($3::uuid IS NULL OR health_center_id = $3)
         ORDER BY queue_number NULLS LAST, checked_in_at, appointment_time
         FOR UPDATE SKIP LOCKED LIMIT 1`,
        [doctorId, date, healthCenterId]
      );
      if (!next.rows[0]) return null;
      const updated = await client.query(
        `UPDATE appointments SET queue_status = 'called', called_at = NOW(), updated_at = NOW() WHERE id = $1
         RETURNING id, queue_number, queue_status, called_at`,
        [next.rows[0].id]
      );
      return updated.rows[0];
    });
    return res.json({ success: true, data: result, message: result ? 'Paciente llamado.' : 'No hay pacientes esperando.' });
  } catch (error) {
    console.error('Call next queue patient error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo llamar al siguiente paciente.' });
  }
};

/** Move a queue item to its next clinical state. */
export const updateQueueStatus = async (req: Request, res: Response) => {
  try {
    await ensureQueueFields();
    const queueStatus = String(req.body.queueStatus || '');
    if (!['waiting', 'called', 'in-consultation', 'completed', 'no-show'].includes(queueStatus)) return res.status(400).json({ success: false, message: 'Estado de turno inválido.' });
    const appointment = await queryOne('SELECT id, doctor_id FROM appointments WHERE id = $1', [req.params.id]);
    if (!appointment || !(await authorizeQueueDoctor(req, appointment.doctor_id))) return res.status(403).json({ success: false, message: 'No tienes permiso para actualizar este turno.' });
    const appointmentStatus = queueStatus === 'completed' ? 'completed' : queueStatus === 'no-show' ? 'no-show' : queueStatus === 'waiting' ? 'waiting' : undefined;
    await ensureAppointmentStatusValue(appointmentStatus);
    const result = await queryOne(
      `UPDATE appointments SET queue_status = $1::VARCHAR, status = COALESCE($2::appointment_status, status), started_at = CASE WHEN $1::VARCHAR = 'in-consultation'::VARCHAR THEN COALESCE(started_at, NOW()) ELSE started_at END, updated_at = NOW() WHERE id = $3 RETURNING id, queue_number, queue_status, status`,
      [queueStatus, appointmentStatus || null, req.params.id]
    );
    return res.json({ success: true, data: result });
  } catch (error) {
    console.error('Update queue status error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo actualizar el turno.' });
  }
};

/** Get the authenticated patient's active queue item. */
export const getMyQueue = async (req: Request, res: Response) => {
  try {
    await ensureQueueFields();
    const row = await queryOne(
      `SELECT a.id, a.appointment_date, a.appointment_time, a.queue_number, a.queue_status, a.doctor_id, du.first_name AS doctor_first_name, du.last_name AS doctor_last_name
       FROM appointments a JOIN patients p ON p.id = a.patient_id JOIN users du ON du.id = a.doctor_id
       WHERE p.id = $1 AND a.appointment_date = $2 AND a.queue_status IN ('waiting', 'called', 'in-consultation')
       ORDER BY a.queue_number LIMIT 1`,
      [req.user?.id, String(req.query.date || todayISO())]
    );
    return res.json({ success: true, data: row || null });
  } catch (error) {
    console.error('Get patient queue error:', error);
    return res.status(500).json({ success: false, message: 'No se pudo cargar tu turno.' });
  }
};

/**
 * Get user appointments
 */
export const getAppointments = async (req: Request, res: Response) => {
  try {
    await ensurePatientAppointmentFields();
    // Algunas instalaciones existentes no tienen todavía estos campos de precio.
    // La consulta de citas los utiliza para mostrar correctamente la información
    // en los dashboards, así que aseguramos la compatibilidad antes de consultar.
    await ensureAppointmentPriceFields();
    const { status, month, year, doctorId, page = 1, limit = 20 } = req.query;
    const statusFilter = typeof status === 'string' && status !== 'undefined' && status !== 'null' && status !== '' ? status : null;
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const offset = (Number(page) - 1) * Number(limit);

    let sql = '';
    const params: any[] = [];

    if (userRole === 'patient') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
               a.appointment_type, a.video_room_url, a.video_room_id, a.consultation_price, a.insurance_price_applied,
               u.first_name, u.last_name, d.specialties, hc.name as health_center_name
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.id
        JOIN users u ON d.id = u.id
        JOIN health_centers hc ON a.health_center_id = hc.id
        WHERE a.patient_id = $1
      `;
      params.push(userId);
    } else if (userRole === 'doctor') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
               a.appointment_type, a.video_room_url, a.video_room_id, a.consultation_price, a.insurance_price_applied,
               u.first_name, u.last_name, u.email, u.phone, p.id as patient_id,
               p.document_number, p.has_insurance, p.insurance_provider, p.insurance_number
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN users u ON p.id = u.id
        WHERE a.doctor_id = $1
      `;
      params.push(userId);
    } else if (userRole === 'secretary') {
      const assignedDoctors = await queryMany('SELECT doctor_id FROM secretaries WHERE id = $1', [userId]);
      if (!assignedDoctors.length) {
        return res.status(403).json({ success: false, message: 'No doctor assigned' });
      }
      const assignedDoctorIds = assignedDoctors.map((doctor) => doctor.doctor_id);
      const selectedDoctorId = typeof doctorId === 'string' ? doctorId : null;

      if (selectedDoctorId && !assignedDoctorIds.includes(selectedDoctorId)) {
        return res.status(403).json({ success: false, message: 'Secretary is not assigned to this doctor' });
      }

      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
               a.appointment_type, a.video_room_url, a.video_room_id,
               u.first_name, u.last_name, u.email, u.phone, p.id as patient_id,
               p.document_number, p.has_insurance, p.insurance_provider, p.insurance_number,
               du.first_name AS doctor_first_name, du.last_name AS doctor_last_name,
               a.doctor_id, hc.name AS health_center_name
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN users u ON p.id = u.id
        JOIN users du ON du.id = a.doctor_id
        LEFT JOIN health_centers hc ON a.health_center_id = hc.id
        WHERE a.doctor_id = ANY($1::uuid[])
      `;
      params.push(selectedDoctorId ? [selectedDoctorId] : assignedDoctorIds);
    } else if (userRole === 'admin') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
               a.appointment_type, a.video_room_url, a.video_room_id,
               pu.first_name, pu.last_name, pu.email, pu.phone, p.id as patient_id,
               p.document_number, p.has_insurance, p.insurance_provider, p.insurance_number,
               du.first_name AS doctor_first_name, du.last_name AS doctor_last_name,
               a.doctor_id, hc.name AS health_center_name
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN users pu ON p.id = pu.id
        JOIN users du ON du.id = a.doctor_id
        LEFT JOIN health_centers hc ON a.health_center_id = hc.id
        WHERE 1 = 1
      `;
    } else {
      return res.status(403).json({ success: false, message: 'No tienes permiso para ver citas medicas.' });
    }

    if (statusFilter) {
      if (!validAppointmentStatuses.includes(statusFilter)) {
        return res.status(400).json({ success: false, message: 'Estado de cita invalido.' });
      }
      sql += ` AND a.status = $${params.length + 1}`;
      params.push(statusFilter);
    }

    if (month && year) {
      sql += ` AND EXTRACT(MONTH FROM a.appointment_date) = $${params.length + 1} AND EXTRACT(YEAR FROM a.appointment_date) = $${params.length + 2}`;
      params.push(month, year);
    }

    sql += ` ORDER BY a.appointment_date DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const appointments = await queryMany(sql, params);

    res.json({
      success: true,
      data: appointments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
      },
    });
  } catch (error: any) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments',
    });
  }
};

/**
 * Cancel appointment
 */
export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const cancellationReason = typeof reason === 'string' ? reason.trim().slice(0, 500) : '';
    const userId = req.user?.id;
    const userRole = req.user?.role;

    // Check if user has access
    const appointment = await queryOne(
      'SELECT patient_id, doctor_id FROM appointments WHERE id = $1',
      [id]
    );

    // Allow patient, doctor, or secretary assigned to the doctor to cancel
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    let authorized = false;
    if (appointment.patient_id === userId || appointment.doctor_id === userId) authorized = true;
    if (!authorized && userRole === 'secretary') {
      const sec = await queryOne('SELECT doctor_id FROM secretaries WHERE id = $1 AND doctor_id = $2', [userId, appointment.doctor_id]);
      if (sec && sec.doctor_id === appointment.doctor_id) authorized = true;
    }

    if (!authorized) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    try {
      await query(
        'UPDATE appointments SET status = $1, canceled_at = NOW(), canceled_by = $2, canceled_reason = $3 WHERE id = $4',
        ['cancelled', userId, cancellationReason || null, id]
      );
    } catch (updateError: any) {
      if (updateError?.code !== '42703') {
        throw updateError;
      }
      // Instalaciones sin la columna `canceled_reason`: se conserva la cancelación.
      await query(
        'UPDATE appointments SET status = $1, canceled_at = NOW(), canceled_by = $2 WHERE id = $3',
        ['cancelled', userId, id]
      );
    }

    notifyAppointmentUsers(id, {
      title: 'Cita medica cancelada',
      body: 'Una cita medica fue cancelada. Revisa los detalles en SaludClick.',
      url: `/appointments/${id}`,
      type: 'appointment',
      entityType: 'appointment',
      entityId: id,
      priority: 'high',
    }).catch((notificationError) => {
      console.error('Cancel appointment notification error:', notificationError);
    });

    res.json({
      success: true,
      message: 'Appointment cancelled successfully',
    });
  } catch (error: any) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling appointment',
    });
  }
};

/**
 * Get available slots for doctor
 */
export const getAvailableSlots = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const { date, healthCenterId } = req.query;

    const dayOfWeek = getDayOfWeekFromISODate(typeof date === 'string' ? date : undefined);
    if (dayOfWeek === null) {
      return res.status(400).json({ success: false, message: 'Fecha invalida.' });
    }

    const selectedHealthCenterId = typeof healthCenterId === 'string' ? healthCenterId : null;
    const availability = await getDoctorAvailabilityForDate(doctorId, String(date), selectedHealthCenterId);

    if (!availability) {
      return res.json({
        success: true,
        data: { slots: [] },
      });
    }

    // Get booked appointments
    const booked = await queryMany(
      'SELECT appointment_time FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status != $3',
      [doctorId, date, 'cancelled']
    );

    const bookedTimes = new Set(booked.map((booking) => String(booking.appointment_time).slice(0, 5)));

    // Generate available slots (30-minute intervals)
    const slots = [];
    const allSlots = [];
    const [startHour, startMin] = availability.start_time.split(':').map(Number);
    const [endHour, endMin] = availability.end_time.split(':').map(Number);

    let current = new Date();
    current.setHours(startHour, startMin, 0);
    const end = new Date();
    end.setHours(endHour, endMin, 0);

    while (current < end) {
      const timeStr = current.toTimeString().slice(0, 5);
      const booked = bookedTimes.has(timeStr);
      allSlots.push({ time: timeStr, available: !booked });

      if (!booked) {
        slots.push(timeStr);
      }
      current.setMinutes(current.getMinutes() + 30);
    }

    res.json({
      success: true,
      data: { slots, allSlots },
    });
  } catch (error: any) {
    console.error('Get available slots error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching available slots',
    });
  }
};

/**
 * Get appointment by ID
 */
export const getAppointmentById = async (req: Request, res: Response) => {
  try {
    await ensurePatientAppointmentFields();
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    let sql: string;
    let params: any[];

    if (userRole === 'patient') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status,
               a.appointment_type, a.video_room_url, a.video_room_id,
               a.reason_for_visit, a.notes, a.doctor_id,
               u.first_name, u.last_name, u.phone, u.email, u.avatar,
               d.specialties, d.consultation_price, d.bio,
               hc.name as health_center_name, hc.address, hc.city, hc.phone as center_phone
        FROM appointments a
        JOIN doctors d ON a.doctor_id = d.id
        JOIN users u ON d.id = u.id
        JOIN health_centers hc ON a.health_center_id = hc.id
        WHERE a.id = $1 AND a.patient_id = $2`;
      params = [id, userId];
    } else if (userRole === 'doctor') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status,
               a.appointment_type, a.video_room_url, a.video_room_id,
               a.reason_for_visit, a.notes, a.patient_id,
               u.first_name, u.last_name, u.phone, u.email,
               p.document_number, p.has_insurance, p.insurance_provider, p.insurance_number,
               hc.name as health_center_name, hc.address, hc.city, hc.phone as center_phone
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN users u ON p.id = u.id
        LEFT JOIN health_centers hc ON a.health_center_id = hc.id
        WHERE a.id = $1 AND a.doctor_id = $2`;
      params = [id, userId];
    } else if (userRole === 'secretary') {
      sql = `
        SELECT a.id, a.appointment_date, a.appointment_time, a.status,
               a.appointment_type, a.video_room_url, a.video_room_id,
               a.reason_for_visit, a.notes, a.patient_id, a.doctor_id,
               u.first_name, u.last_name, u.phone, u.email,
               p.document_number, p.has_insurance, p.insurance_provider, p.insurance_number,
               du.first_name AS doctor_first_name, du.last_name AS doctor_last_name,
               hc.name as health_center_name, hc.address, hc.city, hc.phone as center_phone
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN users u ON p.id = u.id
        JOIN users du ON du.id = a.doctor_id
        LEFT JOIN health_centers hc ON a.health_center_id = hc.id
        JOIN secretaries s ON s.doctor_id = a.doctor_id
        WHERE a.id = $1 AND s.id = $2`;
      params = [id, userId];
    } else {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const appointment = await queryOne(sql, params);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    res.json({ success: true, data: appointment });
  } catch (error: any) {
    console.error('Get appointment by id error:', error);
    res.status(500).json({ success: false, message: 'Error fetching appointment' });
  }
};

/**
 * Update / reschedule appointment
 */
export const updateAppointment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { appointmentDate, appointmentTime, notes, status, appointmentType, videoRoomUrl } = req.body;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const appointment = await queryOne(
      'SELECT patient_id, doctor_id, status as current_status, appointment_type, video_room_id, video_room_url FROM appointments WHERE id = $1',
      [id]
    );

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Allow patient, doctor, or secretary (if assigned) to update
    let authorized = false;
    if (appointment.patient_id === userId || appointment.doctor_id === userId) authorized = true;
    if (!authorized && userRole === 'secretary') {
      const sec = await queryOne('SELECT doctor_id FROM secretaries WHERE id = $1 AND doctor_id = $2', [userId, appointment.doctor_id]);
      if (sec && sec.doctor_id === appointment.doctor_id) authorized = true;
    }

    if (!authorized) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // El paciente solo puede reagendar. Estado, notas clínicas y enlace de la
    // teleconsulta quedan fuera de su alcance; para confirmar asistencia existe
    // el endpoint dedicado del portal.
    if (userRole === 'patient') {
      if (status !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Como paciente no puedes cambiar el estado de la cita.',
        });
      }
      if (notes !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Como paciente no puedes modificar las notas de la cita.',
        });
      }
      if (videoRoomUrl !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Como paciente no puedes cambiar el enlace de la teleconsulta.',
        });
      }
      // Cambiar el tipo de cita reescribe el enlace de la teleconsulta, así que
      // también queda restringido al equipo médico.
      if (appointmentType !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Como paciente no puedes cambiar el tipo de cita.',
        });
      }
    }

    if (appointment.current_status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot update a cancelled appointment' });
    }

    if (status && !validAppointmentStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Estado de cita invalido.' });
    }

    await ensureAppointmentStatusValue(status);

    // Check for conflicts if rescheduling
    if (appointmentDate && appointmentTime) {
      const conflict = await queryOne(
        `SELECT id FROM appointments
         WHERE doctor_id = $1 AND appointment_date = $2 AND appointment_time = $3
         AND status != 'cancelled' AND id != $4`,
        [appointment.doctor_id, appointmentDate, appointmentTime, id]
      );
      if (conflict) {
        return res.status(400).json({ success: false, message: 'This time slot is already booked' });
      }
    }

    let nextVideoRoomId: string | null | undefined;
    let nextVideoRoomUrl: string | null | undefined;
    if (appointmentType !== undefined || videoRoomUrl !== undefined) {
      const normalizedType = appointmentType !== undefined
        ? appointmentType === 'teleconsulta' ? 'teleconsulta' : 'presencial'
        : appointment.appointment_type;
      if (normalizedType === 'teleconsulta') {
        const doctor = await queryOne('SELECT teleconsultation_enabled FROM doctors WHERE id = $1', [appointment.doctor_id]);
        if (!doctor?.teleconsultation_enabled) {
          return res.status(400).json({ success: false, message: 'Este médico no tiene teleconsulta disponible.' });
        }
        const externalVideoRoomUrl = normalizeVideoRoomUrl(videoRoomUrl);
        if (videoRoomUrl && !externalVideoRoomUrl) {
          return res.status(400).json({ success: false, message: 'El enlace de teleconsulta debe ser una URL valida.' });
        }
        nextVideoRoomId = externalVideoRoomUrl ? null : appointment.video_room_id || uuidv4();
        nextVideoRoomUrl = externalVideoRoomUrl || appointment.video_room_url || `/teleconsulta/${nextVideoRoomId}`;
      } else {
        nextVideoRoomId = null;
        nextVideoRoomUrl = null;
      }
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (appointmentDate) { updates.push(`appointment_date = $${params.length + 1}`); params.push(appointmentDate); }
    if (appointmentTime) { updates.push(`appointment_time = $${params.length + 1}`); params.push(appointmentTime); }
    if (notes !== undefined) { updates.push(`notes = $${params.length + 1}`); params.push(notes); }
    if (status) { updates.push(`status = $${params.length + 1}`); params.push(status); }
    if (appointmentType !== undefined || videoRoomUrl !== undefined) {
      const normalizedType = appointmentType !== undefined
        ? appointmentType === 'teleconsulta' ? 'teleconsulta' : 'presencial'
        : appointment.appointment_type;
      updates.push(`appointment_type = $${params.length + 1}`); params.push(normalizedType);
      updates.push(`video_room_id = $${params.length + 1}`); params.push(nextVideoRoomId);
      updates.push(`video_room_url = $${params.length + 1}`); params.push(nextVideoRoomUrl);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(id);
    await query(
      `UPDATE appointments SET ${updates.join(', ')} WHERE id = $${params.length}`,
      params
    );
    if (appointmentDate || appointmentTime) {
      await query(
        'DELETE FROM whatsapp_reminder_deliveries WHERE appointment_id = $1',
        [id]
      ).catch(() => null);
    }

    notifyAppointmentUsers(id, {
      title: status === 'completed' ? 'Cita medica completada' : appointmentDate || appointmentTime ? 'Cita reagendada' : 'Cita medica actualizada',
      body: status === 'completed'
        ? 'Una cita medica fue marcada como completada.'
        : appointmentDate || appointmentTime
          ? 'Una cita medica fue reagendada. Revisa la nueva fecha y hora.'
          : 'Una cita medica fue actualizada. Revisa los detalles.',
      url: `/appointments/${id}`,
      type: 'appointment',
      entityType: 'appointment',
      entityId: id,
      priority: appointmentDate || appointmentTime ? 'high' : 'normal',
    }).catch((notificationError) => {
      console.error('Update appointment notification error:', notificationError);
    });

    res.json({ success: true, message: 'Appointment updated successfully' });
  } catch (error: any) {
    console.error('Update appointment error:', error);
    res.status(500).json({ success: false, message: 'Error updating appointment' });
  }
};

async function resolveDoctorHealthCenter(doctorId: string, requestedId?: string, fallbackId?: string | null) {
  const targetId = requestedId || fallbackId || null;
  if (!targetId) return null;

  const linked = await queryOne(
    `SELECT health_center_id
     FROM doctor_health_centers
     WHERE doctor_id = $1 AND health_center_id = $2`,
    [doctorId, targetId]
  );
  return linked?.health_center_id || null;
}

export const getTeleconsultationRoom = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const userId = req.user?.id;
    const { appointment, authorized, isDoctor, blockedReason } = await getAuthorizedTeleconsultation(roomId, req);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Teleconsulta not found' });
    }

    if (!authorized) {
      return res.status(403).json({ success: false, message: 'No tienes permiso para acceder a esta teleconsulta.' });
    }

    if (blockedReason) {
      return sendTeleconsultationBlocked(res, blockedReason);
    }

    const participantName = isDoctor
      ? `${appointment.doctor_first_name} ${appointment.doctor_last_name}`.trim()
      : `${appointment.patient_first_name} ${appointment.patient_last_name}`.trim();
    const participantEmail = isDoctor ? appointment.doctor_email : appointment.patient_email;
    const jitsiJwt = createJitsiJwt({
      roomId,
      userId: userId as string,
      userName: participantName || 'SaludClick',
      userEmail: participantEmail,
      isModerator: isDoctor,
    });

    res.json({
      success: true,
      data: {
        ...appointment,
        participant_role: isDoctor ? 'moderator' : 'participant',
        is_moderator: isDoctor,
        jitsi_room_name: buildJitsiRoomName(roomId),
        jitsi_room_path: buildJitsiRoomPath(roomId),
        jitsi_jwt: jitsiJwt,
      },
    });
  } catch (error: any) {
    console.error('Get teleconsultation room error:', error);
    res.status(500).json({ success: false, message: 'Error fetching teleconsultation' });
  }
};

export const postTeleconsultationSignal = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { type, payload } = req.body || {};
    const userId = req.user?.id;

    if (!userId || !type) {
      return res.status(400).json({ success: false, message: 'Invalid signal' });
    }

    const { appointment, authorized, isDoctor, blockedReason } = await getAuthorizedTeleconsultation(roomId, req);
    if (!appointment) return res.status(404).json({ success: false, message: 'Teleconsulta not found' });
    if (!authorized) return res.status(403).json({ success: false, message: 'No tienes permiso para acceder a esta teleconsulta.' });
    if (blockedReason) return sendTeleconsultationBlocked(res, blockedReason);

    const now = Date.now();
    const previous = teleconsultationSignals.get(roomId) || [];
    const fresh = previous.filter((signal) => now - signal.createdAt < 30 * 60 * 1000);
    const signal: TeleconsultationSignal = {
      id: ++teleconsultationSignalId,
      roomId,
      senderId: userId,
      senderRole: isDoctor ? 'doctor' : req.user?.role || 'participant',
      type: String(type),
      payload,
      createdAt: now,
    };
    fresh.push(signal);
    teleconsultationSignals.set(roomId, fresh.slice(-200));

    res.json({ success: true, data: { id: signal.id } });
  } catch (error) {
    console.error('Post teleconsultation signal error:', error);
    res.status(500).json({ success: false, message: 'Error sending teleconsultation signal' });
  }
};

export const getTeleconsultationSignals = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const after = Number(req.query.after || 0);
    const userId = req.user?.id;

    const { appointment, authorized, blockedReason } = await getAuthorizedTeleconsultation(roomId, req);
    if (!appointment) return res.status(404).json({ success: false, message: 'Teleconsulta not found' });
    if (!authorized || !userId) return res.status(403).json({ success: false, message: 'No tienes permiso para acceder a esta teleconsulta.' });
    if (blockedReason) return sendTeleconsultationBlocked(res, blockedReason);

    const now = Date.now();
    const fresh = (teleconsultationSignals.get(roomId) || []).filter((signal) => now - signal.createdAt < 30 * 60 * 1000);
    teleconsultationSignals.set(roomId, fresh);

    res.json({
      success: true,
      data: fresh.filter((signal) => signal.id > after && signal.senderId !== userId),
    });
  } catch (error) {
    console.error('Get teleconsultation signals error:', error);
    res.status(500).json({ success: false, message: 'Error loading teleconsultation signals' });
  }
};
