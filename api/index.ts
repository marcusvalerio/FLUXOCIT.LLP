import app from '../worker/src/index'
import { pgDb } from '../worker/src/pg'
import type { Env } from '../worker/src/types'

// Todas as rotas /api/* chegam aqui pelo rewrite do vercel.json (funções simples da Vercel não
// têm catch-all de vários níveis); o Hono roteia pelo caminho original da requisição.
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

/** Reconstrói /api/<caminho> a partir do `__path` que o rewrite anexa (e tira o parâmetro). */
export function originalRequest(req: Request): Request {
  const url = new URL(req.url)
  const path = url.searchParams.get('__path')
  if (path === null) return req
  url.searchParams.delete('__path')
  url.pathname = `/api/${path.replace(/^\/+/, '')}`
  return new Request(url, req)
}

export default function handler(req: Request): Promise<Response> | Response {
  const r = originalRequest(req)
  return app.fetch(r, getEnv(r))
}
