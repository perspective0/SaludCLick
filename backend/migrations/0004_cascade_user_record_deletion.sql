ALTER TABLE public.appointments
  DROP CONSTRAINT IF EXISTS appointments_doctor_id_fkey;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;

ALTER TABLE public.appointments
  DROP CONSTRAINT IF EXISTS appointments_patient_id_fkey;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;

ALTER TABLE public.medical_records
  DROP CONSTRAINT IF EXISTS medical_records_appointment_id_fkey;
ALTER TABLE public.medical_records
  ADD CONSTRAINT medical_records_appointment_id_fkey
  FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;

ALTER TABLE public.medical_records
  DROP CONSTRAINT IF EXISTS medical_records_doctor_id_fkey;
ALTER TABLE public.medical_records
  ADD CONSTRAINT medical_records_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;

ALTER TABLE public.medical_records
  DROP CONSTRAINT IF EXISTS medical_records_patient_id_fkey;
ALTER TABLE public.medical_records
  ADD CONSTRAINT medical_records_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;

ALTER TABLE public.prescriptions
  DROP CONSTRAINT IF EXISTS prescriptions_doctor_id_fkey;
ALTER TABLE public.prescriptions
  ADD CONSTRAINT prescriptions_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;

ALTER TABLE public.prescriptions
  DROP CONSTRAINT IF EXISTS prescriptions_medical_record_id_fkey;
ALTER TABLE public.prescriptions
  ADD CONSTRAINT prescriptions_medical_record_id_fkey
  FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE CASCADE;

ALTER TABLE public.prescriptions
  DROP CONSTRAINT IF EXISTS prescriptions_patient_id_fkey;
ALTER TABLE public.prescriptions
  ADD CONSTRAINT prescriptions_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_appointment_id_fkey;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_appointment_id_fkey
  FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_doctor_id_fkey;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_doctor_id_fkey
  FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_patient_id_fkey;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_patient_id_fkey
  FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;
