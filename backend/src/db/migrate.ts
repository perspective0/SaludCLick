import fs from 'fs';
import path from 'path';
import { getConnection, query } from './index';

/**
 * Migraciones versionadas.
 *
 * El esquema vive en `database/migrations/*.sql` y se aplica una sola vez, en
 * orden, dentro de una transacción por archivo. Así el esquema es reproducible
 * y auditable, en lugar de depender de cientos de `CREATE TABLE IF NOT EXISTS`
 * repartidos por los controladores.
 *
 * Adopción de una base ya existente: si no hay ninguna migración registrada y
 * la tabla `users` ya existe, la primera migración (baseline) se marca como
 * aplicada sin volver a ejecutarla.
 */
const MIGRATIONS_DIR = process.env.MIGRATIONS_DIR
  ? path.resolve(process.env.MIGRATIONS_DIR)
  : path.resolve(__dirname, '../../migrations');

async function usersTableExists() {
  const result = await query("SELECT to_regclass('public.users') AS reg");
  return Boolean(result.rows[0]?.reg);
}

export async function runMigrations(): Promise<string[]> {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.warn(`Migraciones: no existe el directorio ${MIGRATIONS_DIR}, se omite.`);
    return [];
  }

  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const files = fs.readdirSync(MIGRATIONS_DIR).filter((file) => file.endsWith('.sql')).sort();
  const appliedResult = await query('SELECT name FROM schema_migrations');
  const applied = new Set<string>(appliedResult.rows.map((row: { name: string }) => row.name));

  if (applied.size === 0 && files.length > 0 && (await usersTableExists())) {
    await query('INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT DO NOTHING', [files[0]]);
    applied.add(files[0]);
    console.log(`Migraciones: ${files[0]} adoptada como baseline de una base existente.`);
  }

  const executed: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    // Los dumps de pg_dump incluyen metacomandos de psql (\restrict y
    // \unrestrict) que no son SQL, y dejan `search_path` vacío: se filtran y se
    // restablece el esquema público para las sentencias propias del runner.
    const sql = fs
      .readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
      .split(/\r?\n/)
      .filter((line) => !line.startsWith('\\'))
      .join('\n');
    const client = await getConnection();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('SET LOCAL search_path = public, pg_catalog');
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      // El dump dejó `search_path` vacío en la sesión: se restaura antes de
      // devolver la conexión al pool.
      await client.query('SET search_path = public, pg_catalog');
      await client.query('COMMIT');
      executed.push(file);
      console.log(`Migraciones: aplicada ${file}`);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => null);
      throw new Error(`Falló la migración ${file}: ${(error as Error).message}`);
    } finally {
      client.release();
    }
  }

  return executed;
}

if (require.main === module) {
  runMigrations()
    .then(async (executed) => {
      console.log(executed.length ? `Migraciones aplicadas: ${executed.join(', ')}` : 'No había migraciones pendientes.');
      const { closePool } = await import('./index');
      await closePool();
    })
    .catch(async (error) => {
      console.error(error);
      const { closePool } = await import('./index');
      await closePool().catch(() => null);
      process.exit(1);
    });
}
