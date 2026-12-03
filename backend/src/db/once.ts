import {query} from './index';

/**
 * Ejecuta una sentencia DDL la primera vez y la omite después, por proceso.
 *
 * Los `ensure*()` heredados hacían `CREATE TABLE IF NOT EXISTS` en cada
 * petición. El esquema ahora lo poseen las migraciones (`backend/migrations`),
 * así que estas comprobaciones de compatibilidad se ejecutan a lo sumo una vez
 * por proceso y no en cada request.
 */
const onceStatements = new Set<string>();

export async function queryOnce(text: string, params?: any[]) {
  if (onceStatements.has(text)) return { rows: [] as any[] };
  const result = await query(text, params);
  onceStatements.add(text);
  return result;
}

/** Solo para pruebas: permite volver a ejecutar las sentencias. */
export function resetQueryOnceCache() {
  onceStatements.clear();
}
