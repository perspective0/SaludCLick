import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { appConfig } from './config/appConfig';
import { requestLogger } from './middleware/requestLogger';
import { maintenanceMiddleware } from './middleware/runtimeSettings';
import { authMiddleware } from './middleware/auth';
import { csrfMiddleware } from './middleware/csrf';
import { PostgresRateLimitStore } from './services/rateLimitStore';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth';
import doctorRoutes from './routes/doctors';
import appointmentRoutes from './routes/appointments';
import medicalRoutes from './routes/medical';
import doctorRequestRoutes from './routes/doctorRequest';
import adminRoutes from './routes/admin';
import secretaryRoutes from './routes/secretaries';
import feedbackRoutes from './routes/feedback';
import notificationRoutes from './routes/notifications';
import clinicalRoutes from './routes/clinical';
import prescriptionRoutes from './routes/prescriptions';
import patientRoutes from './routes/patient';
import labOrderRoutes from './routes/labOrders';
import icd10Routes from './routes/icd10';
import vademecumRoutes from './routes/vademecum';
import fileRoutes from './routes/files';
import reviewRoutes from './routes/reviews';

const app: Express = express();
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
if (process.env.TRUST_PROXY) {
  const trusted = process.env.TRUST_PROXY;
  app.set('trust proxy', trusted === 'true' ? 1 : Number(trusted) || trusted);
} else if (appConfig.env === 'production') {
  // Render/Vercel ponen un proxy por delante: sin esto req.ip es la IP del proxy.
  app.set('trust proxy', 1);
}
const allowedOrigins = new Set([
  appConfig.frontendUrl,
  ...(process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001',
]);

function isLocalNetworkFrontend(origin: string): boolean {
  try {
    const url = new URL(origin);
    const { hostname, port, protocol } = url;
    const isPrivateIpv4 =
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname);

    return protocol === 'http:' && port === '3000' && isPrivateIpv4;
  } catch {
    return false;
  }
}

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      const allowLocalNetwork = appConfig.env !== 'production' && isLocalNetworkFrontend(origin || '');
      if (!origin || allowedOrigins.has(origin) || allowLocalNetwork) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: false,
}));

const isDev = appConfig.env !== 'production';

// Rutas con riesgo de fuerza bruta: son las únicas que usan el almacén
// compartido (un contador en PostgreSQL por petición).
const SHARED_LIMIT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/forgot-password',
  '/api/auth/password-recovery-request',
  '/api/auth/reset-password',
]);

// La teleconsulta consulta señales cada 1,2 s (≈50 peticiones por minuto y por
// participante), así que el límite general la dejaría sin servicio a los pocos
// minutos. Estas rutas tienen su propio cupo; el contador es por IP, de modo
// que dos participantes de la misma red lo comparten.
const TELECONSULTATION_PATH = '/api/appointments/teleconsulta';

// El límite general se queda en memoria: escribir en la base en cada petición
// de toda la API es un costo desproporcionado para un límite antiabuso.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.API_RATE_LIMIT_MAX) || (isDev ? 1000 : 300),
  standardHeaders: true,
  legacyHeaders: false,
  // Las rutas sensibles las cuenta `authLimiter` y la señalización de la
  // teleconsulta su propio limitador; así cada petición incrementa un solo
  // contador y no dos.
  skip: (req: Request) => {
    const path = req.originalUrl.split('?')[0];
    return SHARED_LIMIT_PATHS.has(path) || path.startsWith(TELECONSULTATION_PATH);
  },
  message: { success: false, message: 'Too many requests, please try again later.' }
});

// Cupo propio de la sala: alcanza para varias horas de consulta de dos
// participantes detrás de la misma IP sin volver a cortar la llamada.
const teleconsultationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.TELECONSULTATION_RATE_LIMIT_MAX) || (isDev ? 6000 : 3000),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas actualizaciones de la teleconsulta. Reintenta en unos segundos.' },
});

// Login y recuperación de contraseña sí necesitan el contador compartido:
// el límite debe valer para todo el despliegue, no por instancia.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || (isDev ? 1000 : 20),
  standardHeaders: true,
  legacyHeaders: false,
  store: new PostgresRateLimitStore('auth'),
  message: { success: false, message: 'Too many login attempts, please try again later.' }
});

app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '24mb' }));
app.use(express.urlencoded({ limit: process.env.URLENCODED_BODY_LIMIT || '24mb', extended: true }));
app.use(csrfMiddleware);

// Public static files
app.use('/uploads/avatars', express.static(path.join(uploadDir, 'avatars')));
app.use('/uploads/prescription-logos', express.static(path.join(uploadDir, 'prescription-logos')));
app.use(requestLogger);
app.use(maintenanceMiddleware);

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'SaludClick API is running',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api', apiLimiter);
app.use(TELECONSULTATION_PATH, teleconsultationLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/password-recovery-request', authLimiter);
app.use('/api/auth/reset-password', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/medical-records', medicalRoutes);
app.use('/api/doctor-request', doctorRequestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/secretaries', secretaryRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/doctor', clinicalRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/lab-orders', labOrderRoutes);
app.use('/api/icd10', icd10Routes);
app.use('/api/vademecum', vademecumRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/reviews', reviewRoutes);

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    data: null,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || err,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
    meta: undefined,
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    data: null,
    error: 'Route not found',
    message: 'Route not found',
    meta: undefined,
  });
});

export default app;
