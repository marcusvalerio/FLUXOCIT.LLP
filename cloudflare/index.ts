import app from '../worker/src/index'
import { pgDb } from '../worker/src/pg'
import type { Env } from '../worker/src/types'
import { FILES } from './static.gen'

// ARGUS.LLP na Cloudflare: o site (dist/, embutido no Worker) e a API /api/* pelo mesmo app
// Hono, com o banco Postgres da Neon em DATABASE_URL (secret).
interface CfEnv {
  DATABASE_URL: string
  RESEND_API_KEY?: string
  EMAIL_FROM_ADDRESS?: string
  ALLOW_PUBLIC_SIGNUP?: string
}

let env: Env | null = null

function serve(path: string): Response | null {
  const f = FILES[path]
  if (!f) return null
  const cache = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=300'
  return new Response(f[0], { headers: { 'content-type': f[1], 'cache-control': cache } })
}

export default {
  async fetch(req: Request, cf: CfEnv): Promise<Response> {
    const url = new URL(req.url)
    const p = url.pathname
    if (p === '/' || p === '/landing') return Response.redirect(`${url.origin}/landing/`, 302)
    if (p === '/api' || p.startsWith('/api/')) {
      env ??= {
        DB: pgDb(cf.DATABASE_URL),
        FRONTEND_ORIGIN: url.origin,
        EMAIL_FROM_NAME: 'ARGUS.LLP',
        EMAIL_FROM_ADDRESS: cf.EMAIL_FROM_ADDRESS || 'no-reply@argus.example',
        RESEND_API_KEY: cf.RESEND_API_KEY,
        ALLOW_PUBLIC_SIGNUP: cf.ALLOW_PUBLIC_SIGNUP,
      }
      return app.fetch(req, env)
    }
    return (
      serve(p) ??
      serve(p.endsWith('/') ? p + 'index.html' : p + '/index.html') ??
      (/\.[a-z0-9]+$/i.test(p) ? new Response('Não encontrado', { status: 404 }) : serve('/index.html')!)
    )
  },
}
