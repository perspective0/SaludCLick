import { Request, Response } from 'express';
import {query, queryMany, queryOne, transaction} from '../db';
import { queryOnce } from '../db/once';
import { auditClinicalAction } from '../utils/audit';
import { notifyUser } from './notificationController';
import { fail, ok } from '../utils/apiResponse';
import { isUuid } from '../validators/commonValidators';
import { validatePatientProfileUpdate } from '../validators/clinicalValidators';

function patientId(req: Request) {
  return req.user?.id || '';
}

function normalizeDate(value: any) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

function buildProfileCompleteness(profile: any) {
  const fields = ['phone', 'date_of_birth', 'sector', 'municipality', 'province', 'document_number', 'emergency_contact', 'emergency_phone'];
  const insuranceFields = profile?.has_insurance ? ['insurance_provider', 'insurance_number'] : [];
  const requiredFields = [...fields, ...insuranceFields];
  const completed = requiredFields.filter((field) => Boolean(profile?.[field])).length;
  return {
    percentage: Math.round((completed / requiredFields.length) * 100),
    missing: requiredFields.filter((field) => !profile?.[field]),
  };
}

function mapMedicationNames(prescription: any) {
  const medications = typeof prescription.medications === 'string'
    ? JSON.parse(prescription.medications || '[]')
    : prescription.medications;
  return Array.isArray(medications)
    ? medications.map((item: any) => item.name || item.medication).filter(Boolean)
    : [];
}

async function ensurePatientProfileColumns() {
  // Older installations may not have this optional Google account column yet.
  // The patient portal reads it to identify accounts created with Google.
  await queryOnce('ALTER TABLE users ADD COLUMN IF NOT EXISTS google_subject VARCHAR(255)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS document_number VARCHAR(30)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS has_insurance BOOLEAN DEFAULT false');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS insurance_provider VARCHAR(255)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS insurance_number VARCHAR(255)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS whatsapp_reminders_enabled BOOLEAN NOT NULL DEFAULT false');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS whatsapp_consent_at TIMESTAMPTZ');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS sector VARCHAR(150)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS municipality VARCHAR(150)');
  await queryOnce('ALTER TABLE patients ADD COLUMN IF NOT EXISTS province VARCHAR(150)');
}

async function ensurePatientRow(id: string) {
  await query(
    `INSERT INTO patients (id)
     SELECT id FROM users WHERE id = $1 AND role = 'patient'
     ON CONFLICT (id) DO NOTHING`,
    [id]
  );
}

async function ensureReviewsTable() {
  await queryOnce(`
    CREATE TABLE IF NOT EXISTS reviews (
      id UUID PRIMARY KEY,
      patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
      appointment_id UUID UNIQUE REFERENCES appointments(id) ON DELETE SET NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `).catch(() => null);
}

export const getPatientDashboard = async (req: Request, res: Response) => {
  try {
    await ensurePatientProfileColumns();
    const id = patientId(req);
    await ensurePatientRow(id);

    const profile = await queryOne(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
              (u.google_subject IS NOT NULL) AS "isGoogleAccount",
              p.date_of_birth, p.address, p.sector, p.municipality, p.province,
              p.document_number, p.emergency_contact, p.emergency_phone,
              p.has_insurance, p.insurance_provider, p.insurance_number,
              p.whatsapp_reminders_enabled, p.whatsapp_consent_at
       FROM users u
       JOIN patients p ON p.id = u.id
       WHERE u.id = $1`,
      [id]
    );

    if (!profile) return fail(res, 404, 'Patient profile not found');

    const [nextAppointment, appointments, prescriptions, cancelledAppointments, counters] = await Promise.all([
      queryOne(
        `SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
                a.appointment_type, a.video_room_url, a.video_room_id,
                u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
                d.specialties, hc.name AS health_center_name
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN users u ON u.id = d.id
         LEFT JOIN health_centers hc ON hc.id = a.health_center_id
         WHERE a.patient_id = $1
           AND a.status IN ('scheduled', 'confirmed')
           AND (a.appointment_date > CURRENT_DATE OR (a.appointment_date = CURRENT_DATE AND a.appointment_time >= CURRENT_TIME))
         ORDER BY a.appointment_date ASC, a.appointment_time ASC
         LIMIT 1`,
        [id]
      ).catch(() => queryOne(
        `SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
                a.appointment_type, a.video_room_url, a.video_room_id,
                u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
                d.specialties, hc.name AS health_center_name
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN users u ON u.id = d.id
         LEFT JOIN health_centers hc ON hc.id = a.health_center_id
         WHERE a.patient_id = $1
           AND a.status = 'scheduled'
           AND (a.appointment_date > CURRENT_DATE OR (a.appointment_date = CURRENT_DATE AND a.appointment_time >= CURRENT_TIME))
         ORDER BY a.appointment_date ASC, a.appointment_time ASC
         LIMIT 1`,
        [id]
      )).catch(() => null),
      queryMany(
        `SELECT a.id, a.appointment_date, a.appointment_time, a.status, a.reason_for_visit,
                a.appointment_type, a.video_room_url, a.video_room_id,
                u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
                d.specialties, hc.name AS health_center_name
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN users u ON u.id = d.id
         LEFT JOIN health_centers hc ON hc.id = a.health_center_id
         WHERE a.patient_id = $1
         ORDER BY a.appointment_date DESC, a.appointment_time DESC
         LIMIT 5`,
        [id]
      ).catch(() => []),
      queryMany(
        `SELECT p.id, p.medications, p.status, p.issued_at, p.expiry_date, p.validation_code, p.diagnosis,
                u.first_name AS doctor_first_name, u.last_name AS doctor_last_name
         FROM prescriptions p
         JOIN users u ON u.id = p.doctor_id
         WHERE p.patient_id = $1
         ORDER BY COALESCE(p.issued_at, p.created_at) DESC
         LIMIT 5`,
        [id]
      ).catch(() => []),
      queryMany(
        `SELECT id, appointment_date, appointment_time
         FROM appointments
         WHERE patient_id = $1 AND status = 'cancelled'
         ORDER BY updated_at DESC
         LIMIT 3`,
        [id]
      ).catch(() => []),
      // Totales reales del portal: las listas de arriba están limitadas a 5 filas.
      queryOne(
        `SELECT
           (SELECT COUNT(*) FROM appointments a
             WHERE a.patient_id = $1
               AND a.status IN ('scheduled', 'confirmed')
               AND (a.appointment_date > CURRENT_DATE OR (a.appointment_date = CURRENT_DATE AND a.appointment_time >= CURRENT_TIME)))::int AS active_appointments,
           (SELECT COUNT(*) FROM appointments a WHERE a.patient_id = $1 AND a.status = 'completed')::int AS completed_visits,
           (SELECT COUNT(*) FROM prescriptions p WHERE p.patient_id = $1)::int AS prescriptions`,
        [id]
      ).catch(() => null),
    ]);

    const completeness = buildProfileCompleteness(profile);
    const notifications = [
      nextAppointment && {
        type: 'appointment',
        title: 'Proxima cita programada',
        message: `${normalizeDate(nextAppointment.appointment_date)} a las ${String(nextAppointment.appointment_time).slice(0, 5)}`,
      },
      prescriptions[0] && {
        type: 'prescription',
        title: 'Receta reciente disponible',
        message: mapMedicationNames(prescriptions[0]).slice(0, 2).join(', ') || 'Receta medica',
      },
      completeness.percentage < 100 && {
        type: 'profile',
        title: 'Perfil incompleto',
        message: `Completa tu perfil para mejorar tu atencion (${completeness.percentage}%).`,
      },
      ...cancelledAppointments.map((appointment) => ({
        type: 'cancelled',
        title: 'Cita cancelada',
        message: `${normalizeDate(appointment.appointment_date)} a las ${String(appointment.appointment_time).slice(0, 5)}`,
      })),
    ].filter(Boolean);

    return ok(res, {
        profile,
        profileCompleteness: completeness,
        isGoogleAccount: Boolean(profile.isGoogleAccount),
        counts: {
          activeAppointments: counters?.active_appointments ?? 0,
          completedVisits: counters?.completed_visits ?? 0,
          prescriptions: counters?.prescriptions ?? 0,
        },
        nextAppointment,
        appointments,
        prescriptions: prescriptions.map((prescription) => ({
          ...prescription,
          medicationNames: mapMedicationNames(prescription),
        })),
        notifications,
        payments: { available: false, status: 'not_configured' },
      });
  } catch (error) {
    console.error('Patient dashboard error:', error);
    return fail(res, 500, 'Error loading patient dashboard', error);
  }
};

export const getPatientAppointments = async (req: Request, res: Response) => {
  try {
    await ensureReviewsTable();
    const { status } = req.query;
    const params: any[] = [patientId(req)];
    let statusFilter = '';

    if (status && status !== 'all') {
      statusFilter = ` AND a.status = $${params.length + 1}`;
      params.push(status);
    }

    const appointments = await queryMany(
      `SELECT a.id, a.doctor_id, a.appointment_date, a.appointment_time, a.duration, a.status, a.reason_for_visit, a.notes,
              a.appointment_type, a.video_room_url, a.video_room_id,
              u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
              d.specialties, hc.name AS health_center_name, hc.address AS health_center_address,
              r.id AS review_id, r.rating AS review_rating
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users u ON u.id = d.id
       LEFT JOIN health_centers hc ON hc.id = a.health_center_id
       LEFT JOIN reviews r ON r.appointment_id = a.id
       WHERE a.patient_id = $1 ${statusFilter}
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      params
    );

    return ok(res, appointments);
  } catch (error) {
    console.error('Patient appointments error:', error);
    return fail(res, 500, 'Error loading patient appointments', error);
  }
};

export const reverseGeocodePatientLocation = async (req: Request, res: Response) => {
  const latitude = Number(req.query.lat);
  const longitude = Number(req.query.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return fail(res, 400, 'Coordenadas inválidas');
  }

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1&accept-language=es`, {
      headers: {
        'User-Agent': 'SaludClick/1.0 (contacto@saludclick.com.do)',
        Accept: 'application/json',
      },
    });
    if (!response.ok) return fail(res, 502, 'No se pudo consultar la ubicación');

    const result = await response.json() as { address?: Record<string, string> };
    const address = result.address || {};
    const municipality = address.municipality || address.city || address.town || address.village || address.county || '';
    const province = address.province || address.state_district || address.state || '';
    const sector = address.neighbourhood || address.suburb || address.quarter || address.city_district || '';

    return ok(res, { sector, municipality, province, latitude, longitude });
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return fail(res, 502, 'No se pudo identificar tu ubicación');
  }
};

export const confirmPatientAppointment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) return fail(res, 400, 'Invalid appointment id');

    const appointment = await queryOne(
      'SELECT * FROM appointments WHERE id = $1 AND patient_id = $2',
      [id, patientId(req)]
    );
    if (!appointment) return fail(res, 404, 'Appointment not found');
    if (appointment.status === 'cancelled') return fail(res, 409, 'Cannot confirm a cancelled appointment');
    if (appointment.status === 'completed') return fail(res, 409, 'Cannot confirm a completed appointment');

    const updated = await transaction(async (client) => {
      const result = await client.query(
        `UPDATE appointments
         SET status = 'confirmed', updated_at = NOW()
         WHERE id = $1 AND patient_id = $2
         RETURNING *`,
        [id, patientId(req)]
      );
      await auditClinicalAction(
        req,
        {
          action: 'patient_confirm',
          entity: 'appointments',
          entityId: id,
          patientId: patientId(req),
          doctorId: appointment.doctor_id,
          oldData: appointment,
          newData: result.rows[0],
        },
        client
      );
      return result.rows[0];
    });

    await notifyUser(appointment.doctor_id, {
      title: 'Paciente confirmó asistencia',
      body: 'Un paciente confirmó su cita desde el portal.',
      url: '/appointments',
      type: 'appointment',
      entityType: 'appointment',
      entityId: id,
      priority: 'normal',
    }).catch(() => null);

    return ok(res, updated, 'Appointment confirmed');
  } catch (error: any) {
    console.error('Confirm appointment error:', error);
    if (error?.code === '22P02' || error?.message?.includes('appointment_status')) {
      return fail(res, 409, 'Appointment confirmation status is not enabled in the database');
    }
    return fail(res, 500, 'Error confirming appointment', error);
  }
};

export const getPatientPrescriptions = async (req: Request, res: Response) => {
  try {
    const prescriptions = await queryMany(
      `SELECT p.*, u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
              d.specialties, d.license_number, hc.name AS health_center_name
       FROM prescriptions p
       JOIN users u ON u.id = p.doctor_id
       JOIN doctors d ON d.id = p.doctor_id
       LEFT JOIN health_centers hc ON hc.id = d.health_center_id
       WHERE p.patient_id = $1
       ORDER BY COALESCE(p.issued_at, p.created_at) DESC`,
      [patientId(req)]
    );

    res.json({
      success: true,
      data: prescriptions.map((prescription) => ({
        ...prescription,
        medicationNames: mapMedicationNames(prescription),
      })),
    });
  } catch (error) {
    console.error('Patient prescriptions error:', error);
    res.status(500).json({ success: false, message: 'Error loading patient prescriptions' });
  }
};

export const getPatientPrescriptionById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) return fail(res, 400, 'Invalid prescription id');

    const prescription = await queryOne(
      `SELECT p.*, u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
              pu.first_name AS patient_first_name, pu.last_name AS patient_last_name,
              d.specialties, d.license_number AS doctor_license_number,
              hc.name AS health_center_name, hc.address AS health_center_address, hc.phone AS health_center_phone
       FROM prescriptions p
       JOIN users u ON u.id = p.doctor_id
       JOIN users pu ON pu.id = p.patient_id
       JOIN doctors d ON d.id = p.doctor_id
       LEFT JOIN health_centers hc ON hc.id = d.health_center_id
       WHERE p.id = $1 AND p.patient_id = $2`,
      [id, patientId(req)]
    );

    if (!prescription) return fail(res, 404, 'Prescription not found');
    await auditClinicalAction(req, {
      action: 'patient_view',
      entity: 'prescriptions',
      entityId: id,
      patientId: patientId(req),
      doctorId: prescription.doctor_id,
    }).catch(() => null);

    return ok(res, prescription);
  } catch (error) {
    console.error('Patient prescription detail error:', error);
    return fail(res, 500, 'Error loading prescription', error);
  }
};

export const getPatientDocuments = async (req: Request, res: Response) => {
  try {
    const documents = await queryMany(
      `SELECT lo.id, lo.order_type, lo.diagnosis, lo.icd10_code, lo.studies, lo.notes, lo.status,
              lo.validation_code, lo.issued_at, lo.created_at,
              u.first_name AS doctor_first_name, u.last_name AS doctor_last_name,
              d.specialties, d.license_number, d.cmd_number,
              hc.name AS health_center_name
       FROM lab_orders lo
       JOIN users u ON u.id = lo.doctor_id
       JOIN doctors d ON d.id = lo.doctor_id
       LEFT JOIN health_centers hc ON hc.id = lo.health_center_id
       WHERE lo.patient_id = $1
         AND lo.order_type IN ('certificate', 'medical_constancy', 'referral', 'disability')
       ORDER BY COALESCE(lo.issued_at, lo.created_at) DESC`,
      [patientId(req)]
    );

    return ok(res, documents.map((document) => {
      const studies = typeof document.studies === 'string'
        ? JSON.parse(document.studies || '[]')
        : document.studies;
      const first = Array.isArray(studies) ? studies[0] || {} : {};
      return {
        ...document,
        documentTitle: first.name || getPatientDocumentTitle(document.order_type),
        documentCategory: first.category || '',
        documentText: first.instructions || document.notes || '',
      };
    }));
  } catch (error) {
    console.error('Patient documents error:', error);
    return fail(res, 500, 'Error loading patient documents', error);
  }
};

function getPatientDocumentTitle(orderType: string) {
  if (orderType === 'referral') return 'Referimiento medico';
  if (orderType === 'disability') return 'Incapacidad medica';
  if (orderType === 'medical_constancy') return 'Constancia medica';
  if (orderType === 'certificate') return 'Certificado medico';
  return 'Documento medico';
}

export const getPatientProfile = async (req: Request, res: Response) => {
  try {
    await ensurePatientProfileColumns();
    await ensurePatientRow(patientId(req));
    const profile = await queryOne(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.avatar,
              p.date_of_birth, p.gender, p.blood_type, p.address, p.city,
              p.sector, p.municipality, p.province,
              p.document_number, p.emergency_contact, p.emergency_phone,
              p.has_insurance, p.insurance_provider, p.insurance_number,
              p.whatsapp_reminders_enabled, p.whatsapp_consent_at
       FROM users u
       JOIN patients p ON p.id = u.id
       WHERE u.id = $1`,
      [patientId(req)]
    );

    if (!profile) return fail(res, 404, 'Patient profile not found');

    const allergies = await queryMany(
      `SELECT id, name, type, severity, reaction, notes, is_active, created_at
       FROM patient_allergies
       WHERE patient_id = $1 AND is_active = true
       ORDER BY created_at DESC`,
      [patientId(req)]
    ).catch(() => []);

    return ok(res, {
        ...profile,
        profileCompleteness: buildProfileCompleteness(profile),
        allergies,
      });
  } catch (error) {
    console.error('Patient profile error:', error);
    return fail(res, 500, 'Error loading patient profile', error);
  }
};

export const updatePatientProfile = async (req: Request, res: Response) => {
  try {
    await ensurePatientProfileColumns();
    const id = patientId(req);
    const {
      phone,
      address,
      sector,
      municipality,
      province,
      dateOfBirth,
      documentNumber,
      emergencyContact,
      emergencyPhone,
      hasInsurance,
      insuranceProvider,
      insuranceNumber,
      whatsappRemindersEnabled,
    } = req.body;

    const validationError = validatePatientProfileUpdate({ phone, emergencyPhone, dateOfBirth });
    if (validationError) return fail(res, 400, validationError);
    if (whatsappRemindersEnabled && !String(phone || '').replace(/\D/g, '')) {
      return fail(res, 400, 'Agrega un teléfono antes de activar los recordatorios por WhatsApp.');
    }

    const previous = await queryOne(
      `SELECT u.phone, p.address, p.sector, p.municipality, p.province, p.date_of_birth, p.document_number, p.emergency_contact, p.emergency_phone,
              p.has_insurance, p.insurance_provider, p.insurance_number,
              p.whatsapp_reminders_enabled, p.whatsapp_consent_at
       FROM users u JOIN patients p ON p.id = u.id WHERE u.id = $1`,
      [id]
    );
    if (!previous) return fail(res, 404, 'Patient profile not found');

    const updated = await transaction(async (client) => {
      await client.query('UPDATE users SET phone = $1, updated_at = NOW() WHERE id = $2', [phone || null, id]);
      const result = await client.query(
        `UPDATE patients
         SET address = $1,
             sector = $2,
             municipality = $3,
             province = $4,
             date_of_birth = $5,
             document_number = $6,
             emergency_contact = $7,
             emergency_phone = $8,
             has_insurance = $9,
             insurance_provider = $10,
             insurance_number = $11,
             whatsapp_reminders_enabled = $12,
             whatsapp_consent_at = CASE
               WHEN $12 = true AND whatsapp_reminders_enabled = false THEN CURRENT_TIMESTAMP
               WHEN $12 = false THEN NULL
               ELSE whatsapp_consent_at
             END
         WHERE id = $13
         RETURNING *`,
        [
          address || null,
          sector || null,
          municipality || null,
          province || null,
          dateOfBirth || null,
          documentNumber || null,
          emergencyContact || null,
          emergencyPhone || null,
          Boolean(hasInsurance),
          hasInsurance ? insuranceProvider || null : null,
          hasInsurance ? insuranceNumber || null : null,
          Boolean(whatsappRemindersEnabled),
          id,
        ]
      );
      await auditClinicalAction(
        req,
        {
          action: 'patient_update',
          entity: 'patients',
          entityId: id,
          patientId: id,
          oldData: previous,
          newData: { phone, ...result.rows[0] },
        },
        client
      );
      return result.rows[0];
    });

    return ok(res, updated, 'Profile updated');
  } catch (error) {
    console.error('Update patient profile error:', error);
    return fail(res, 500, 'Error updating patient profile', error);
  }
};
