/**
 * Verifica la configuración SMTP y, opcionalmente, envía un correo de prueba.
 *
 *   node scripts/test-smtp.js                 -> solo comprueba conexión y credenciales
 *   node scripts/test-smtp.js correo@dominio  -> además envía un correo de prueba a esa dirección
 *
 * Las credenciales se leen de backend/.env (SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS, SMTP_FROM). No se imprime la contraseña.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const nodemailer = require('nodemailer');

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT || 587);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || user;

function mask(value) {
  if (!value) return '(vacío)';
  const [name, domain] = String(value).split('@');
  if (!domain) return `${value.slice(0, 2)}***`;
  return `${name.slice(0, 2)}***@${domain}`;
}

async function main() {
  console.log('Host:', host || '(vacío)');
  console.log('Puerto:', port, port === 465 ? '(SSL)' : '(STARTTLS)');
  console.log('Usuario:', mask(user));
  console.log('Remitente:', mask(from));
  console.log('Contraseña:', pass ? `definida (${pass.replace(/\s/g, '').length} caracteres)` : '(vacía)');

  if (!host || !user || !pass) {
    console.error('\nFaltan SMTP_HOST, SMTP_USER o SMTP_PASS en backend/.env');
    process.exit(1);
  }

  if (pass.replace(/\s/g, '').length !== 16) {
    console.warn('\nAviso: una contraseña de aplicación de Gmail tiene 16 caracteres. Revisa SMTP_PASS.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.verify();
  console.log('\nConexión y autenticación SMTP: OK');

  const destino = process.argv[2];
  if (!destino) {
    console.log('No se envió ningún correo. Para enviar una prueba: node scripts/test-smtp.js destino@dominio.com');
    return;
  }

  const info = await transporter.sendMail({
    from,
    to: destino,
    subject: 'Prueba SMTP SaludClick',
    text: 'Si recibiste este correo, el envío desde SaludClick está funcionando.',
    html: '<p>Si recibiste este correo, el envío desde <strong>SaludClick</strong> está funcionando.</p>',
  });

  console.log('Correo enviado a', destino, '- id:', info.messageId);
}

main().catch((error) => {
  console.error('\nError SMTP:', error.message);
  if (error.responseCode === 535 || /invalid login|username and password/i.test(error.message)) {
    console.error('Gmail rechazó las credenciales. Genera una contraseña de aplicación en https://myaccount.google.com/apppasswords y actualiza SMTP_PASS.');
  }
  process.exit(1);
});
