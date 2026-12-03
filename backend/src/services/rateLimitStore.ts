import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';
import {query} from '../db';
import { queryOnce } from '../db/once';

/**
 * Almacén compartido para `express-rate-limit`.
 *
 * El almacén en memoria de express-rate-limit cuenta por proceso: con varias
 * instancias (Render, PM2, contenedores) el límite efectivo se multiplica por
 * el número de instancias. Guardar los contadores en PostgreSQL hace que el
 * límite sea único para todo el despliegue.
 */
let schemaPromise: Promise<void> | null = null;

export function ensureRateLimitSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await queryOnce(`
        CREATE TABLE IF NOT EXISTS rate_limit_hits (
          bucket_key VARCHAR(320) PRIMARY KEY,
          hits INTEGER NOT NULL DEFAULT 0,
          reset_at TIMESTAMPTZ NOT NULL
        )
      `);
      await queryOnce('CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_reset ON rate_limit_hits(reset_at)');
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/** Restablece la caché del esquema. Solo para pruebas. */
export function resetRateLimitSchemaCache() {
  schemaPromise = null;
}

export class PostgresRateLimitStore implements Store {
  public windowMs = 15 * 60 * 1000;
  // Los contadores son compartidos entre instancias (viven en PostgreSQL), así
  // que las claves no son locales a este proceso. También evita que dos
  // limitadores distintos compartan la misma clave de validación.
  public localKeys = true;

  constructor(private readonly namespace: string) {}

  init(options: Options) {
    this.windowMs = options.windowMs;
  }

  private key(key: string) {
    return `${this.namespace}:${key}`.slice(0, 320);
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    await ensureRateLimitSchema();
    const bucketKey = this.key(key);
    // Purga oportunista de ventanas ya vencidas.
    if (Math.random() < 0.05) {
      await query('DELETE FROM rate_limit_hits WHERE reset_at < NOW() - INTERVAL \'1 hour\'');
    }
    const result = await query(
      `INSERT INTO rate_limit_hits (bucket_key, hits, reset_at)
       VALUES ($1, 1, NOW() + ($2::bigint || ' milliseconds')::interval)
       ON CONFLICT (bucket_key) DO UPDATE SET
         hits = CASE WHEN rate_limit_hits.reset_at <= NOW() THEN 1 ELSE rate_limit_hits.hits + 1 END,
         reset_at = CASE WHEN rate_limit_hits.reset_at <= NOW()
                         THEN NOW() + ($2::bigint || ' milliseconds')::interval
                         ELSE rate_limit_hits.reset_at END
       RETURNING hits, reset_at`,
      [bucketKey, this.windowMs]
    );
    const row = result.rows[0];
    return { totalHits: Number(row.hits), resetTime: new Date(row.reset_at) };
  }

  async decrement(key: string): Promise<void> {
    await ensureRateLimitSchema();
    await query('UPDATE rate_limit_hits SET hits = GREATEST(hits - 1, 0) WHERE bucket_key = $1', [this.key(key)]);
  }

  async resetKey(key: string): Promise<void> {
    await ensureRateLimitSchema();
    await query('DELETE FROM rate_limit_hits WHERE bucket_key = $1', [this.key(key)]);
  }
}
