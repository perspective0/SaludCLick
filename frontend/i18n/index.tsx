'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';

export type Locale = 'es' | 'en';

const STORAGE_KEY = 'saludclick_locale';

const messages = {
  es: { language: 'Cambiar idioma', spanish: 'Cambiar a español', english: 'Cambiar a inglés', login: 'Iniciar sesión', register: 'Registrarse', home: 'Inicio', searchDoctors: 'Buscar médicos', howItWorks: 'Cómo funciona', forDoctors: 'Para médicos', helpCenter: 'Ayuda', bookAppointment: 'Agendar cita', closeNotice: 'Cerrar aviso', installTitle: 'Lleva SaludClick contigo', installIos: 'Puedes guardarlo en tu iPhone. Toca Compartir y luego elige “Añadir a pantalla de inicio”.', installDevice: 'Guárdalo en tu dispositivo y abre SaludClick como cualquier otra aplicación.', installButton: 'Instalar SaludClick', or: 'o' },
  en: { language: 'Change language', spanish: 'Switch to Spanish', english: 'Switch to English', login: 'Sign in', register: 'Create account', home: 'Home', searchDoctors: 'Find doctors', howItWorks: 'How it works', forDoctors: 'For doctors', helpCenter: 'Help', bookAppointment: 'Book appointment', closeNotice: 'Close notice', installTitle: 'Take SaludClick with you', installIos: 'Save it to your iPhone. Tap Share, then choose “Add to Home Screen”.', installDevice: 'Save it to your device and open SaludClick like any other app.', installButton: 'Install SaludClick', or: 'or' },
} as const;

// Textos compartidos que todavía están escritos directamente en pantallas antiguas.
// Se mantienen aquí durante la migración progresiva de cada pantalla a `t(...)`.
const phrasePairs: Record<string, string> = {
  'Médicos': 'Doctors', 'Centros de Salud': 'Health centers', 'Acerca de': 'About us',
  'Iniciar sesión': 'Sign in', 'Registrarse': 'Create account',
  'Contacto': 'Contact', 'Preguntas frecuentes': 'Frequently asked questions',
  'Buscar médicos': 'Find doctors', 'Agendar cita': 'Book appointment', 'Cerrar sesión': 'Sign out',
  'Cerrar Sesión': 'Sign out', 'Guardar': 'Save', 'Cancelar': 'Cancel', 'Editar': 'Edit',
  'Eliminar': 'Delete', 'Confirmar': 'Confirm', 'Volver': 'Back', 'Continuar': 'Continue',
  'Enviar': 'Submit', 'Buscar': 'Search', 'Filtrar': 'Filter', 'Cargando...': 'Loading...',
  'Guardar cambios': 'Save changes', 'No disponible': 'Not available', 'Sin registro': 'No record',
  'Fecha pendiente': 'Date pending', 'Sí': 'Yes', 'No': 'No', 'Aceptar': 'Accept',
  'Paciente': 'Patient', 'Médico': 'Doctor', 'Profesionales': 'Professionals',
  'Administración': 'Administration', 'Administrador': 'Administrator', 'Configuración': 'Settings',
  'Usuarios': 'Users', 'Citas médicas': 'Appointments', 'Reportes': 'Reports',
  'Laboratorios': 'Laboratories',
  'Especialistas destacados': 'Featured specialists', 'Notificaciones': 'Notifications',
  'Mi perfil': 'My profile', 'Historial médico': 'Medical records', 'Recetas': 'Prescriptions',
  'Privacidad': 'Privacy', 'Términos de uso': 'Terms of use', 'Siguiente': 'Next', 'Anterior': 'Previous',
  'En línea': 'Online', 'Presencial': 'In person', 'Virtual': 'Virtual',

  'Encuentra un médico': 'Find a doctor',
  'Horarios disponibles': 'Available times', 'Presencial o video': 'In person or video',
  'Especialidades': 'Specialties', 'Registro': 'Registration', 'Gratis': 'Free',
  'Paso': 'Step', 'Sobre nosotros': 'About us', 'Desarrollador': 'Developer',
  'Salud digital simple, segura y conectada': 'Simple, secure and connected digital health',

  'Verificados': 'Verified', 'Simple': 'Simple',
  'agenda digital': 'digital scheduling', 'Flexible': 'Flexible', 'presencial o virtual': 'in person or virtual',
  'Informacion protegida': 'Protected information', 'Atencion conectada': 'Connected care',

  'Historial, recetas y atenciones quedan ordenadas con acceso seguro para pacientes y profesionales.': 'Records, prescriptions and visits stay organized with secure access for patients and professionals.',
  'Flujos preparados para consulta presencial, teleconsulta y seguimiento posterior a cada cita.': 'Workflows ready for in-person care, telehealth and follow-up after every appointment.',

  'Agendar ahora': 'Book now',
  'Experiencia completa': 'Complete experience',

  'Elige el horario que mejor calza contigo': 'Choose the time that works best for you',
  'Recibe confirmacion, recordatorio e historial': 'Receive confirmations, reminders and records',
  'Medicos destacados': 'Featured doctors', 'Elige con confianza y agenda en segundos': 'Choose with confidence and book in seconds',
  'Tarjetas claras, disponibilidad visible y acciones directas para que el paciente avance sin perderse.': 'Clear profiles, visible availability and direct actions so patients can move forward with confidence.',
  'Explorar especialistas': 'Explore specialists',
  'Respuestas claras antes de dar el siguiente paso': 'Clear answers before taking the next step',

  'Empieza hoy a cuidar tu salud con menos vueltas': 'Start taking care of your health today, with less hassle',
  'Crea tu cuenta, encuentra un especialista y deja que SaludClick mantenga el resto ordenado.': 'Create your account, find a specialist and let SaludClick keep the rest organized.',
  'Crear cuenta gratis': 'Create a free account', 'Tu siguiente paso': 'Your next step',

  'Perfiles verificados': 'Verified profiles', 'Agenda simple': 'Simple scheduling', 'Para pacientes': 'For patients',
  'Acceso profesional': 'Professional access', 'Conoce SaludClick': 'Learn about SaludClick',
  'Alianzas y soporte': 'Partnerships and support', 'Estamos para ayudarte': 'We are here to help',

  'Bienvenido de vuelta': 'Welcome back', 'Accede a tu cuenta para gestionar tus citas médicas, consultar tu historial y conectarte con profesionales de la salud.': 'Sign in to manage your appointments, view your records and connect with healthcare professionals.',
  'Gestiona tus citas en un solo lugar': 'Manage your appointments in one place',
  'Conecta con +500 profesionales verificados': 'Connect with 500+ verified professionals',
  'Ingresa tus credenciales para acceder': 'Enter your credentials to continue', 'Correo Electrónico': 'Email address', 'Contraseña': 'Password',
  'Recuérdame': 'Remember me', '¿Olvidaste tu contraseña?': 'Forgot your password?',
  '¿No tienes cuenta?': 'Don’t have an account?',
  'Conexión segura mediante SSL/TLS': 'Secure connection through SSL/TLS',
  'Crear Cuenta': 'Create account', 'Completa tus datos para unirte a nuestra red': 'Complete your details to join our network',
  'Regístrate para comenzar a agendar citas': 'Sign up to start booking appointments', 'Nombre': 'First name', 'Apellido': 'Last name',
  'Correo electronico': 'Email address', 'Teléfono': 'Phone', 'Cédula': 'National ID', 'Especialidad': 'Specialty',
  'Selecciona tu especialidad': 'Select your specialty', 'Número de exequatur': 'Professional license number', 'Centro o clínica': 'Health center or clinic',
  'Selecciona un centro': 'Select a center', 'Otro...': 'Other...', 'Nombre del centro o clínica': 'Health center or clinic name',
  'Mínimo 8 caracteres': 'At least 8 characters',
  'Repite tu contraseña': 'Repeat your password', 'Acepto los': 'I accept the', 'términos y condiciones': 'terms and conditions',
  'y la': 'and the', 'política de privacidad': 'privacy policy', 'Creando cuenta...': 'Creating account...', 'Solicitar Acceso': 'Request access',
  '¿Ya tienes cuenta?': 'Already have an account?',
  'Conecta con pacientes, gestiona tus citas y haz crecer tu práctica médica con nuestra plataforma.': 'Connect with patients, manage your appointments and grow your medical practice with our platform.',
  'Agenda citas médicas, gestiona tu historial y conecta con los mejores profesionales de la salud.': 'Book medical appointments, manage your records and connect with leading healthcare professionals.',
  'Agendamiento en segundos': 'Book in seconds',
  'Historial médico digital seguro': 'Secure digital medical records', 'Gestión inteligente de citas': 'Smart appointment management',
  'Portal profesional personalizado': 'Personalized professional portal', 'Conecta con nuevos pacientes': 'Connect with new patients',

  'Tu nombre': 'Your name', 'Motivo del mensaje': 'Message subject',
  'Comienza tu Viaje de Salud': 'Start your healthcare journey',
  'Se validará junto a tu nombre completo usando la fuente oficial del SNS cuando esté disponible.': 'It will be verified together with your full name using the official SNS source when available.',

  'Debes aceptar los términos y condiciones': 'You must accept the terms and conditions', 'Las contraseñas no coinciden': 'Passwords do not match',
  'La contraseña debe tener al menos 8 caracteres': 'The password must be at least 8 characters', 'Debes seleccionar tu especialidad': 'You must select your specialty',

  'Selecciona un centro existente o marca "Otro..." si no aparece': 'Select an existing center or choose "Other..." if it is not listed',
  'Saltar al contenido': 'Skip to content',

  // Dashboards and authenticated areas
  'Panel Admin': 'Admin panel', 'Panel medico': 'Doctor panel', 'Portal medico': 'Doctor portal', 'Portal Médico': 'Doctor portal',
  'Portal del paciente': 'Patient portal', 'Tu salud': 'Your health', 'Inicio': 'Home', 'Citas': 'Appointments',
  'Documentos': 'Documents', 'Perfil': 'Profile', 'Ayuda y sugerencias': 'Help and feedback', 'Equipo de apoyo': 'Support team',
  'Citas medicas': 'Appointments', 'Registros medicos': 'Medical records', 'Documentos medicos': 'Medical documents',
  'Analiticas y estudios': 'Labs and studies', 'Preguntas y recomendaciones': 'Feedback and suggestions', 'Perfil profesional': 'Professional profile',
  'Solicitudes Médicos': 'Doctor requests', 'Pagos Médicos': 'Doctor payments',
  'Mi salud': 'My health', 'Citas, recetas y datos importantes en un solo lugar': 'Appointments, prescriptions and important information in one place',
  'Bienvenido a SaludClick': 'Welcome to SaludClick',

  'Ver mis citas': 'View my appointments', 'Citas activas': 'Active appointments', 'Perfil completo': 'Profile complete', 'Atenciones': 'Visits',
  'Acciones rápidas': 'Quick actions', 'Buscar médico': 'Find a doctor', 'Especialidad, centro o nombre': 'Specialty, center or name',
  'Mis citas': 'My appointments', 'Confirmar o revisar agenda': 'Confirm or review schedule', 'Ver e imprimir indicaciones': 'View and print instructions',
  'Certificados y referimientos': 'Certificates and referrals', 'Citas recientes': 'Recent appointments', 'Ver agenda': 'View schedule',
  'Sin historial de citas': 'No appointment history', 'Todavía no hay citas asociadas a tu cuenta.': 'There are no appointments associated with your account yet.',
  'Perfil de atención': 'Care profile', 'Datos necesarios para tus consultas': 'Information needed for your visits', 'Completitud': 'Completeness',
  'Completar perfil': 'Complete profile', 'Recetas recientes': 'Recent prescriptions', 'Ver recetas': 'View prescriptions',
  'Sin recetas': 'No prescriptions', 'Tus recetas emitidas aparecerán aquí.': 'Your issued prescriptions will appear here.', 'Avisos': 'Notices',
  'Sin avisos': 'No notices', 'Te avisaremos sobre cambios de citas y recetas.': 'We will notify you about appointment and prescription changes.',
  'Cuando reserves una atención, aparecerá aquí con sus datos principales.': 'When you book a visit, it will appear here with its key details.',
  'No tienes permiso para acceder a este portal.': 'You do not have permission to access this portal.',
  'No se pudo cargar tu portal de paciente.': 'Could not load your patient portal.', 'Consulta médica': 'Medical visit', 'Centro médico': 'Medical center',
  'Activa': 'Active', 'Programada': 'Scheduled',
  'Confirmada': 'Confirmed', 'Completada': 'Completed', 'Cancelada': 'Cancelled', 'Vencida': 'Expired',
  'Cargando reserva...': 'Loading booking...', 'Volver a médicos': 'Back to doctors',
  'Cita agendada exitosamente. Te llevaremos a tu panel.': 'Appointment booked successfully. Taking you to your dashboard.',
  'Error al cargar los datos del médico': 'Could not load the doctor information.', 'Error al agendar la cita': 'Could not book the appointment.',
  'Reserva de consulta': 'Book a visit', 'Reservar cita': 'Book an appointment',
  'Elige modalidad, fecha y hora disponible para confirmar tu consulta.': 'Choose a format, date and available time to confirm your visit.',
  'Tipo de cita': 'Appointment type', 'Atención en el centro médico.': 'Care at the medical center.',
  'Consulta virtual desde SaludClick.': 'Virtual visit through SaludClick.', 'Centro de salud': 'Health center',
  'Días de consulta': 'Consultation days', 'Disponible': 'Available',
  'No hay horarios configurados': 'No schedules configured',
  'No hay espacios disponibles para esta fecha.': 'No available times for this date.', 'Selecciona una fecha primero.': 'Select a date first.',
  'Horario disponible': 'Available time', 'Horario ocupado': 'Time unavailable', 'Seleccionar fecha en calendario': 'Select date from calendar',
  'Seleccionar fecha': 'Select date', 'Motivo de la consulta': 'Reason for visit',
  'Describe brevemente tu motivo de consulta': 'Briefly describe the reason for your visit',
  'Resumen': 'Summary', 'Modalidad': 'Format',
  'Costo': 'Cost', 'Precio aplicado por': 'Price applied through',
  'No hay coincidencia con los seguros aceptados por este médico; se muestra la tarifa normal.': 'No match with this doctor\'s accepted insurance plans; the regular fee is shown.',
  'Puedes registrar tu seguro en tu perfil para verificar si aplica el precio asegurado.': 'You can add your insurance in your profile to check whether the insured price applies.',
  'Motivo': 'Reason', 'Sin motivo indicado todavía.': 'No reason provided yet.', 'Agendando...': 'Booking...', 'Confirmar cita': 'Confirm appointment',
  'Por favor selecciona una fecha válida en formato dd/mm/aaaa y una hora': 'Please select a valid date in dd/mm/yyyy format and a time',
  'Este medico no consulta ese dia. Dias disponibles:': 'This doctor does not see patients on that day. Available days:',
  'Este medico no consulta ese dia en el centro seleccionado. Dias disponibles:': 'This doctor does not see patients on that day at the selected center. Available days:',
  'Domingo': 'Sunday', 'Lunes': 'Monday', 'Miercoles': 'Wednesday', 'Jueves': 'Thursday', 'Viernes': 'Friday', 'Sabado': 'Saturday',
  'Sin horarios configurados': 'No schedules configured', '30 minutos': '30 minutes', 'Medicina General': 'General Medicine',
  'Citas médicas realizadas': 'Completed appointments',
  'Citas médicas totales': 'Total appointments', 'Total de citas médicas': 'Total appointments',
  'Próxima cita': 'Next appointment', 'Proxima atencion': 'Next visit', 'Sin citas próximas': 'No upcoming appointments',
  'Cargando citas...': 'Loading appointments...', 'No tienes citas agendadas': 'You have no scheduled appointments', 'No hay citas para esta vista': 'No appointments for this view',
  'No se encontraron citas': 'No appointments found', 'Nueva cita': 'New appointment', 'Agendar Nueva Cita': 'Book a new appointment',
  'Médicos disponibles': 'Available doctors', 'No se encontraron médicos': 'No doctors found',
  'Administra laboratorios clínicos y sus servicios disponibles.': 'Manage clinical laboratories and their available services.',
  'Agrega estudios para verlos aqui.': 'Add studies to see them here.', 'No hay laboratorios': 'No laboratories found',
  'No hay pacientes para mostrar': 'No patients to display', 'No se encontraron usuarios': 'No users found', 'No se encontraron pagos': 'No payments found',
  'No hay solicitudes': 'No requests found', 'No hay documentos disponibles': 'No documents available', 'No hay recetas disponibles': 'No prescriptions available',
  'No hay notificaciones por ahora.': 'No notifications right now.', 'No tienes notificaciones pendientes.': 'You have no pending notifications.',
  'Cargando perfil...': 'Loading profile...', 'Cargando documento...': 'Loading document...', 'Cargando receta...': 'Loading prescription...',
  'Acciones': 'Actions', 'Acción': 'Action', 'Estado': 'Status', 'Fecha': 'Date', 'Hora': 'Time', 'Detalles': 'Details', 'Descripción': 'Description',
  'Resultados': 'Results', 'Total': 'Total', 'Activos': 'Active', 'Pendientes': 'Pending', 'Pendiente': 'Pending', 'Completadas': 'Completed',
  'Canceladas': 'Cancelled', 'Aprobadas': 'Approved', 'Pagado': 'Paid', 'Pagados': 'Paid', 'Por validar': 'Pending validation',
  'Agregar otro centro': 'Add another center', 'Crear Centro de Salud': 'Create health center', 'Editar Centro de Salud': 'Edit health center',
  'Crear Nuevo Usuario': 'Create new user', 'Editar usuario': 'Edit user', 'Eliminar usuario': 'Delete user', 'Eliminar laboratorio': 'Delete laboratory',
  'Cancelar cita': 'Cancel appointment', 'Mantener cita': 'Keep appointment', 'Rechazar Solicitud': 'Reject request', 'Abrir imagen': 'Open image',
  'Nombre:': 'Name:', 'Dirección': 'Address', 'Ciudad:': 'City:', 'Provincia/Estado': 'State/Province', 'Código Postal': 'Postal code',
  'Fecha nacimiento': 'Date of birth', 'No. de póliza': 'Policy number', 'Número de póliza': 'Policy number',
  'Recordatorios de citas por WhatsApp': 'WhatsApp appointment reminders',
  'SaludClick podrá avisarte antes de tus citas usando el teléfono indicado arriba. Puedes desactivarlo cuando quieras.': 'SaludClick can remind you before your appointments using the phone number above. You can disable this whenever you want.',
  'Contacto emergencia': 'Emergency contact', 'Teléfono emergencia': 'Emergency phone',
  'Información lista': 'Information ready',
  'Fecha de Registro': 'Registration date', 'Datos personales': 'Personal information', 'Contacto de emergencia': 'Emergency contact',
  'Seguro médico': 'Health insurance', '¿Tienes seguro médico?': 'Do you have health insurance?', 'Años de experiencia': 'Years of experience',
  'Biografia profesional': 'Professional biography', 'Foto publica': 'Public photo', 'Asi te veran los pacientes': 'This is how patients will see you',
  'Configuracion profesional': 'Professional settings', 'Configuracion publica': 'Public settings', 'Cambiar contraseña': 'Change password',
  'Autenticación de Dos Factores (2FA)': 'Two-factor authentication (2FA)', 'Modo Oscuro': 'Dark mode', 'Activar tema oscuro en la plataforma': 'Enable dark mode on the platform',
  'Modo Mantenimiento': 'Maintenance mode', 'Registro manual': 'Manual registration',
  'Nuevo paciente de consultorio': 'New office patient', 'Paciente en consulta': 'Patient in consultation', 'Selecciona un paciente': 'Select a patient',
  'Consulta en curso': 'Consultation in progress', 'Nueva consulta': 'New consultation', 'Historia clinica SOAP': 'SOAP clinical history',
  'Evolucion clinica': 'Clinical progress', 'Motivo de Consulta': 'Reason for visit', 'Signos vitales': 'Vital signs',
  'Alergias visibles': 'Visible allergies', 'Antecedentes conocidos': 'Known medical history', 'Tratamiento:': 'Treatment:',
  'No hay alergias activas registradas por tus médicos.': 'No active allergies have been recorded by your doctors.',
  'Receta médica': 'Medical prescription', 'Receta medica digital': 'Digital prescription', 'Historial de recetas': 'Prescription history',
  'Historial de documentos': 'Document history', 'Emitir con sello digital': 'Issue with digital seal', 'Firma medica': 'Medical signature',
  'Firmada electronicamente': 'Electronically signed', 'Requiere receta': 'Prescription required', 'Buscando en vademecum...': 'Searching drug reference...',
  'Buscar medicamento': 'Search medication', 'Laboratorio sugerido': 'Suggested laboratory', 'Estudios': 'Studies', 'Centro de Salud': 'Health center',
  'Recetas medicas profesionales, verificables e imprimibles': 'Professional, verifiable and printable prescriptions',
  'Medicamentos frecuentes': 'Common medications',
  'Historial': 'History', 'Sin recetas para este paciente.': 'No prescriptions for this patient.',
  'Nueva receta': 'New prescription', 'Nueva': 'New', 'Registro medico asociado': 'Associated medical record',
  'Selecciona un registro medico': 'Select a medical record', 'Notas generales': 'General notes',
  'Indicaciones generales para el paciente': 'General instructions for the patient', 'Fecha de vencimiento': 'Expiration date',
  'Centro de salud para la receta': 'Health center for the prescription', 'Medicamento': 'Medication', 'Presentacion': 'Presentation',
  'Dosis': 'Dosage', 'Via': 'Route', 'Frecuencia': 'Frequency', 'Duracion': 'Duration', 'Cantidad': 'Quantity',
  'Indicaciones': 'Instructions', 'Agregar medicamento': 'Add medication', 'Guardar receta': 'Save prescription',
  'Guardando...': 'Saving...', 'Receta creada correctamente.': 'Prescription created successfully.',
  'Agregar al menos un medicamento.': 'Add at least one medication.',
  'Confirma las advertencias del vademecum antes de guardar la receta.': 'Confirm the drug reference warnings before saving the prescription.',
  'La receta incluye medicamento controlado. Confirma que cumple los requisitos clinicos y regulatorios.': 'This prescription includes a controlled medication. Confirm that it meets clinical and regulatory requirements.',
  'Receta anulada.': 'Prescription cancelled.', 'Anular receta': 'Cancel prescription', 'Duplicar receta': 'Duplicate prescription',
  'Imprimir': 'Print', 'Descargar PDF': 'Download PDF', 'Vista previa': 'Preview', 'Receta medica': 'Prescription',
  'Sin medicamentos registrados': 'No medications recorded', 'Agregar medicamentos para previsualizar la receta.': 'Add medications to preview the prescription.',
  'Posologias sugeridas': 'Suggested dosing', 'Advertencias': 'Warnings', 'Favoritos': 'Favorites', 'Recientes': 'Recent',
  'Sin medicamentos.': 'No medications.', 'Selecciona un medicamento del buscador para ver su ficha rapida.': 'Select a medication from the search to view its quick details.',
  'Código': 'Code', 'Vence': 'Expires', 'Ver receta': 'View prescription',
  'Detalle de receta': 'Prescription details', 'Información segura para consulta e impresión': 'Secure information for review and printing',
  'Fecha emisión': 'Issue date', 'Diagnóstico asociado': 'Associated diagnosis', 'No especificado': 'Not specified',
  'No hay medicamentos detallados.': 'No detailed medications.', 'Código de validación': 'Validation code',
  'Generando...': 'Generating...', 'Imprimir / guardar PDF': 'Print / save PDF',
  'La impresión usa el HTML seguro del backend y requiere tu sesión activa.': 'Printing uses the secure backend HTML and requires an active session.',
  'Receta no encontrada.': 'Prescription not found.', 'No se pudo cargar la receta.': 'Could not load the prescription.',
  'No tienes permiso para acceder a esta receta.': 'You do not have permission to access this prescription.',
  'Mis recetas': 'My prescriptions', 'Consulta, valida e imprime tus recetas emitidas': 'View, verify and print your issued prescriptions',
  'Activas': 'Active', 'Vencidas': 'Expired',
  'receta(s) registradas': 'prescription(s) recorded', 'Buscar medicamento, doctor o código': 'Search medication, doctor or code',
  'Cuando tu médico emita una receta, podrás verla e imprimirla aquí.': 'When your doctor issues a prescription, you will be able to view and print it here.',
  'No tienes permiso para acceder a estas recetas.': 'You do not have permission to access these prescriptions.', 'No se pudieron cargar tus recetas.': 'Could not load your prescriptions.',
  'No se pudo generar la receta imprimible.': 'Could not generate the printable prescription.', 'No se pudo imprimir la receta.': 'Could not print the prescription.',
  'Verificacion de receta': 'Prescription verification', 'Documento SaludClick': 'SaludClick document', 'Valida': 'Valid', 'No valida': 'Invalid',
  'No se encontro la receta': 'Prescription not found', 'Documento autentico emitido por SaludClick.': 'Authentic document issued by SaludClick.',
  'Confirma que el codigo impreso coincida exactamente con el mostrado aqui. Esta vista muestra solo datos necesarios para autenticidad.': 'Confirm that the printed code matches the one shown here exactly. This view shows only the information needed for authenticity.',
  'Documento integro': 'Document intact', 'El documento no ha sido alterado desde su emision.': 'The document has not been altered since it was issued.',
  'No se pudo confirmar la integridad criptografica del documento.': 'The cryptographic integrity of the document could not be confirmed.',
  'Medico': 'Doctor', 'Exequatur': 'Professional license', 'CMD': 'CMD', 'Emitida': 'Issued', 'Codigo de receta': 'Prescription code',
  'No especificada': 'Not specified', 'El documento no esta activo o esta vencido.': 'The document is not active or has expired.',
  'No se pudo verificar la receta.': 'Could not verify the prescription.', 'No se pudo confirmar la integridad del documento.': 'The document integrity could not be confirmed.',
  'Paciente seleccionado': 'Selected patient', 'Codigo al guardar': 'Code after saving', 'Diagnostico asociado': 'Associated diagnosis',
  'Selecciona un registro': 'Select a record', 'Via no especificada': 'Route not specified', 'Sin codigo': 'No code',
  'Sin posologia especifica': 'No specific dosing', 'Cargando ficha...': 'Loading details...',
  'Datos internos editables, no sustituyen criterio medico.': 'Editable internal data; they do not replace medical judgment.',
  'Sello medico': 'Medical seal', 'QR de validacion de receta': 'Prescription verification QR', 'QR validacion': 'Verification QR',
  'Codigo de validacion': 'Verification code',
  'Vademecum': 'Drug reference', 'Consulta medicamentos, presentaciones, sugerencias y advertencias': 'Browse medications, presentations, suggestions and warnings',
  'Nombre comercial, principio activo, concentracion o laboratorio': 'Brand name, active ingredient, strength or laboratory',
  'Buscando...': 'Searching...', 'Escribe al menos dos caracteres para buscar.': 'Type at least two characters to search.',
  'Ficha rapida': 'Quick details', 'Agregar a favoritos': 'Add to favorites',
  'Selecciona un medicamento para ver su informacion.': 'Select a medication to view its information.',
  'Disponible RD': 'Available in the Dominican Republic',
  'Laboratorio': 'Laboratory', 'Categoria': 'Category', 'Registro sanitario': 'Health registration',
  'Controlado': 'Controlled',
  'Ficha del vademecum': 'Drug reference details',
  'No hay posologias o advertencias adicionales registradas para este medicamento.': 'No additional dosing or warnings are registered for this medication.',
  'Ordenes medicas para laboratorio, imagenes y procedimientos': 'Medical orders for laboratories, imaging and procedures',
  'Frecuentes': 'Common', 'Sin ordenes para este paciente.': 'No orders for this patient.',
  'Nuevo documento': 'New document', 'Sin registro asociado': 'No associated record',
  'Libre eleccion': 'Free choice', 'Tipo': 'Type', 'Prioridad': 'Priority',
  'Rutina': 'Routine', 'Urgente': 'Urgent', 'Centro emisor': 'Issuing center', 'Nuevo estudio': 'New study',
  'Nombre del estudio': 'Study name', 'Instrucciones para el paciente': 'Instructions for the patient',
  'Agregar estudio': 'Add study', 'Guardar orden': 'Save order', 'Guardando orden...': 'Saving order...',
  'Orden creada correctamente.': 'Order created successfully.', 'Orden anulada.': 'Order cancelled.',
  'Sin estudios registrados.': 'No studies recorded.', 'Estudios solicitados': 'Requested studies',
  'Orden medica': 'Medical order', 'Orden de laboratorio': 'Laboratory order', 'Orden de imagen': 'Imaging order',
  'Procedimiento': 'Procedure', 'En proceso': 'In progress', 'Completado': 'Completed',
  'Anulado': 'Cancelled', 'Imprimir orden': 'Print order', 'Descargar orden': 'Download order',
  'Duplicar orden': 'Duplicate order', 'Anular orden': 'Cancel order',
  'Selecciona un estudio para ver su informacion.': 'Select a study to view its information.',
  'No se pudo cargar la informacion inicial.': 'Could not load the initial information.',
  'No se pudieron cargar las ordenes del paciente.': 'Could not load the patient orders.',
  'No se pudo guardar la orden.': 'Could not save the order.', 'No se pudo anular la orden.': 'Could not cancel the order.',
  'No se pudo imprimir la orden.': 'Could not print the order.', 'Cargando orden...': 'Loading order...',
  'Documentos médicos': 'Medical documents', 'Certificados, referimientos e incapacidades': 'Certificates, referrals and medical leave',
  'Certificado medico': 'Medical certificate', 'Constancia medica': 'Medical attestation', 'Referimiento': 'Referral', 'Incapacidad': 'Medical leave',
  'Tipo de certificado': 'Certificate type', 'Tipo de constancia': 'Attestation type', 'Especialidad / destino': 'Specialty / destination',
  'Periodo': 'Period', 'Texto del certificado': 'Certificate text', 'Texto de la constancia': 'Attestation text',
  'Motivo / indicaciones': 'Reason / instructions', 'Condicion de salud, aptitud, reposo...': 'Health condition, fitness, leave...',
  'Asistencia a consulta, evaluacion...': 'Visit attendance, evaluation...', 'Cardiologia, endocrinologia...': 'Cardiology, endocrinology...',
  '3 dias, 5 dias...': '3 days, 5 days...', 'Textos frecuentes': 'Frequent text', 'Sin documentos para este paciente.': 'No documents for this patient.',
  'Referimientos': 'Referrals',
  'Incapacidad medica': 'Medical leave', 'Referimiento medico': 'Medical referral',
  'Codigo CIE-10': 'ICD-10 code', 'Contenido del documento': 'Document content',
  'Titulo': 'Title', 'Sello digital': 'Digital seal', 'Guardar documento': 'Save document',
  'Imprimir documento': 'Print document', 'Duplicar documento': 'Duplicate document',
  'Anular documento': 'Cancel document', 'Documento creado correctamente.': 'Document created successfully.',
  'Documento anulado.': 'Document cancelled.', '¿Anular este documento?': 'Cancel this document?',
  'No se pudo guardar el documento.': 'Could not save the document.', 'No se pudo anular el documento.': 'Could not cancel the document.',
  'No se pudo cargar el documento.': 'Could not load the document.',
  'No se pudo imprimir el documento.': 'Could not print the document.', 'No hay documentos disponibles.': 'No documents available.',
  'Asocia secretarias existentes o crea nuevas cuentas': 'Link existing assistants or create new accounts',
  'No se pudo cargar el equipo de apoyo.': 'Could not load the support team.', 'Trabajando con': 'Working with',
  'Sin medico asignado': 'No doctor assigned', 'Centro no asignado': 'No center assigned', 'Seleccionar medico': 'Select doctor',
  'Sin medicos asignados': 'No doctors assigned', 'medico': 'doctor', 'medicos': 'doctors',
  'Citas hoy': 'Appointments today', 'Por confirmar': 'To be confirmed', 'Agenda visible': 'Visible schedule',
  'Agenda de': 'Schedule for', 'medico asignado': 'assigned doctor', 'Confirma, reagenda y revisa citas medicas': 'Confirm, reschedule and review appointments',
  'Registrar paciente': 'Register patient', 'Buscar paciente...': 'Search patient...',
  'Secretarias': 'Assistants', 'Agregar secretaria': 'Add assistant', 'Crear cuenta de apoyo': 'Create support account',
  'Asociar secretaria existente': 'Link existing assistant', 'Telefono': 'Phone',
  'Contrasena temporal': 'Temporary password', 'Crear y asociar': 'Create and link', 'Asociar': 'Link',
  'Buscar secretaria por correo': 'Search assistant by email', 'No hay secretarias asociadas.': 'No assistants linked.',
  'Secretaria creada y asociada.': 'Assistant created and linked.', 'Secretaria existente asociada.': 'Existing assistant linked.',
  'No se pudo asociar la secretaria.': 'Could not link the assistant.', 'No se pudo crear o asociar la secretaria.': 'Could not create or link the assistant.',
  'Cita actualizada.': 'Appointment updated.', 'Cita reagendada.': 'Appointment rescheduled.', 'Cita cancelada.': 'Appointment cancelled.',
  'Agregar al equipo': 'Add to team', 'Assistants assigned': 'Assistants assigned', 'Asistentes asignadas': 'Assigned assistants',
  'Correo': 'Email', 'Crear o asociar secretaria': 'Create or link assistant',
  'Asignada:': 'Assigned:', 'Quitar': 'Remove', 'No hay secretarias asociadas': 'No assistants linked',
  'Informacion visible para pacientes y equipo administrativo': 'Information visible to patients and the administrative team',
  'Valoracion': 'Rating', 'Sin precio': 'No price', 'Sin valoracion': 'No rating',
  'completo': 'complete', 'Completa la informacion para mejorar conversion de reservas.': 'Complete the information to improve booking conversions.',
  'Falta biografia': 'Biography missing', 'Faltan especialidades': 'Specialties missing', 'Falta foto': 'Photo missing', 'Faltan horarios': 'Schedule missing', 'Faltan documentos': 'Documents missing',
  'Especialidad pendiente': 'Specialty pending', 'Agrega una biografia profesional para tu perfil publico.': 'Add a professional biography to your public profile.',
  'Subir foto': 'Upload photo',
  'Esta imagen se mostrara en el listado de medicos, perfil publico y reservas.': 'This image will appear in the doctor directory, public profile and bookings.',
  'Logo para recetas': 'Prescription logo', 'Subir logo': 'Upload logo', 'Quitar logo': 'Remove logo', 'Se guarda en tu perfil y saldra en recetas impresas y PDF.': 'It is saved to your profile and will appear on printed prescriptions and PDFs.',
  'Sello para recetas y ordenes': 'Seal for prescriptions and orders', 'Subir sello': 'Upload seal', 'Quitar sello': 'Remove seal', 'Si no se sube una imagen, el documento mostrara el espacio de sello vacio.': 'If no image is uploaded, the document will show an empty seal area.',
  'Centros/clinicas donde trabajas': 'Health centers/clinics where you work', 'Ciudad no indicada': 'City not provided', 'Centro principal': 'Primary center',
  'Mi centro no aparece': 'My center is not listed', 'Correo del centro': 'Center email',
  'Describe tu experiencia, enfoque clinico y servicios...': 'Describe your experience, clinical approach and services...',
  'Configuración profesional actualizada correctamente.': 'Professional settings updated successfully.', 'Foto de perfil actualizada.': 'Profile photo updated.',
  'Logo de recetas actualizado.': 'Prescription logo updated.', 'Sello de recetas actualizado.': 'Prescription seal updated.',
  'No se pudo cargar el perfil profesional.': 'Could not load the professional profile.', 'No se pudo actualizar el perfil.': 'Could not update the profile.',
  'Solo se permiten imagenes para los documentos.': 'Only images are allowed for documents.', 'Cada documento debe pesar 4MB o menos.': 'Each document must be 4 MB or less.',
  'Preguntas y Recomendaciones': 'Questions and recommendations',
  'Pregunta': 'Question', 'Recomendación': 'Recommendation', 'Preguntas': 'Questions', 'Recomendaciones': 'Recommendations',
  'Nuevo': 'New', 'En revisión': 'Under review', 'Resuelto': 'Resolved', 'Archivado': 'Archived',
  'Todos': 'All', 'Estados': 'Statuses', 'Audiencia': 'Audience', 'General': 'General', 'Pacientes': 'Patients', 'Doctores': 'Doctors',
  'Buscar por asunto, mensaje o usuario...': 'Search by subject, message or user...', 'No hay entradas para mostrar': 'No entries to display',
  'Usuario no disponible': 'User unavailable', 'Sin correo': 'No email', 'Sin correo registrado': 'No email registered',
  'Respuesta o nota interna': 'Response or internal note', 'Escribe la respuesta o seguimiento...': 'Write the response or follow-up...',
  'Guardar respuesta': 'Save response', 'No se pudo cargar el buzón.': 'Could not load the inbox.', 'No se pudo actualizar la entrada.': 'Could not update the entry.',
  'Horarios configurados': 'Configured schedules', 'Disponibilidad': 'Availability', 'Horario por centro/clinica': 'Schedule by center/clinic',
  'Buzón central para solicitudes, ideas y comentarios de usuarios': 'Central inbox for requests, ideas and user comments',
  'Cuando pacientes o doctores envíen mensajes aparecerán aquí.': 'Messages from patients and doctors will appear here.',
  'Total Centros': 'Total health centers', 'Total Solicitudes': 'Total requests', 'Revisa tu correo': 'Check your email',
  'Redirigiendo al panel administrativo...': 'Redirecting to the admin panel...',
  // Registro público y verificación de correo
  'Crear cuenta': 'Create account', 'Correo electrónico': 'Email address', 'Registro de médico': 'Doctor registration',
  'Comienza tu viaje de salud': 'Start your healthcare journey',
  'Únete como profesional de la salud': 'Join as a healthcare professional',
  'Acceso a médicos verificados': 'Access to verified doctors',
  'Conexión cifrada y datos protegidos': 'Encrypted connection and protected data',
  'Aseguradora': 'Insurance provider', 'Número de seguro / NSS': 'Insurance number / SSN',
  'Número de exequátur': 'Professional license number', 'Ej: 123-45': 'E.g.: 123-45',
  'Si eliges «Otro…», al completar tu perfil podrás seleccionar un centro existente o solicitar uno nuevo.': 'If you choose “Other…”, you can select an existing center or request a new one when completing your profile.',
  'Confirmar contraseña': 'Confirm password', 'Fortaleza:': 'Strength:',
  'Débil': 'Weak', 'Regular': 'Fair', 'Buena': 'Good', 'Excelente': 'Excellent',
  'Creando cuenta…': 'Creating account…', 'Solicitar acceso': 'Request access', 'Inicia sesión': 'Sign in',
  'Ir a iniciar sesión': 'Go to sign in', 'Reenviar correo de verificación': 'Resend verification email',
  'Reenviando…': 'Resending…',
  'Te enviamos un enlace de verificación a': 'We sent a verification link to',
  '. Abre ese enlace para activar tu cuenta.': '. Open that link to activate your account.',
  'El enlace vence en 24 horas. Si no lo ves, revisa la carpeta de spam.': 'The link expires in 24 hours. If you do not see it, check your spam folder.',
  'No pudimos confirmar el envío del primer correo. Solicita uno nuevo con el botón de abajo.': 'We could not confirm the first email was sent. Request a new one with the button below.',
  'Las contraseñas no coinciden.': 'Passwords do not match.',
  'La contraseña debe tener al menos 8 caracteres.': 'The password must be at least 8 characters.',
  'Debes aceptar los términos y condiciones.': 'You must accept the terms and conditions.',
  'Selecciona tu especialidad.': 'Select your specialty.',
  'Indica tu número de exequátur para validar tu información médica.': 'Provide your professional license number to verify your medical information.',
  'Selecciona un centro existente o marca «Otro…» si no aparece.': 'Select an existing center or choose “Other…” if it is not listed.',
  'Ese correo ya está registrado. Inicia sesión o usa otro correo.': 'That email is already registered. Sign in or use another email.',
  'Revisa los datos del formulario: hay campos inválidos o incompletos.': 'Check the form: some fields are invalid or incomplete.',
  'No pudimos crear tu cuenta. Intenta de nuevo en unos minutos.': 'We could not create your account. Try again in a few minutes.',
  'No pudimos reenviar el correo.': 'We could not resend the email.',
  // Login: panel lateral, estados dinámicos y mensajes de error
  'Tu historial médico, siempre a mano': 'Your medical records, always at hand',
  'Encuentra médicos cerca de ti': 'Find doctors near you',
  'Conexión cifrada y cierre de sesión por inactividad': 'Encrypted connection and automatic sign-out when idle',
  'Tu cuenta se creó correctamente. Verifica tu correo y luego inicia sesión.': 'Your account was created successfully. Verify your email, then sign in.',
  'Tu correo todavía no está verificado': 'Your email is not verified yet',
  'Abre el enlace que enviamos a': 'Open the link we sent to',
  'para activar la cuenta.': 'to activate your account.',
  'o continúa con': 'or continue with',
  'Continuar con Google': 'Continue with Google',
  'Regístrate como paciente': 'Sign up as a patient',
  'regístrate como médico': 'sign up as a doctor',
  'Iniciando sesión…': 'Signing in…',
  'Completa tu correo y contraseña para continuar.': 'Enter your email and password to continue.',
  'Tu correo todavía no está verificado. Revisa tu bandeja de entrada.': 'Your email is not verified yet. Check your inbox.',
  'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.': 'Incorrect email or password. Check your details and try again.',
  'Demasiados intentos. Espera unos minutos antes de volver a intentar.': 'Too many attempts. Wait a few minutes before trying again.',
  'Tu cuenta no tiene permiso para iniciar sesión. Contacta a soporte.': 'Your account is not allowed to sign in. Contact support.',
  'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.': 'We could not connect to the server. Check your connection and try again.',
  'Tuvimos un problema en el servidor. Intenta de nuevo en unos minutos.': 'We had a server problem. Try again in a few minutes.',
  'No pudimos iniciar sesión. Intenta de nuevo.': 'We could not sign you in. Try again.',
  'No se pudo iniciar sesión con Google. Intenta de nuevo.': 'We could not sign in with Google. Try again.',
  'La cuenta de Google se autenticó, pero no se pudo cargar el perfil.': 'The Google account was authenticated, but the profile could not be loaded.',
  'Enviamos varios correos seguidos. Espera unos minutos antes de reintentar.': 'We sent several emails in a row. Wait a few minutes before trying again.',
  'No pudimos reenviar el correo. Intenta de nuevo.': 'We could not resend the email. Try again.',
  'Te enviamos un nuevo enlace de verificación.': 'We sent you a new verification link.',
  'Si existe una cuenta pendiente con ese correo, enviamos un nuevo enlace de verificación.': 'If an account is pending with that email, we sent a new verification link.',
  // Mensajes del backend que llegan a la pantalla (Google y registro)
  'El inicio de sesión con Google no está configurado todavía.': 'Google sign-in is not configured yet.',
  'Google no está configurado.': 'Google is not configured.',
  'No se pudo validar la solicitud de Google.': 'We could not validate the Google request.',
  'No se pudo completar el inicio de sesión con Google.': 'We could not complete Google sign-in.',
  'El exequatur es obligatorio para solicitar acceso como médico': 'A professional license number is required to request doctor access.',
  'Ese número de exequátur ya está registrado. Verifica el número e inténtalo nuevamente.': 'That professional license number is already registered. Check the number and try again.',
  'Centro de salud no encontrado': 'Health center not found.',
  'Ya hay un registro esperando verificación de correo para esta ficha clínica. Si ese registro no es tuyo, contacta a soporte.': 'A registration is already awaiting email verification for this clinical record. If that registration is not yours, contact support.',
  'Valor inválido': 'Invalid value',
  // Etiquetas accesibles (aria-label)
  'SaludClick, inicio': 'SaludClick, home', 'Tipo de cuenta': 'Account type',
  'Mostrar contraseña': 'Show password', 'Ocultar contraseña': 'Hide password',

  // Especialidades del registro
  'Cardiología': 'Cardiology', 'Pediatría': 'Pediatrics', 'Dermatología': 'Dermatology',
  'Ginecología y Obstetricia': 'Obstetrics and Gynecology', 'Neurología': 'Neurology',
  'Oftalmología': 'Ophthalmology', 'Ortopedia': 'Orthopedics', 'Psiquiatría': 'Psychiatry',
  'Medicina Interna': 'Internal Medicine', 'Cirugía General': 'General Surgery',
  'Otorrinolaringología': 'Otolaryngology', 'Urología': 'Urology', 'Endocrinología': 'Endocrinology',
  'Gastroenterología': 'Gastroenterology', 'Neumología': 'Pulmonology', 'Reumatología': 'Rheumatology',
  'Oncología': 'Oncology', 'Nefrología': 'Nephrology', 'Otra especialidad': 'Other specialty',
};

const reversePhrasePairs = Object.fromEntries(Object.entries(phrasePairs).map(([es, en]) => [en, es]));
// Varias entradas comparten la misma traducción y el mapa inverso se queda con la
// última; fijamos las que deben volver con la forma que usa la interfaz (el botón
// de acceso, no el enlace «Inicia sesión» del pie del registro).
reversePhrasePairs['Sign in'] = 'Iniciar sesión';

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const matcherCache = new Map<Locale, { dictionary: Record<string, string>; pattern: RegExp }>();

/**
 * Un solo patrón por idioma: alterna todas las frases, las más largas primero,
 * entre límites de palabra. Traduce un nodo en una pasada en lugar de recorrer
 * el diccionario entero por cada nodo.
 */
function phraseMatcher(locale: Locale) {
  const cached = matcherCache.get(locale);
  if (cached) return cached;

  const dictionary = locale === 'en' ? phrasePairs : reversePhrasePairs;
  const alternatives = Object.keys(dictionary)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|');
  const matcher = {
    dictionary,
    pattern: new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alternatives})(?![\\p{L}\\p{N}_])`, 'gu'),
  };
  matcherCache.set(locale, matcher);
  return matcher;
}

function translateRenderedText(locale: Locale) {
  if (typeof document === 'undefined') return;
  const { dictionary, pattern } = phraseMatcher(locale);

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) nodes.push(node as Text);
  nodes.forEach((textNode) => {
    const parent = textNode.parentElement;
    if (!parent || parent.closest('[translate="no"], script, style, textarea, input')) return;

    const value = textNode.nodeValue || '';
    const normalized = value.trim().replace(/\s+/g, ' ');
    const exact = dictionary[normalized];
    if (exact) {
      const leading = value.match(/^\s*/)?.[0] || '';
      const trailing = value.match(/\s*$/)?.[0] || '';
      textNode.nodeValue = `${leading}${exact}${trailing}`;
      return;
    }

    // Nodos que mezclan iconos, saltos de línea o texto adicional: el patrón del
    // idioma sustituye las frases completas que contengan.
    const nextValue = value.replace(pattern, (match) => dictionary[match] ?? match);
    if (nextValue !== value) textNode.nodeValue = nextValue;
  });

  // Atributos visibles y accesibles: placeholder y aria-label comparten regla.
  document.querySelectorAll<HTMLElement>('[placeholder], [aria-label]').forEach((element) => {
    if (element.closest('[translate="no"]')) return;
    for (const attribute of ['placeholder', 'aria-label']) {
      const value = element.getAttribute(attribute);
      const translated = value ? dictionary[value.trim().replace(/\s+/g, ' ')] : '';
      if (translated) element.setAttribute(attribute, translated);
    }
  });
}
type MessageKey = keyof typeof messages.es;
type I18nContextValue = { locale: Locale; ready: boolean; setLocale: (locale: Locale) => void; t: (key: MessageKey) => string };
const I18nContext = createContext<I18nContextValue | null>(null);

function readLocale(): Locale {
  try { return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'es'; } catch { return 'es'; }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('es');
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setLocaleState(readLocale());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Traduce una sola vez después de la hidratación o del cambio de idioma.
    // No usamos MutationObserver: React actualiza el DOM constantemente y observarlo
    // de forma continua puede bloquear interacciones en páginas grandes.
    const translateNow = () => translateRenderedText(locale);
    // Las vistas autenticadas suelen pintar datos después de la respuesta de la API.
    // Estos pequeños pases cubren ese contenido sin observar cada mutación del DOM,
    // evitando el retraso de clics que provocaba el observador anterior.
    const timers = [0, 300, 1000].map((delay) => window.setTimeout(translateNow, delay));
    window.addEventListener('saludclick:content-change', translateNow);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('saludclick:content-change', translateNow);
    };
  }, [locale, mounted, pathname]);

  const setLocale = (nextLocale: Locale) => {
    setLocaleState(nextLocale);
    try { localStorage.setItem(STORAGE_KEY, nextLocale); } catch { /* almacenamiento no disponible */ }
    document.documentElement.lang = nextLocale;
  };

  const value = useMemo(() => ({ locale, ready: mounted, setLocale, t: (key: MessageKey) => messages[locale][key] }), [locale, mounted]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
