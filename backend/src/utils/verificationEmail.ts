import fs from 'fs';
import path from 'path';

const LOGO_CID = 'saludclick-logo@saludclick';

function resolveLogoPath(): string | null {
  const candidates = [
    path.join(__dirname, '..', '..', 'assets', 'saludclick.png'),
    path.join(process.cwd(), 'assets', 'saludclick.png'),
    path.join(process.cwd(), 'backend', 'assets', 'saludclick.png'),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  return found || null;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildVerificationEmail(options: { name?: string | null; link: string; expiresInHours?: number }) {
  const nombre = escapeHtml((options.name || 'hola').trim() || 'hola');
  const enlace = options.link;
  const horas = options.expiresInHours || 24;
  const logoSrc = 'cid:' + LOGO_CID;

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Confirma tu correo para activar tu cuenta de SaludClick.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;border:1px solid #e2e8f0;overflow:hidden;">
        <tr><td style="height:6px;background-color:#0284c7;font-size:0;line-height:0;">&nbsp;</td></tr>
        <tr>
          <td align="center" style="padding:30px 32px 22px;background-color:#ffffff;">
            <img src="${logoSrc}" alt="SaludClick — Tu salud, a un clic de distancia" width="260" style="display:block;width:260px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;">
          </td>
        </tr>
        <tr><td style="height:1px;background-color:#e2e8f0;font-size:0;line-height:0;">&nbsp;</td></tr>
        <tr>
          <td style="padding:32px 32px 8px;">
            <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">Hola ${nombre}, verificá tu correo</h1>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
              Gracias por registrarte en SaludClick. Para activar tu cuenta y poder agendar citas, confirmá que este correo es tuyo.
            </p>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 22px;">
              <tr>
                <td style="border-radius:10px;background-color:#0284c7;">
                  <a href="${enlace}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">Verificar mi correo</a>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">
              El enlace vence en ${horas} horas. Si el botón no funciona, copiá y pegá esta dirección en tu navegador:
            </p>
            <p style="margin:0 0 24px;font-size:12px;line-height:1.5;word-break:break-all;color:#0284c7;">${enlace}</p>
            <div style="border-top:1px solid #e2e8f0;padding:18px 0 0;">
              <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">
                Si no creaste una cuenta en SaludClick, ignorá este mensaje y no se activará nada.
              </p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 32px 28px;">
            <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
              SaludClick · Santo Domingo, República Dominicana<br>
              Este es un correo automático, no respondas a este mensaje.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    `Hola ${(options.name || '').trim() || ''}, verificá tu correo`.replace(' ,', ','),
    '',
    'Gracias por registrarte en SaludClick. Para activar tu cuenta y poder agendar citas, confirmá que este correo es tuyo.',
    '',
    `Verificá tu correo abriendo este enlace (vence en ${horas} horas):`,
    enlace,
    '',
    'Si no creaste una cuenta en SaludClick, ignorá este mensaje y no se activará nada.',
    '',
    'SaludClick · Tu salud, a un clic de distancia',
    'Santo Domingo, República Dominicana',
    'Este es un correo automático, no respondas a este mensaje.',
  ].join('\n');

  const logoPath = resolveLogoPath();
  const attachments = logoPath
    ? [{ filename: 'saludclick.png', path: logoPath, cid: LOGO_CID }]
    : [];

  return {
    subject: 'Verificá tu correo electrónico — SaludClick',
    text,
    html,
    attachments,
  };
}
