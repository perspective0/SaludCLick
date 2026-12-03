/* eslint-disable @typescript-eslint/no-var-requires */
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

type Outgoing = { to: string; subject: string; html: string; text?: string; attachments?: any[] };
const outbox: Outgoing[] = [];

// Intercepta el correo para leer el enlace real que se envía. Sigue enviando
// por Gmail salvo a direcciones *.test (usadas para el caso de conflicto).
const mailer = require('../src/utils/mailer');
const realSendEmail = mailer.sendEmail;
mailer.sendEmail = async (options: Outgoing) => {
  outbox.push(options);
  if (options.to.endsWith('.test')) return true;
  return realSendEmail(options);
};

const app = require('../src/app').default;
const { query, queryOne } = require('../src/db');
const pool = require('../src/db').default;
const { ensureEmailVerificationSchema } = require('../src/services/emailVerificationService');
const { ensurePendingPatientClaimsTable } = require('../src/services/patientClaimService');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const PORT = Number(process.env.E2E_PORT) || 5057;
const BASE = `http://127.0.0.1:${PORT}/api`;

let failures = 0;
function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    console.log(`  OK   ${label}`);
  } else {
    failures += 1;
    console.log(`  FALLA ${label}${detail === undefined ? '' : ` -> ${JSON.stringify(detail)}`}`);
  }
}

type HttpResult = { status: number; body: any };

async function post(route: string, body: unknown, token?: string): Promise<HttpResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BASE}${route}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

async function get(route: string, token?: string): Promise<HttpResult> {
  const response = await fetch(`${BASE}${route}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

async function ensureColumns() {
  await query('ALTER TABLE patients ADD COLUMN IF NOT EXISTS document_number VARCHAR(30)').catch(() => null);
  await query('ALTER TABLE patients ADD COLUMN IF NOT EXISTS manual_patient_created_at TIMESTAMP').catch(() => null);
  await query('ALTER TABLE patients ADD COLUMN IF NOT EXISTS account_claimed_at TIMESTAMP').catch(() => null);
}

async function createManualPatient(params: { firstName: string; lastName: string; documentNumber: string; placeholderEmail: string }) {
  const id = uuidv4();
  const password = await bcrypt.hash('FixtureC2!2026', 10);
  await query(
    `INSERT INTO users (id, email, password, first_name, last_name, role, is_active, email_verified_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'patient', false, NULL, NOW(), NOW())`,
    [id, params.placeholderEmail, password, params.firstName, params.lastName]
  );
  await query(
    `INSERT INTO patients (id, document_number, manual_patient_created_at, account_claimed_at)
     VALUES ($1, $2, NOW(), NULL)`,
    [id, params.documentNumber]
  );
  return id;
}

function lastEmailTo(address: string) {
  for (let i = outbox.length - 1; i >= 0; i -= 1) {
    if (outbox[i].to.toLowerCase() === address.toLowerCase()) return outbox[i];
  }
  return null;
}

function tokenFromEmail(email: Outgoing) {
  const match = String(email.html || '').match(/verify-email\?token=([a-f0-9]{64})/);
  return match ? match[1] : null;
}

async function cleanup(ids: string[]) {
  if (!ids.length) return;
  await query('DELETE FROM email_verification_tokens WHERE user_id = ANY($1::uuid[])', [ids]).catch(() => null);
  await query('DELETE FROM pending_patient_claims WHERE user_id = ANY($1::uuid[])', [ids]).catch(() => null);
  await query('DELETE FROM patients WHERE id = ANY($1::uuid[])', [ids]).catch(() => null);
  await query('DELETE FROM users WHERE id = ANY($1::uuid[])', [ids]).catch(() => null);
}

async function main() {
  await ensureColumns();
  await ensureEmailVerificationSchema();
  await ensurePendingPatientClaimsTable();
  const server = app.listen(PORT, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  console.log(`Servidor de prueba en ${BASE}`);

  const created: string[] = [];
  const stamp = Date.now();
  const requestedEmail = 'saludclick.info@gmail.com';
  const password = 'C2Prueba!2026';

  try {
    console.log('\n[1] Registro que coincide con una ficha manual (por cédula y nombre)');
    const manualId = await createManualPatient({
      firstName: 'Prueba',
      lastName: 'Reclamo Manual',
      documentNumber: `001-${String(stamp).slice(-7)}-1`,
      placeholderEmail: `manual+${stamp}@saludclick.local`,
    });
    created.push(manualId);

    const register = await post('/auth/register', {
      email: requestedEmail,
      password,
      firstName: 'Prueba',
      lastName: 'Reclamo Manual',
      phone: '8095550000',
      role: 'patient',
      documentNumber: `001-${String(stamp).slice(-7)}-1`,
    });
    check('registro responde 200', register.status === 200, register.status);
    check('marca que falta verificar el correo', register.body?.data?.requiresEmailVerification === true, register.body);
    check('deja el reclamo como pendiente', register.body?.data?.pendingPatientClaim === true, register.body);
    check('confirma el envío del correo', register.body?.data?.verificationEmailSent === true, register.body);

    // express-validator normaliza Gmail quitando los puntos de la parte local.
    const accountEmail = String(register.body?.data?.user?.email || '');
    check('la cuenta usa el correo normalizado por Gmail', accountEmail === 'saludclickinfo@gmail.com', accountEmail);

    console.log('\n[2] La ficha y la cuenta manual siguen intactas');
    const manualUser = await queryOne('SELECT email, email_verified_at FROM users WHERE id = $1', [manualId]);
    const manualPatient = await queryOne('SELECT account_claimed_at FROM patients WHERE id = $1', [manualId]);
    const pending = await queryOne('SELECT email FROM pending_patient_claims WHERE user_id = $1', [manualId]);
    check('el correo del registro manual no cambió', manualUser?.email === `manual+${stamp}@saludclick.local`, manualUser);
    check('la ficha sigue sin reclamar', manualPatient?.account_claimed_at === null, manualPatient);
    check('el reclamo quedó guardado para el correo real', pending?.email === accountEmail, pending);

    console.log('\n[3] Login antes de verificar');
    const blockedLogin = await post('/auth/login', { email: accountEmail, password });
    check('login responde 403', blockedLogin.status === 403, blockedLogin.status);
    check('código EMAIL_NOT_VERIFIED', blockedLogin.body?.code === 'EMAIL_NOT_VERIFIED', blockedLogin.body);

    console.log('\n[4] Correo enviado y enlace');
    const email = lastEmailTo(accountEmail);
    check('se generó el correo de verificación', Boolean(email), null);
    const token = email ? tokenFromEmail(email) : null;
    check('el correo trae un enlace con token de 64 caracteres', Boolean(token), null);
    check('el correo incluye el logo embebido', Boolean(email?.attachments?.some((a: any) => a.cid === 'saludclick-logo@saludclick')), email?.attachments?.length);
    check('el asunto es el esperado', /Verificá tu correo electrónico/i.test(String(email?.subject || '')), email?.subject);

    console.log('\n[5] Clic en el enlace (POST /auth/verify-email)');
    const verified = await post('/auth/verify-email', { token });
    check('verificación responde 200', verified.status === 200, { status: verified.status, body: verified.body });
    check('el correo verificado es el registrado', verified.body?.data?.email === accountEmail, verified.body?.data);

    const claimedUser = await queryOne('SELECT email, email_verified_at, is_active FROM users WHERE id = $1', [manualId]);
    const claimedPatient = await queryOne('SELECT account_claimed_at FROM patients WHERE id = $1', [manualId]);
    const pendingAfter = await queryOne('SELECT email FROM pending_patient_claims WHERE user_id = $1', [manualId]);
    check('la cuenta adoptó el correo verificado', claimedUser?.email === accountEmail, claimedUser);
    check('la cuenta quedó verificada y activa', Boolean(claimedUser?.email_verified_at) && claimedUser?.is_active === true, claimedUser);
    check('la ficha quedó reclamada', Boolean(claimedPatient?.account_claimed_at), claimedPatient);
    check('el reclamo pendiente se borró', pendingAfter === null, pendingAfter);

    console.log('\n[6] Login después de verificar');
    const login = await post('/auth/login', { email: accountEmail, password });
    check('login responde 200', login.status === 200, { status: login.status, message: login.body?.message });
    check('devuelve token de sesión', typeof login.body?.data?.token === 'string', null);
    const sessionToken = login.body?.data?.token;
    if (sessionToken) {
      const payload = JSON.parse(Buffer.from(sessionToken.split('.')[1], 'base64').toString('utf8'));
      check('el JWT lleva emailVerified=true', payload.emailVerified === true, { emailVerified: payload.emailVerified, role: payload.role });
      const profile = await get('/patient/profile', sessionToken);
      check('la ruta clínica protegida responde 200', profile.status === 200, profile.status);
    }

    console.log('\n[7] Segundo clic con el mismo enlace');
    const replay = await post('/auth/verify-email', { token });
    check('el token de un solo uso se rechaza', replay.status === 400 && replay.body?.code === 'INVALID_TOKEN', { status: replay.status, code: replay.body?.code });

    console.log('\n[8] La ficha ya reclamada no se aplica al verificar');
    const guardEmail = `c2.guarda.${stamp}@saludclick.test`;
    const guardManualId = await createManualPatient({
      firstName: 'Guarda',
      lastName: 'Ficha Tomada',
      documentNumber: `002-${String(stamp).slice(-7)}-2`,
      placeholderEmail: `manual+guarda+${stamp}@saludclick.local`,
    });
    created.push(guardManualId);

    const guardRegister = await post('/auth/register', {
      email: guardEmail,
      password,
      firstName: 'Guarda',
      lastName: 'Ficha Tomada',
      phone: '8095550001',
      role: 'patient',
      documentNumber: `002-${String(stamp).slice(-7)}-2`,
    });
    check('registro del caso guarda responde 200', guardRegister.status === 200, guardRegister.status);
    const guardAccountEmail = String(guardRegister.body?.data?.user?.email || guardEmail);
    const guardToken = tokenFromEmail(lastEmailTo(guardAccountEmail) as Outgoing);
    check('se capturó el token del caso guarda', Boolean(guardToken), null);

    // Otra cuenta reclama la ficha entre el registro y la verificación.
    await query('UPDATE patients SET account_claimed_at = NOW() WHERE id = $1', [guardManualId]);

    const guardVerify = await post('/auth/verify-email', { token: guardToken });
    check('verificación responde 409', guardVerify.status === 409, guardVerify.status);
    check('código PATIENT_RECORD_ALREADY_CLAIMED', guardVerify.body?.code === 'PATIENT_RECORD_ALREADY_CLAIMED', guardVerify.body);

    const guardUser = await queryOne('SELECT email, email_verified_at FROM users WHERE id = $1', [guardManualId]);
    const guardTokenRow = await queryOne('SELECT used_at FROM email_verification_tokens WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [guardManualId]);
    check('no se activó la cuenta del caso guarda', guardUser?.email_verified_at === null, guardUser);
    check('no se cambió el correo del registro manual', String(guardUser?.email || '').startsWith('manual+guarda+'), guardUser);
    check('el token no se consumió (se puede reintentar tras soporte)', guardTokenRow?.used_at === null, guardTokenRow);

    console.log('\n[9] Dos correos no dejan dos reclamos para la misma ficha');
    const firstClaimEmail = `c2.primero.${stamp}@saludclick.test`;
    const secondClaimEmail = `c2.segundo.${stamp}@saludclick.test`;
    const sharedDocument = `003-${String(stamp).slice(-7)}-3`;
    const sharedManualId = await createManualPatient({
      firstName: 'Ficha',
      lastName: 'Unica',
      documentNumber: sharedDocument,
      placeholderEmail: `manual+unica+${stamp}@saludclick.local`,
    });
    created.push(sharedManualId);

    const firstClaimRegister = await post('/auth/register', {
      email: firstClaimEmail,
      password,
      firstName: 'Ficha',
      lastName: 'Unica',
      phone: '8095550002',
      role: 'patient',
      documentNumber: sharedDocument,
    });
    check('el primer correo guarda el reclamo', firstClaimRegister.status === 200 && firstClaimRegister.body?.data?.pendingPatientClaim === true, firstClaimRegister.status);

    const secondClaimRegister = await post('/auth/register', {
      email: secondClaimEmail,
      password,
      firstName: 'Ficha',
      lastName: 'Unica',
      phone: '8095550003',
      role: 'patient',
      documentNumber: sharedDocument,
    });
    check('el segundo correo responde 409', secondClaimRegister.status === 409, { status: secondClaimRegister.status, body: secondClaimRegister.body });
    check('código PATIENT_RECORD_CLAIM_IN_PROGRESS', secondClaimRegister.body?.code === 'PATIENT_RECORD_CLAIM_IN_PROGRESS', secondClaimRegister.body);

    const claimsForFicha = await query('SELECT email FROM pending_patient_claims WHERE user_id = $1', [sharedManualId]);
    check('la ficha tiene un solo reclamo pendiente', claimsForFicha.rowCount === 1, claimsForFicha.rows);
    check('el reclamo es del primer correo', claimsForFicha.rows[0]?.email === firstClaimEmail, claimsForFicha.rows);
    check('al segundo correo no se le envió correo', lastEmailTo(secondClaimEmail) === null, null);

    const firstClaimToken = tokenFromEmail(lastEmailTo(firstClaimEmail) as Outgoing);
    check('se capturó el token del primer correo', Boolean(firstClaimToken), null);
    const firstClaimVerify = await post('/auth/verify-email', { token: firstClaimToken });
    check('la verificación del primer correo responde 200', firstClaimVerify.status === 200, { status: firstClaimVerify.status, body: firstClaimVerify.body });

    const sharedUser = await queryOne('SELECT email, email_verified_at FROM users WHERE id = $1', [sharedManualId]);
    const sharedPatient = await queryOne('SELECT account_claimed_at FROM patients WHERE id = $1', [sharedManualId]);
    check('la cuenta queda con el correo del primer registro', sharedUser?.email === firstClaimEmail, sharedUser);
    check('la cuenta quedó verificada', Boolean(sharedUser?.email_verified_at), sharedUser);
    check('la ficha quedó reclamada', Boolean(sharedPatient?.account_claimed_at), sharedPatient);

    console.log('\n[10] Un reclamo con el enlace vencido libera la ficha');
    const staleDocument = `005-${String(stamp).slice(-7)}-5`;
    const staleManualId = await createManualPatient({
      firstName: 'Reclamo',
      lastName: 'Vencido',
      documentNumber: staleDocument,
      placeholderEmail: `manual+vencido+${stamp}@saludclick.local`,
    });
    created.push(staleManualId);

    const abandonedEmail = `c2.abandonado.${stamp}@saludclick.test`;
    const replacementEmail = `c2.reemplazo.${stamp}@saludclick.test`;
    const abandonedRegister = await post('/auth/register', {
      email: abandonedEmail,
      password,
      firstName: 'Reclamo',
      lastName: 'Vencido',
      phone: '8095550004',
      role: 'patient',
      documentNumber: staleDocument,
    });
    check('el primer correo guarda el reclamo', abandonedRegister.status === 200 && abandonedRegister.body?.data?.pendingPatientClaim === true, abandonedRegister.status);
    const abandonedToken = tokenFromEmail(lastEmailTo(abandonedEmail) as Outgoing);
    check('se capturó el token abandonado', Boolean(abandonedToken), null);

    // Nadie hace clic y el enlace de 24 h vence.
    await query("UPDATE email_verification_tokens SET expires_at = NOW() - interval '1 minute' WHERE user_id = $1", [staleManualId]);

    const replacementRegister = await post('/auth/register', {
      email: replacementEmail,
      password,
      firstName: 'Reclamo',
      lastName: 'Vencido',
      phone: '8095550005',
      role: 'patient',
      documentNumber: staleDocument,
    });
    check('el segundo correo puede reclamar la ficha liberada', replacementRegister.status === 200 && replacementRegister.body?.data?.pendingPatientClaim === true, { status: replacementRegister.status, body: replacementRegister.body });

    const claimAfterReplacement = await query('SELECT email FROM pending_patient_claims WHERE user_id = $1', [staleManualId]);
    check('queda un solo reclamo', claimAfterReplacement.rowCount === 1, claimAfterReplacement.rows);
    check('el reclamo es del correo nuevo', claimAfterReplacement.rows[0]?.email === replacementEmail, claimAfterReplacement.rows);

    const expiredVerify = await post('/auth/verify-email', { token: abandonedToken });
    check('el enlace vencido ya no sirve', expiredVerify.status === 400 && expiredVerify.body?.code === 'INVALID_TOKEN', { status: expiredVerify.status, code: expiredVerify.body?.code });

    const replacementToken = tokenFromEmail(lastEmailTo(replacementEmail) as Outgoing);
    const replacementVerify = await post('/auth/verify-email', { token: replacementToken });
    check('el correo nuevo verifica la cuenta', replacementVerify.status === 200, { status: replacementVerify.status, body: replacementVerify.body });
    const reclaimedUser = await queryOne('SELECT email, email_verified_at FROM users WHERE id = $1', [staleManualId]);
    check('la cuenta queda con el correo nuevo', reclaimedUser?.email === replacementEmail && Boolean(reclaimedUser?.email_verified_at), reclaimedUser);

    console.log('\n[11] Cerrar sesión revoca el token en el servidor');
    const relogin = await post('/auth/login', { email: accountEmail, password });
    check('login responde 200', relogin.status === 200, relogin.status);
    const reloginToken = String(relogin.body?.data?.token || '');
    check('el token lleva jti y typ=session', (() => {
      const payload = JSON.parse(Buffer.from(reloginToken.split('.')[1] || '', 'base64').toString('utf8'));
      return typeof payload.jti === 'string' && payload.typ === 'session' && Boolean(payload.iss) && Boolean(payload.aud);
    })(), null);

    const beforeLogout = await get('/patient/profile', reloginToken);
    check('el token sirve antes de cerrar sesión', beforeLogout.status === 200, beforeLogout.status);

    const loggedOut = await post('/auth/logout', {}, reloginToken);
    check('logout responde 200', loggedOut.status === 200, loggedOut.status);

    const afterLogout = await get('/patient/profile', reloginToken);
    check('el token revocado deja de servir (401)', afterLogout.status === 401, afterLogout.status);
    const revokedRow = await queryOne('SELECT jti FROM revoked_sessions ORDER BY created_at DESC LIMIT 1');
    check('la revocación quedó registrada', Boolean(revokedRow?.jti), revokedRow);
  } finally {
    await cleanup(created).catch((error) => console.error('Limpieza falló:', error?.message));
    await new Promise((resolve) => server.close(resolve as any));
    await pool.end().catch(() => null);
  }

  console.log(failures === 0 ? '\nRESULTADO: todo OK' : `\nRESULTADO: ${failures} comprobaciones fallaron`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error('E2E falló:', error);
  process.exit(1);
});
