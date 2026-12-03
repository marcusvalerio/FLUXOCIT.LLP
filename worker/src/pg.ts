import { neon } from '@neondatabase/serverless'
import type { Db, DbStatement } from './types'

/**
 * Adaptador Postgres (Neon) com a mesma interface mínima do D1 que `db.ts` usa — prepare/bind/
 * first/all/run e `meta.changes`. Assim as rotas rodam iguais no Cloudflare (D1) e na Vercel
 * (Postgres): as consultas só trocam `?N` por `$N` e perdem o `COLLATE NOCASE` (no Postgres o
 * e-mail é `citext`, que já compara sem diferenciar maiúsculas).
 */
export function toPostgres(sql: string): string {
  return sql.replace(/\s+COLLATE\s+NOCASE/gi, '').replace(/\?(\d+)/g, '$$$1')
}

export function pgDb(url: string): Db {
  const query = neon(url, { fullResults: true })
  const statement = (sql: string, params: unknown[]): DbStatement => ({
    bind: (...args: unknown[]) => statement(sql, args),
    async first<T>() {
      const r = await query.query(toPostgres(sql), params)
      return (r.rows[0] as T | undefined) ?? null
    },
    async all<T>() {
      const r = await query.query(toPostgres(sql), params)
      return { results: r.rows as T[] }
    },
    async run() {
      const r = await query.query(toPostgres(sql), params)
      return { meta: { changes: r.rowCount ?? 0 } }
    },
  })
  return { prepare: (sql: string) => statement(sql, []) }
}
