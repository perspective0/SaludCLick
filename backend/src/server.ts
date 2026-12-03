import app from './app';
import { runMigrations } from './db/migrate';
import { startWhatsAppReminderScheduler } from './services/whatsappReminderService';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  // El esquema se aplica antes de aceptar peticiones.
  if (process.env.RUN_MIGRATIONS_ON_START !== 'false') {
    await runMigrations();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SaludClick API running on http://localhost:${PORT} (red local habilitada)`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    startWhatsAppReminderScheduler();
  });
}

start().catch((error) => {
  console.error('No se pudo iniciar la API:', error);
  process.exit(1);
});
