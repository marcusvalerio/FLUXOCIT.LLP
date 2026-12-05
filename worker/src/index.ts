import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { authRoutes } from './routes/auth'
import { projectRoutes } from './routes/projects'
import { adminRoutes } from './routes/admin'
import { teamRoutes } from './routes/teams'
import { inviteRoutes } from './routes/invites'
import type { Env } from './types'

const app = new Hono<{ Bindings: Env }>()

app.use(
  '*',
  cors({
    origin: (origin, c) => (origin === c.env.FRONTEND_ORIGIN ? origin : undefined),
    credentials: true,
    allowHeaders: ['Content-Type'],
  }),
)

// Saúde da API e do banco: `db` diz se uma consulta trivial respondeu (sem expor detalhes do erro).
app.get('/api/health', async (c) => {
  let db = false
  try {
    db = (await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>())?.ok == 1
  } catch (err) {
    console.error('health: banco indisponível', err)
  }
  return c.json({ ok: true, db }, db ? 200 : 503)
})
app.route('/api/auth', authRoutes)
app.route('/api/projects', projectRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/teams', teamRoutes)
app.route('/api/invites', inviteRoutes)

app.notFound((c) => c.json({ error: 'Não encontrado.' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Erro interno do servidor.' }, 500)
})

export default app
