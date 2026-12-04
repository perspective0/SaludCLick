import nodemailer from 'nodemailer';
import { getSettings } from '../services/settingsService';

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const fromEmail = process.env.SMTP_FROM || smtpUser;

const isConfigured = Boolean(smtpHost && smtpUser && smtpPass);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    })
  : null;

const gmailMimeTransporter = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: 'windows',
});

export type EmailAttachment = {
  filename: string;
  path?: string;
  cid?: string;
  content?: Buffer | string;
};

type EmailOptions = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
};

async function getGmailApiAccessToken(): Promise<string> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_API_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Gmail API requiere GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET y GMAIL_API_REFRESH_TOKEN.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
      signal: controller.signal,
    });
    const result = await response.json() as {
      access_token?: unknown;
      error?: unknown;
      error_description?: unknown;
    };

    if (!response.ok || typeof result.access_token !== 'string') {
      const error = typeof result.error_description === 'string'
        ? result.error_description
        : typeof result.error === 'string'
          ? result.error
          : 'respuesta inválida';
      throw new Error(`Google no pudo renovar el token de Gmail (${response.status}): ${error}`);
    }

    return result.access_token;
  } finally {
    clearTimeout(timeout);
  }
}

async function sendWithGmailApi(options: EmailOptions): Promise<boolean> {
  const from = process.env.GMAIL_API_FROM || smtpUser;
  if (!from) throw new Error('Gmail API requiere GMAIL_API_FROM o SMTP_USER.');

  const message = await gmailMimeTransporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments: options.attachments,
  });

  if (!Buffer.isBuffer(message.message)) {
    throw new Error('No se pudo construir el mensaje MIME para Gmail API.');
  }

  const raw = message.message.toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const accessToken = await getGmailApiAccessToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const details = (await response.text()).slice(0, 500);
      throw new Error(`Gmail API rechazó el correo (${response.status}): ${details}`);
    }

    return true;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Envía un correo. Devuelve true solo cuando el proveedor aceptó el mensaje.
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const settings = await getSettings('notifications');
  if (!settings.emailNotifications) return false;

  const provider = (process.env.EMAIL_PROVIDER || 'smtp').toLowerCase();
  if (provider === 'gmail-api') return sendWithGmailApi(options);
  if (provider !== 'smtp') throw new Error(`EMAIL_PROVIDER no soportado: ${provider}`);

  const configuredHost = settings.smtpHost || smtpHost;
  const configuredPort = Number(settings.smtpPort || smtpPort);
  const configuredUser = settings.smtpUser || smtpUser;
  const configuredPass = settings.smtpPassword || smtpPass;
  const configuredFrom = process.env.SMTP_FROM || configuredUser;
  const activeTransporter = configuredHost && configuredUser && configuredPass
    ? nodemailer.createTransport({ host: configuredHost, port: configuredPort, secure: configuredPort === 465, auth: { user: configuredUser, pass: configuredPass } })
    : transporter;
  if (!activeTransporter || !configuredFrom) {
    console.log('SMTP no configurado, no se envía email:', options.subject, options.to);
    return false;
  }

  await activeTransporter.sendMail({
    from: configuredFrom,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments: options.attachments,
  });

  return true;
}

export async function sendAdminNotification(options: { subject: string; text: string }) {
  const general = await getSettings('general');
  const adminEmail = general.adminEmail || process.env.SMTP_ADMIN || smtpUser;
  if (!adminEmail) {
    console.log('SMTP_ADMIN no configurado, no se envía notificación administrativa.');
    return;
  }

  await sendEmail({
    to: adminEmail,
    subject: options.subject,
    text: options.text,
  });
}
