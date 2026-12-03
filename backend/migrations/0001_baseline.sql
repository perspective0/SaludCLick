--
-- PostgreSQL database dump
--


-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: appointment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.appointment_status AS ENUM (
    'scheduled',
    'completed',
    'cancelled',
    'no-show',
    'confirmed',
    'waiting'
);


--
-- Name: prescription_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.prescription_status AS ENUM (
    'active',
    'expired',
    'used',
    'cancelled',
    'voided',
    'anulada',
    'vencida'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'patient',
    'doctor',
    'secretary',
    'admin'
);


--
-- Name: update_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admin_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_settings (
    section character varying(50) NOT NULL,
    settings jsonb NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: appointments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.appointments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    health_center_id uuid NOT NULL,
    appointment_date date NOT NULL,
    appointment_time time without time zone NOT NULL,
    duration integer DEFAULT 30,
    status public.appointment_status DEFAULT 'scheduled'::public.appointment_status,
    reason_for_visit text,
    notes text,
    canceled_at timestamp without time zone,
    canceled_by uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    appointment_type character varying(20) DEFAULT 'presencial'::character varying,
    video_room_url text,
    video_room_id uuid,
    consultation_price numeric(10,2),
    insurance_price_applied boolean DEFAULT false,
    queue_number integer,
    queue_status character varying(30) DEFAULT 'not_checked_in'::character varying,
    checked_in_at timestamp without time zone,
    called_at timestamp without time zone,
    started_at timestamp without time zone
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(80) NOT NULL,
    entity character varying(80) NOT NULL,
    entity_id uuid,
    patient_id uuid,
    doctor_id uuid,
    old_data jsonb,
    new_data jsonb,
    ip_address character varying(80),
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: consultation_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consultation_drafts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    appointment_id uuid,
    draft_data jsonb NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying,
    finalized_at timestamp without time zone,
    medical_record_id uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT consultation_drafts_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'finalized'::character varying, 'discarded'::character varying])::text[])))
);


--
-- Name: doctor_availability; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_availability (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doctor_id uuid NOT NULL,
    day_of_week integer NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    is_break boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    health_center_id uuid
);


--
-- Name: doctor_document_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_document_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doctor_id uuid NOT NULL,
    document_type character varying(40) NOT NULL,
    title character varying(255) NOT NULL,
    category character varying(255),
    content text NOT NULL,
    usage_count integer DEFAULT 0,
    last_used_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctor_health_centers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_health_centers (
    doctor_id uuid NOT NULL,
    health_center_id uuid NOT NULL,
    is_primary boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctor_medicamento_favoritos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_medicamento_favoritos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doctor_id uuid NOT NULL,
    medicamento_id uuid NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctor_patient_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_patient_links (
    doctor_id uuid NOT NULL,
    patient_id uuid NOT NULL,
    linked_by uuid,
    source character varying(30) DEFAULT 'manual'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctor_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doctor_id uuid NOT NULL,
    period_month date NOT NULL,
    due_date date NOT NULL,
    grace_until date NOT NULL,
    amount numeric(10,2) DEFAULT 0,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    paid_at timestamp without time zone,
    payment_method character varying(50),
    reference character varying(120),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: doctor_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctor_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(50),
    clinic character varying(255),
    license_number character varying(100),
    message text,
    status character varying(50) DEFAULT 'pending'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    first_name character varying(100),
    last_name character varying(100),
    specialty character varying(160),
    exequatur character varying(100),
    verification_status character varying(30) DEFAULT 'pending_review'::character varying,
    verification_score integer DEFAULT 0,
    verification_source text,
    verification_message text,
    verification_checked_at timestamp without time zone,
    verification_payload jsonb,
    manual_verification_status character varying(30),
    manual_verification_notes text,
    manual_verified_by uuid,
    manual_verified_at timestamp without time zone,
    requested_health_center_id uuid,
    requested_health_center_mode character varying(30) DEFAULT 'existing'::character varying,
    document_number character varying(50),
    id_front_image text,
    id_back_image text,
    exequatur_image text,
    specialty_proof_image text
);


--
-- Name: doctors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.doctors (
    id uuid NOT NULL,
    health_center_id uuid NOT NULL,
    license_number character varying(50) NOT NULL,
    years_experience integer,
    bio text,
    consultation_price numeric(10,2),
    is_verified boolean DEFAULT false,
    specialties text[],
    average_rating numeric(3,2) DEFAULT 0,
    consultation_duration integer DEFAULT 30,
    teleconsultation_enabled boolean DEFAULT false,
    vacation_mode boolean DEFAULT false,
    document_number character varying(50),
    id_front_image text,
    id_back_image text,
    exequatur_image text,
    specialty_proof_image text,
    documents_submitted_at timestamp without time zone,
    prescription_logo text,
    cmd_number character varying(80),
    prescription_seal text,
    featured_on_home boolean DEFAULT false,
    accepted_insurances text[] DEFAULT '{}'::text[],
    insured_consultation_price numeric(10,2)
);


--
-- Name: email_verification_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_verification_tokens (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(64) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: feedback_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feedback_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    type character varying(30) NOT NULL,
    audience character varying(30) DEFAULT 'general'::character varying NOT NULL,
    subject character varying(160) NOT NULL,
    message text NOT NULL,
    status character varying(30) DEFAULT 'new'::character varying NOT NULL,
    admin_response text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    resolved_at timestamp without time zone
);


--
-- Name: health_centers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.health_centers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    address text NOT NULL,
    city character varying(100) NOT NULL,
    state character varying(100),
    postal_code character varying(10),
    phone character varying(20),
    email character varying(255),
    image character varying(255),
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: icd10_catalog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.icd10_catalog (
    code character varying(12) NOT NULL,
    description text NOT NULL,
    chapter character varying(80),
    block character varying(40),
    keywords text[] DEFAULT '{}'::text[],
    search_text text,
    is_active boolean DEFAULT true,
    source character varying(120),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    description_es text,
    description_en text
);


--
-- Name: lab_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lab_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    medical_record_id uuid,
    laboratory_id uuid,
    health_center_id uuid,
    order_type character varying(30) DEFAULT 'laboratory'::character varying NOT NULL,
    diagnosis text,
    priority character varying(20) DEFAULT 'normal'::character varying NOT NULL,
    studies jsonb NOT NULL,
    notes text,
    status character varying(30) DEFAULT 'active'::character varying NOT NULL,
    validation_code character varying(64) NOT NULL,
    issued_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    cancelled_at timestamp without time zone,
    cancelled_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    digital_seal_enabled boolean DEFAULT false,
    icd10_code character varying(20),
    CONSTRAINT lab_orders_order_type_check CHECK (((order_type)::text = ANY ((ARRAY['laboratory'::character varying, 'imaging'::character varying, 'procedure'::character varying, 'referral'::character varying, 'disability'::character varying, 'certificate'::character varying, 'medical_constancy'::character varying])::text[]))),
    CONSTRAINT lab_orders_priority_check CHECK (((priority)::text = ANY ((ARRAY['routine'::character varying, 'normal'::character varying, 'urgent'::character varying])::text[])))
);


--
-- Name: laboratories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.laboratories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    address text NOT NULL,
    city character varying(100) NOT NULL,
    state character varying(100),
    postal_code character varying(10),
    phone character varying(20),
    email character varying(255),
    website character varying(255),
    image character varying(255),
    description text,
    services text[] DEFAULT '{}'::text[],
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: medical_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medical_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    appointment_id uuid,
    diagnosis text NOT NULL,
    treatment text,
    symptoms text,
    vital_signs jsonb,
    notes text,
    files text[],
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    icd10_code character varying(20)
);


--
-- Name: medicamento_advertencias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medicamento_advertencias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    medicamento_id uuid NOT NULL,
    tipo character varying(40) NOT NULL,
    severidad character varying(40) DEFAULT 'media'::character varying NOT NULL,
    mensaje text NOT NULL,
    recomendacion text,
    bloqueo boolean DEFAULT false,
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: medicamento_posologias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medicamento_posologias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    medicamento_id uuid NOT NULL,
    grupo_paciente character varying(40) NOT NULL,
    dosis_sugerida text,
    frecuencia character varying(140),
    duracion character varying(140),
    dosis_maxima text,
    notas text,
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: medicamento_prescription_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medicamento_prescription_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doctor_id uuid NOT NULL,
    patient_id uuid,
    medicamento_id uuid,
    prescription_id uuid,
    fecha_prescripcion timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: medicamentos_vademecum; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.medicamentos_vademecum (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nombre_comercial character varying(180) NOT NULL,
    principio_activo character varying(220) NOT NULL,
    concentracion character varying(120),
    forma_farmaceutica character varying(120),
    presentacion character varying(180),
    via_administracion character varying(100),
    laboratorio character varying(160),
    categoria_farmacologica character varying(160),
    requiere_receta boolean DEFAULT true,
    controlado boolean DEFAULT false,
    otc boolean DEFAULT false,
    registro_sanitario character varying(120),
    disponible_rd boolean DEFAULT true,
    activo boolean DEFAULT true,
    source character varying(120) DEFAULT 'manual'::character varying,
    search_text text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    title character varying(160) NOT NULL,
    body text NOT NULL,
    url text,
    read_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    role character varying(30),
    type character varying(40) DEFAULT 'general'::character varying,
    message text,
    entity_type character varying(60),
    entity_id uuid,
    status character varying(20) DEFAULT 'unread'::character varying,
    priority character varying(20) DEFAULT 'normal'::character varying,
    channel character varying(30) DEFAULT 'in_app'::character varying,
    provider_status character varying(40),
    provider_response jsonb,
    scheduled_for timestamp without time zone,
    sent_at timestamp without time zone
);


--
-- Name: patient_allergies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_allergies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    name character varying(160) NOT NULL,
    type character varying(80),
    severity character varying(40),
    reaction text,
    notes text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: patient_antecedents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_antecedents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    personal_history text,
    family_history text,
    surgical_history text,
    habits text,
    chronic_diseases text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: patient_diagnoses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_diagnoses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    medical_record_id uuid,
    diagnosis text NOT NULL,
    icd10_code character varying(20),
    status character varying(40) DEFAULT 'active'::character varying,
    diagnosis_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: patient_medications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patient_medications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    medication character varying(180) NOT NULL,
    dosage character varying(120),
    frequency character varying(120),
    start_date date,
    end_date date,
    prescribed_by character varying(180),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: patients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.patients (
    id uuid NOT NULL,
    date_of_birth date,
    gender character varying(10),
    blood_type character varying(5),
    address text,
    city character varying(100),
    medical_history text,
    emergency_contact character varying(255),
    emergency_phone character varying(20),
    insurance_provider character varying(255),
    insurance_number character varying(255),
    document_number character varying(30),
    has_insurance boolean DEFAULT false,
    whatsapp_reminders_enabled boolean DEFAULT false NOT NULL,
    whatsapp_consent_at timestamp with time zone,
    sector character varying(150),
    municipality character varying(150),
    province character varying(150),
    manual_patient_created_by_doctor_id uuid,
    manual_patient_created_at timestamp without time zone,
    account_claimed_at timestamp without time zone
);


--
-- Name: pending_patient_claims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_patient_claims (
    email character varying(255) NOT NULL,
    user_id uuid NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    phone character varying(30),
    document_number character varying(30),
    has_insurance boolean DEFAULT false,
    insurance_provider character varying(255),
    insurance_number character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: prescriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.prescriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    medical_record_id uuid NOT NULL,
    medications jsonb NOT NULL,
    notes text,
    expiry_date date,
    status public.prescription_status DEFAULT 'active'::public.prescription_status,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    diagnosis text,
    issued_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    validation_code character varying(64),
    doctor_signature text,
    doctor_seal text,
    license_number character varying(80),
    cancelled_at timestamp without time zone,
    cancelled_reason text,
    health_center_id uuid,
    digital_seal_enabled boolean DEFAULT false,
    document_hash character varying(128),
    document_hash_algorithm character varying(20) DEFAULT 'SHA-256'::character varying,
    document_hash_generated_at timestamp without time zone
);


--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_used_at timestamp without time zone
);


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    appointment_id uuid,
    rating integer NOT NULL,
    comment text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


--
-- Name: revoked_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.revoked_sessions (
    jti character varying(64) NOT NULL,
    user_id uuid,
    expires_at bigint NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: secretaries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.secretaries (
    id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: study_catalog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_catalog (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    study_type character varying(30) DEFAULT 'laboratory'::character varying NOT NULL,
    area character varying(120),
    preparation text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT study_catalog_study_type_check CHECK (((study_type)::text = ANY ((ARRAY['laboratory'::character varying, 'imaging'::character varying, 'procedure'::character varying])::text[])))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    role public.user_role DEFAULT 'patient'::public.user_role NOT NULL,
    phone character varying(20),
    avatar text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    deleted_at timestamp without time zone,
    google_subject character varying(255),
    email_verified_at timestamp without time zone
);


--
-- Name: vital_signs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vital_signs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    patient_id uuid NOT NULL,
    doctor_id uuid NOT NULL,
    medical_record_id uuid,
    blood_pressure character varying(20),
    heart_rate integer,
    respiratory_rate integer,
    temperature numeric(4,1),
    oxygen_saturation numeric(5,2),
    weight numeric(6,2),
    height numeric(6,2),
    bmi numeric(5,2),
    measured_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: admin_settings admin_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_settings
    ADD CONSTRAINT admin_settings_pkey PRIMARY KEY (section);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: appointments appointments_type_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.appointments
    ADD CONSTRAINT appointments_type_check CHECK (((appointment_type)::text = ANY ((ARRAY['presencial'::character varying, 'teleconsulta'::character varying])::text[]))) NOT VALID;


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: consultation_drafts consultation_drafts_patient_id_doctor_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_patient_id_doctor_id_key UNIQUE (patient_id, doctor_id);


--
-- Name: consultation_drafts consultation_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_pkey PRIMARY KEY (id);


--
-- Name: doctor_availability doctor_availability_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_availability
    ADD CONSTRAINT doctor_availability_pkey PRIMARY KEY (id);


--
-- Name: doctor_document_templates doctor_document_templates_doctor_id_document_type_title_con_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_document_templates
    ADD CONSTRAINT doctor_document_templates_doctor_id_document_type_title_con_key UNIQUE (doctor_id, document_type, title, content);


--
-- Name: doctor_document_templates doctor_document_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_document_templates
    ADD CONSTRAINT doctor_document_templates_pkey PRIMARY KEY (id);


--
-- Name: doctor_health_centers doctor_health_centers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_health_centers
    ADD CONSTRAINT doctor_health_centers_pkey PRIMARY KEY (doctor_id, health_center_id);


--
-- Name: doctor_medicamento_favoritos doctor_medicamento_favoritos_doctor_id_medicamento_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_medicamento_favoritos
    ADD CONSTRAINT doctor_medicamento_favoritos_doctor_id_medicamento_id_key UNIQUE (doctor_id, medicamento_id);


--
-- Name: doctor_medicamento_favoritos doctor_medicamento_favoritos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_medicamento_favoritos
    ADD CONSTRAINT doctor_medicamento_favoritos_pkey PRIMARY KEY (id);


--
-- Name: doctor_patient_links doctor_patient_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_patient_links
    ADD CONSTRAINT doctor_patient_links_pkey PRIMARY KEY (doctor_id, patient_id);


--
-- Name: doctor_payments doctor_payments_doctor_id_period_month_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_payments
    ADD CONSTRAINT doctor_payments_doctor_id_period_month_key UNIQUE (doctor_id, period_month);


--
-- Name: doctor_payments doctor_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_payments
    ADD CONSTRAINT doctor_payments_pkey PRIMARY KEY (id);


--
-- Name: doctor_requests doctor_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_requests
    ADD CONSTRAINT doctor_requests_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_license_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_license_number_key UNIQUE (license_number);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: email_verification_tokens email_verification_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verification_tokens
    ADD CONSTRAINT email_verification_tokens_pkey PRIMARY KEY (id);


--
-- Name: email_verification_tokens email_verification_tokens_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verification_tokens
    ADD CONSTRAINT email_verification_tokens_token_hash_key UNIQUE (token_hash);


--
-- Name: feedback_items feedback_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_items
    ADD CONSTRAINT feedback_items_pkey PRIMARY KEY (id);


--
-- Name: health_centers health_centers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.health_centers
    ADD CONSTRAINT health_centers_pkey PRIMARY KEY (id);


--
-- Name: icd10_catalog icd10_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.icd10_catalog
    ADD CONSTRAINT icd10_catalog_pkey PRIMARY KEY (code);


--
-- Name: lab_orders lab_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_pkey PRIMARY KEY (id);


--
-- Name: lab_orders lab_orders_validation_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_validation_code_key UNIQUE (validation_code);


--
-- Name: laboratories laboratories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.laboratories
    ADD CONSTRAINT laboratories_pkey PRIMARY KEY (id);


--
-- Name: medical_records medical_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_pkey PRIMARY KEY (id);


--
-- Name: medicamento_advertencias medicamento_advertencias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_advertencias
    ADD CONSTRAINT medicamento_advertencias_pkey PRIMARY KEY (id);


--
-- Name: medicamento_posologias medicamento_posologias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_posologias
    ADD CONSTRAINT medicamento_posologias_pkey PRIMARY KEY (id);


--
-- Name: medicamento_prescription_history medicamento_prescription_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_prescription_history
    ADD CONSTRAINT medicamento_prescription_history_pkey PRIMARY KEY (id);


--
-- Name: medicamentos_vademecum medicamentos_vademecum_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamentos_vademecum
    ADD CONSTRAINT medicamentos_vademecum_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: patient_allergies patient_allergies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_allergies
    ADD CONSTRAINT patient_allergies_pkey PRIMARY KEY (id);


--
-- Name: patient_antecedents patient_antecedents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_antecedents
    ADD CONSTRAINT patient_antecedents_pkey PRIMARY KEY (id);


--
-- Name: patient_diagnoses patient_diagnoses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_diagnoses
    ADD CONSTRAINT patient_diagnoses_pkey PRIMARY KEY (id);


--
-- Name: patient_medications patient_medications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_medications
    ADD CONSTRAINT patient_medications_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: pending_patient_claims pending_patient_claims_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_patient_claims
    ADD CONSTRAINT pending_patient_claims_pkey PRIMARY KEY (email);


--
-- Name: prescriptions prescriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_endpoint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);


--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: revoked_sessions revoked_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.revoked_sessions
    ADD CONSTRAINT revoked_sessions_pkey PRIMARY KEY (jti);


--
-- Name: secretaries secretaries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secretaries
    ADD CONSTRAINT secretaries_pkey PRIMARY KEY (id, doctor_id);


--
-- Name: study_catalog study_catalog_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_catalog
    ADD CONSTRAINT study_catalog_name_key UNIQUE (name);


--
-- Name: study_catalog study_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_catalog
    ADD CONSTRAINT study_catalog_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: vital_signs vital_signs_height_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.vital_signs
    ADD CONSTRAINT vital_signs_height_check CHECK (((height IS NULL) OR (height > (0)::numeric))) NOT VALID;


--
-- Name: vital_signs vital_signs_o2_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.vital_signs
    ADD CONSTRAINT vital_signs_o2_check CHECK (((oxygen_saturation IS NULL) OR ((oxygen_saturation >= (0)::numeric) AND (oxygen_saturation <= (100)::numeric)))) NOT VALID;


--
-- Name: vital_signs vital_signs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vital_signs
    ADD CONSTRAINT vital_signs_pkey PRIMARY KEY (id);


--
-- Name: vital_signs vital_signs_temperature_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.vital_signs
    ADD CONSTRAINT vital_signs_temperature_check CHECK (((temperature IS NULL) OR ((temperature >= (30)::numeric) AND (temperature <= (45)::numeric)))) NOT VALID;


--
-- Name: vital_signs vital_signs_weight_check; Type: CHECK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE public.vital_signs
    ADD CONSTRAINT vital_signs_weight_check CHECK (((weight IS NULL) OR (weight > (0)::numeric))) NOT VALID;


--
-- Name: idx_appointments_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_date ON public.appointments USING btree (appointment_date);


--
-- Name: idx_appointments_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_doctor ON public.appointments USING btree (doctor_id);


--
-- Name: idx_appointments_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_patient ON public.appointments USING btree (patient_id);


--
-- Name: idx_appointments_queue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_queue ON public.appointments USING btree (doctor_id, appointment_date, health_center_id, queue_status, queue_number);


--
-- Name: idx_appointments_video_room; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_appointments_video_room ON public.appointments USING btree (video_room_id);


--
-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);


--
-- Name: idx_audit_logs_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created ON public.audit_logs USING btree (created_at);


--
-- Name: idx_audit_logs_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_doctor ON public.audit_logs USING btree (doctor_id);


--
-- Name: idx_audit_logs_entity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_entity ON public.audit_logs USING btree (entity);


--
-- Name: idx_audit_logs_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_patient ON public.audit_logs USING btree (patient_id);


--
-- Name: idx_consultation_drafts_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consultation_drafts_created ON public.consultation_drafts USING btree (created_at);


--
-- Name: idx_consultation_drafts_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consultation_drafts_doctor ON public.consultation_drafts USING btree (doctor_id);


--
-- Name: idx_consultation_drafts_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consultation_drafts_patient ON public.consultation_drafts USING btree (patient_id);


--
-- Name: idx_consultation_drafts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consultation_drafts_status ON public.consultation_drafts USING btree (status);


--
-- Name: idx_doctor_availability_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctor_availability_center ON public.doctor_availability USING btree (health_center_id);


--
-- Name: idx_doctor_document_templates_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctor_document_templates_doctor ON public.doctor_document_templates USING btree (doctor_id);


--
-- Name: idx_doctor_document_templates_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctor_document_templates_type ON public.doctor_document_templates USING btree (document_type);


--
-- Name: idx_doctor_health_centers_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctor_health_centers_center ON public.doctor_health_centers USING btree (health_center_id);


--
-- Name: idx_doctor_health_centers_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctor_health_centers_doctor ON public.doctor_health_centers USING btree (doctor_id);


--
-- Name: idx_doctors_health_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_health_center ON public.doctors USING btree (health_center_id);


--
-- Name: idx_doctors_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_doctors_user_id ON public.doctors USING btree (id);


--
-- Name: idx_email_verification_tokens_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_email_verification_tokens_user ON public.email_verification_tokens USING btree (user_id);


--
-- Name: idx_icd10_catalog_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_icd10_catalog_active ON public.icd10_catalog USING btree (is_active);


--
-- Name: idx_icd10_catalog_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_icd10_catalog_code ON public.icd10_catalog USING btree (code);


--
-- Name: idx_icd10_catalog_search_text; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_icd10_catalog_search_text ON public.icd10_catalog USING gin (to_tsvector('spanish'::regconfig, COALESCE(search_text, ''::text)));


--
-- Name: idx_lab_orders_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_code ON public.lab_orders USING btree (validation_code);


--
-- Name: idx_lab_orders_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_doctor ON public.lab_orders USING btree (doctor_id);


--
-- Name: idx_lab_orders_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lab_orders_patient ON public.lab_orders USING btree (patient_id);


--
-- Name: idx_laboratories_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_laboratories_active ON public.laboratories USING btree (is_active);


--
-- Name: idx_laboratories_city; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_laboratories_city ON public.laboratories USING btree (city);


--
-- Name: idx_medical_records_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_doctor ON public.medical_records USING btree (doctor_id);


--
-- Name: idx_medical_records_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medical_records_patient ON public.medical_records USING btree (patient_id);


--
-- Name: idx_medicamentos_vademecum_active_rd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medicamentos_vademecum_active_rd ON public.medicamentos_vademecum USING btree (activo, disponible_rd);


--
-- Name: idx_medicamentos_vademecum_search; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_medicamentos_vademecum_search ON public.medicamentos_vademecum USING gin (to_tsvector('spanish'::regconfig, COALESCE(search_text, ''::text)));


--
-- Name: idx_notifications_entity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_entity ON public.notifications USING btree (entity_type, entity_id);


--
-- Name: idx_notifications_scheduled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_scheduled ON public.notifications USING btree (scheduled_for);


--
-- Name: idx_notifications_user_status_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_status_created ON public.notifications USING btree (user_id, status, created_at);


--
-- Name: idx_notifications_user_type_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_type_created ON public.notifications USING btree (user_id, type, created_at);


--
-- Name: idx_patient_allergies_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_allergies_created ON public.patient_allergies USING btree (created_at);


--
-- Name: idx_patient_allergies_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_allergies_doctor ON public.patient_allergies USING btree (doctor_id);


--
-- Name: idx_patient_allergies_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_allergies_patient ON public.patient_allergies USING btree (patient_id);


--
-- Name: idx_patient_antecedents_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_antecedents_created ON public.patient_antecedents USING btree (created_at);


--
-- Name: idx_patient_antecedents_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_antecedents_doctor ON public.patient_antecedents USING btree (doctor_id);


--
-- Name: idx_patient_antecedents_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_antecedents_patient ON public.patient_antecedents USING btree (patient_id);


--
-- Name: idx_patient_diagnoses_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_diagnoses_created ON public.patient_diagnoses USING btree (created_at);


--
-- Name: idx_patient_diagnoses_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_diagnoses_doctor ON public.patient_diagnoses USING btree (doctor_id);


--
-- Name: idx_patient_diagnoses_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_diagnoses_patient ON public.patient_diagnoses USING btree (patient_id);


--
-- Name: idx_patient_diagnoses_record; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_diagnoses_record ON public.patient_diagnoses USING btree (medical_record_id);


--
-- Name: idx_patient_medications_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_medications_created ON public.patient_medications USING btree (created_at);


--
-- Name: idx_patient_medications_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_medications_doctor ON public.patient_medications USING btree (doctor_id);


--
-- Name: idx_patient_medications_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patient_medications_patient ON public.patient_medications USING btree (patient_id);


--
-- Name: idx_patients_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_patients_user_id ON public.patients USING btree (id);


--
-- Name: idx_pending_patient_claims_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pending_patient_claims_user ON public.pending_patient_claims USING btree (user_id);


--
-- Name: idx_prescriptions_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_created ON public.prescriptions USING btree (created_at);


--
-- Name: idx_prescriptions_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_doctor ON public.prescriptions USING btree (doctor_id);


--
-- Name: idx_prescriptions_health_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_health_center ON public.prescriptions USING btree (health_center_id);


--
-- Name: idx_prescriptions_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_patient ON public.prescriptions USING btree (patient_id);


--
-- Name: idx_prescriptions_record; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_record ON public.prescriptions USING btree (medical_record_id);


--
-- Name: idx_prescriptions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_prescriptions_status ON public.prescriptions USING btree (status);


--
-- Name: idx_prescriptions_validation_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_prescriptions_validation_code ON public.prescriptions USING btree (validation_code);


--
-- Name: idx_push_subscriptions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_push_subscriptions_user ON public.push_subscriptions USING btree (user_id);


--
-- Name: idx_reviews_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reviews_doctor ON public.reviews USING btree (doctor_id);


--
-- Name: idx_revoked_sessions_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_revoked_sessions_expires ON public.revoked_sessions USING btree (expires_at);


--
-- Name: idx_study_catalog_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_catalog_active ON public.study_catalog USING btree (is_active);


--
-- Name: idx_study_catalog_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_study_catalog_type ON public.study_catalog USING btree (study_type);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_vital_signs_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vital_signs_created ON public.vital_signs USING btree (created_at);


--
-- Name: idx_vital_signs_doctor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vital_signs_doctor ON public.vital_signs USING btree (doctor_id);


--
-- Name: idx_vital_signs_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vital_signs_patient ON public.vital_signs USING btree (patient_id);


--
-- Name: idx_vital_signs_record; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vital_signs_record ON public.vital_signs USING btree (medical_record_id);


--
-- Name: uq_medicamentos_vademecum_identity; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_medicamentos_vademecum_identity ON public.medicamentos_vademecum USING btree (lower((nombre_comercial)::text), lower((principio_activo)::text), COALESCE(lower((concentracion)::text), ''::text), COALESCE(lower((forma_farmaceutica)::text), ''::text));


--
-- Name: uq_pending_patient_claims_patient; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_pending_patient_claims_patient ON public.pending_patient_claims USING btree (user_id);


--
-- Name: appointments update_appointments_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_appointments_timestamp BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: health_centers update_health_centers_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_health_centers_timestamp BEFORE UPDATE ON public.health_centers FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: medical_records update_medical_records_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_medical_records_timestamp BEFORE UPDATE ON public.medical_records FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: prescriptions update_prescriptions_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_prescriptions_timestamp BEFORE UPDATE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: reviews update_reviews_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_reviews_timestamp BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: users update_users_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_users_timestamp BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();


--
-- Name: appointments appointments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id);


--
-- Name: appointments appointments_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id);


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: audit_logs audit_logs_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: consultation_drafts consultation_drafts_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;


--
-- Name: consultation_drafts consultation_drafts_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: consultation_drafts consultation_drafts_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE SET NULL;


--
-- Name: consultation_drafts consultation_drafts_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_drafts
    ADD CONSTRAINT consultation_drafts_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: doctor_availability doctor_availability_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_availability
    ADD CONSTRAINT doctor_availability_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_availability doctor_availability_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_availability
    ADD CONSTRAINT doctor_availability_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id) ON DELETE CASCADE;


--
-- Name: doctor_document_templates doctor_document_templates_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_document_templates
    ADD CONSTRAINT doctor_document_templates_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_health_centers doctor_health_centers_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_health_centers
    ADD CONSTRAINT doctor_health_centers_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_health_centers doctor_health_centers_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_health_centers
    ADD CONSTRAINT doctor_health_centers_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id) ON DELETE CASCADE;


--
-- Name: doctor_medicamento_favoritos doctor_medicamento_favoritos_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_medicamento_favoritos
    ADD CONSTRAINT doctor_medicamento_favoritos_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_medicamento_favoritos doctor_medicamento_favoritos_medicamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_medicamento_favoritos
    ADD CONSTRAINT doctor_medicamento_favoritos_medicamento_id_fkey FOREIGN KEY (medicamento_id) REFERENCES public.medicamentos_vademecum(id) ON DELETE CASCADE;


--
-- Name: doctor_patient_links doctor_patient_links_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_patient_links
    ADD CONSTRAINT doctor_patient_links_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_patient_links doctor_patient_links_linked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_patient_links
    ADD CONSTRAINT doctor_patient_links_linked_by_fkey FOREIGN KEY (linked_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: doctor_patient_links doctor_patient_links_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_patient_links
    ADD CONSTRAINT doctor_patient_links_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: doctor_payments doctor_payments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_payments
    ADD CONSTRAINT doctor_payments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: doctor_requests doctor_requests_requested_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctor_requests
    ADD CONSTRAINT doctor_requests_requested_health_center_id_fkey FOREIGN KEY (requested_health_center_id) REFERENCES public.health_centers(id) ON DELETE SET NULL;


--
-- Name: doctors doctors_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id);


--
-- Name: doctors doctors_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: email_verification_tokens email_verification_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_verification_tokens
    ADD CONSTRAINT email_verification_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: feedback_items feedback_items_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feedback_items
    ADD CONSTRAINT feedback_items_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: lab_orders lab_orders_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_laboratory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_laboratory_id_fkey FOREIGN KEY (laboratory_id) REFERENCES public.laboratories(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE SET NULL;


--
-- Name: lab_orders lab_orders_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lab_orders
    ADD CONSTRAINT lab_orders_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: medical_records medical_records_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id);


--
-- Name: medical_records medical_records_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id);


--
-- Name: medical_records medical_records_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medical_records
    ADD CONSTRAINT medical_records_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: medicamento_advertencias medicamento_advertencias_medicamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_advertencias
    ADD CONSTRAINT medicamento_advertencias_medicamento_id_fkey FOREIGN KEY (medicamento_id) REFERENCES public.medicamentos_vademecum(id) ON DELETE CASCADE;


--
-- Name: medicamento_posologias medicamento_posologias_medicamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_posologias
    ADD CONSTRAINT medicamento_posologias_medicamento_id_fkey FOREIGN KEY (medicamento_id) REFERENCES public.medicamentos_vademecum(id) ON DELETE CASCADE;


--
-- Name: medicamento_prescription_history medicamento_prescription_history_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_prescription_history
    ADD CONSTRAINT medicamento_prescription_history_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: medicamento_prescription_history medicamento_prescription_history_medicamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_prescription_history
    ADD CONSTRAINT medicamento_prescription_history_medicamento_id_fkey FOREIGN KEY (medicamento_id) REFERENCES public.medicamentos_vademecum(id) ON DELETE SET NULL;


--
-- Name: medicamento_prescription_history medicamento_prescription_history_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_prescription_history
    ADD CONSTRAINT medicamento_prescription_history_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE SET NULL;


--
-- Name: medicamento_prescription_history medicamento_prescription_history_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.medicamento_prescription_history
    ADD CONSTRAINT medicamento_prescription_history_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: patient_allergies patient_allergies_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_allergies
    ADD CONSTRAINT patient_allergies_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: patient_allergies patient_allergies_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_allergies
    ADD CONSTRAINT patient_allergies_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: patient_antecedents patient_antecedents_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_antecedents
    ADD CONSTRAINT patient_antecedents_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: patient_antecedents patient_antecedents_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_antecedents
    ADD CONSTRAINT patient_antecedents_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: patient_diagnoses patient_diagnoses_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_diagnoses
    ADD CONSTRAINT patient_diagnoses_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: patient_diagnoses patient_diagnoses_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_diagnoses
    ADD CONSTRAINT patient_diagnoses_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE SET NULL;


--
-- Name: patient_diagnoses patient_diagnoses_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_diagnoses
    ADD CONSTRAINT patient_diagnoses_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: patient_medications patient_medications_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_medications
    ADD CONSTRAINT patient_medications_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: patient_medications patient_medications_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patient_medications
    ADD CONSTRAINT patient_medications_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: patients patients_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: patients patients_manual_patient_created_by_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_manual_patient_created_by_doctor_id_fkey FOREIGN KEY (manual_patient_created_by_doctor_id) REFERENCES public.doctors(id) ON DELETE SET NULL;


--
-- Name: pending_patient_claims pending_patient_claims_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_patient_claims
    ADD CONSTRAINT pending_patient_claims_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: prescriptions prescriptions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id);


--
-- Name: prescriptions prescriptions_health_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_health_center_id_fkey FOREIGN KEY (health_center_id) REFERENCES public.health_centers(id) ON DELETE SET NULL;


--
-- Name: prescriptions prescriptions_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id);


--
-- Name: prescriptions prescriptions_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id);


--
-- Name: reviews reviews_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id);


--
-- Name: reviews reviews_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id);


--
-- Name: secretaries secretaries_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secretaries
    ADD CONSTRAINT secretaries_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: secretaries secretaries_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.secretaries
    ADD CONSTRAINT secretaries_id_fkey FOREIGN KEY (id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: vital_signs vital_signs_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vital_signs
    ADD CONSTRAINT vital_signs_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON DELETE CASCADE;


--
-- Name: vital_signs vital_signs_medical_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vital_signs
    ADD CONSTRAINT vital_signs_medical_record_id_fkey FOREIGN KEY (medical_record_id) REFERENCES public.medical_records(id) ON DELETE SET NULL;


--
-- Name: vital_signs vital_signs_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vital_signs
    ADD CONSTRAINT vital_signs_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


