/** O subconjunto do D1 que `db.ts` usa — atendido pelo D1 (Cloudflare) e por `pgDb` (Postgres/Vercel). */
export interface DbStatement {
  bind(...args: unknown[]): DbStatement
  first<T = Record<string, unknown>>(): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<{ meta: { changes?: number } }>
}
export interface Db {
  prepare(sql: string): DbStatement
}

export interface Env {
  DB: Db
  FRONTEND_ORIGIN: string
  EMAIL_FROM_NAME: string
  EMAIL_FROM_ADDRESS: string
  /** Optional — when unset, email sending falls back to logging (see email.ts). */
  RESEND_API_KEY?: string
  /** 'true' libera o cadastro aberto (/api/auth/signup). Desligado, só um admin cria contas. */
  ALLOW_PUBLIC_SIGNUP?: string
}

export interface UserRow {
  id: string
  email: string
  password_hash: string
  must_change_password: number
  is_admin?: number
  created_at: string
  updated_at: string
}

export interface ProjectRow {
  id: string
  user_id: string
  name: string
  description: string | null
  status: string
  scale_px_per_meter: number
  grid_step_m: number
  width_m: number | null
  height_m: number | null
  layout_objects: string
  flow_nodes: string
  flow_connections: string
  version: number
  created_at: string
  updated_at: string
  team_id?: string | null
  /** Só nas leituras com JOIN (lista/abrir). */
  team_name?: string | null
  owner_email?: string
}

export interface SessionUser {
  id: string
  email: string
  mustChangePassword: boolean
  isAdmin: boolean
}
