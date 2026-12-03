import app from '../worker/src/index'
import { pgDb } from '../worker/src/pg'
import type { Env } from '../worker/src/types'

// API do ARGUS.LLP na Vercel: o mesmo app Hono do worker/, servido em /api/* no mesmo domínio do
// site (cookie de sessão first-party, sem CORS), com o banco Postgres da Neon em DATABASE_URL.
export const config = { runtime: 'edge' }

let env: Env | null = null
function getEnv(req: Request): Env {
  if (env) return env
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL não configurada no projeto da Vercel')
  env = {
    DB: pgDb(url),
    FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || new URL(req.url).origin,
    EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || 'ARGUS.LLP',
    EMAIL_FROM_ADDRESS: process.env.EMAIL_FROM_ADDRESS || 'no-reply@argus.example',
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    ALLOW_PUBLIC_SIGNUP: process.env.ALLOW_PUBLIC_SIGNUP,
  }
  return env
}

export default function handler(req: Request): Promise<Response> | Response {
  return app.fetch(req, getEnv(req))
}
