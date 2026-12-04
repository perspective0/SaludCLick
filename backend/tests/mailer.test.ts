import { getSettings } from '../src/services/settingsService';
import { sendEmail } from '../src/utils/mailer';

jest.mock('../src/services/settingsService', () => ({
  getSettings: jest.fn(),
}));

describe('Gmail API email delivery', () => {
  const originalEnv = process.env;
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      EMAIL_PROVIDER: 'gmail-api',
      GOOGLE_CLIENT_ID: 'google-client-id',
      GOOGLE_CLIENT_SECRET: 'google-client-secret',
      GMAIL_API_REFRESH_TOKEN: 'refresh-token',
      GMAIL_API_FROM: 'SaludClick <saludclick.info@gmail.com>',
    };
    (getSettings as jest.Mock).mockResolvedValue({ emailNotifications: true });
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchMock.mockRestore();
    process.env = originalEnv;
    jest.clearAllMocks();
  });

  it('refreshes OAuth credentials and sends a MIME message over HTTPS', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'short-lived-access-token' }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => '',
      } as Response);

    const sent = await sendEmail({
      to: 'patient@example.com',
      subject: 'Verify your email',
      text: 'Open the link',
      html: '<img src="cid:logo">',
      attachments: [{
        filename: 'logo.png',
        content: Buffer.from('logo'),
        cid: 'logo',
      }],
    });

    expect(sent).toBe(true);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://oauth2.googleapis.com/token',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer short-lived-access-token' }),
      }),
    );

    const messageBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    const decodedMessage = Buffer.from(messageBody.raw, 'base64url').toString('utf8');
    expect(decodedMessage).toContain('To: patient@example.com');
    expect(decodedMessage).toContain('Subject: Verify your email');
    expect(decodedMessage).toContain('Content-ID: <logo>');
  });

  it('does not call Gmail API if the refresh token is rejected', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ error: 'invalid_grant' }),
    } as Response);

    await expect(sendEmail({
      to: 'patient@example.com',
      subject: 'Verify your email',
      text: 'Open the link',
    })).rejects.toThrow('Google no pudo renovar el token de Gmail (400): invalid_grant');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports Gmail API delivery errors', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'short-lived-access-token' }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: async () => 'insufficient authentication scopes',
      } as Response);

    await expect(sendEmail({
      to: 'patient@example.com',
      subject: 'Verify your email',
      text: 'Open the link',
    })).rejects.toThrow('Gmail API rechazó el correo (403): insufficient authentication scopes');
  });

  it('requires the Gmail API refresh token when selected', async () => {
    delete process.env.GMAIL_API_REFRESH_TOKEN;

    await expect(sendEmail({
      to: 'patient@example.com',
      subject: 'Verify your email',
      text: 'Open the link',
    })).rejects.toThrow('Gmail API requiere GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET y GMAIL_API_REFRESH_TOKEN.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('respects disabled email notifications', async () => {
    (getSettings as jest.Mock).mockResolvedValue({ emailNotifications: false });

    const sent = await sendEmail({
      to: 'patient@example.com',
      subject: 'Verify your email',
      text: 'Open the link',
    });

    expect(sent).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
