import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { requireAuth } from '../middleware'
import { generateTempPassword, hashPassword } from '../crypto'
import {
  countAdmins,
  createUser,
  deleteAllSessionsForUser,
  deleteUser,
  findUserByEmail,
  findUserById,
  listUsers,
  setTemporaryPassword,
  setUserAdmin,
  type AdminUserRow,
  addTeamMember,
  createTeam,
  deleteTeam,
  listTeamsWithMembers,
  removeTeamMember,
  renameTeam,
  teamExists,
} from '../db'
import { readJsonBody } from '../http'
import type { Env, SessionUser } from '../types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type AdminEnv = { Bindings: Env; Variables: { user: SessionUser } }

/** Só administradores passam; a checagem é sempre no servidor (o botão no site é só atalho). */
const requireAdmin = createMiddleware<AdminEnv>(async (c, next) => {
  if (!c.get('user').isAdmin) return c.json({ error: 'Acesso restrito a administradores.' }, 403)
  await next()
})

function toAdminUser(u: AdminUserRow) {
  return {
    id: u.id,
    email: u.email,
    isAdmin: u.is_admin === 1,
    mustChangePassword: u.must_change_password === 1,
    createdAt: u.created_at,
  }
}

export const adminRoutes = new Hono<AdminEnv>()
adminRoutes.use('*', requireAuth, requireAdmin)

adminRoutes.get('/users', async (c) => {
  const users = await listUsers(c.env)
  return c.json({ users: users.map(toAdminUser) })
})

/** Cria a conta com uma senha provisória, devolvida UMA vez ao admin (não fica guardada em claro). */
adminRoutes.post('/users', async (c) => {
  const body = await readJsonBody<{ email?: string; isAdmin?: boolean }>(c)
  const email = body.email?.trim().toLowerCase() ?? ''
  if (!EMAIL_RE.test(email)) return c.json({ error: 'E-mail inválido.' }, 400)
  if (await findUserByEmail(c.env, email)) return c.json({ error: 'Este e-mail já possui uma conta.' }, 409)
  const tempPassword = generateTempPassword()
  const created = await createUser(c.env, email, await hashPassword(tempPassword))
  if (body.isAdmin) await setUserAdmin(c.env, created.id, true)
  return c.json({ user: { id: created.id, email, isAdmin: !!body.isAdmin, mustChangePassword: true, createdAt: created.created_at }, tempPassword }, 201)
})

/** Nova senha provisória (ex.: a pessoa esqueceu): derruba as sessões abertas dela. */
adminRoutes.post('/users/:id/reset-password', async (c) => {
  const id = c.req.param('id')
  const tempPassword = generateTempPassword()
  if (!(await setTemporaryPassword(c.env, id, await hashPassword(tempPassword)))) {
    return c.json({ error: 'Usuário não encontrado.' }, 404)
  }
  await deleteAllSessionsForUser(c.env, id)
  return c.json({ tempPassword })
})

adminRoutes.patch('/users/:id', async (c) => {
  const id = c.req.param('id')
  const body = await readJsonBody<{ isAdmin?: boolean }>(c)
  if (typeof body.isAdmin !== 'boolean') return c.json({ error: 'Informe isAdmin.' }, 400)
  const target = await findUserById(c.env, id)
  if (!target) return c.json({ error: 'Usuário não encontrado.' }, 404)
  if (!body.isAdmin && target.is_admin === 1 && (await countAdmins(c.env)) <= 1) {
    return c.json({ error: 'É preciso manter pelo menos um administrador.' }, 400)
  }
  await setUserAdmin(c.env, id, body.isAdmin)
  return c.json({ ok: true })
})

adminRoutes.delete('/users/:id', async (c) => {
  const id = c.req.param('id')
  if (id === c.get('user').id) return c.json({ error: 'Você não pode excluir a própria conta.' }, 400)
  if (!(await deleteUser(c.env, id))) return c.json({ error: 'Usuário não encontrado.' }, 404)
  return c.body(null, 204)
})

// --- equipes ---

const toTeam = (t: { id: string; name: string; created_at: string; members?: { id: string; email: string }[] }) => ({
  id: t.id,
  name: t.name,
  createdAt: t.created_at,
  members: t.members ?? [],
})

adminRoutes.get('/teams', async (c) => c.json({ teams: (await listTeamsWithMembers(c.env)).map(toTeam) }))

adminRoutes.post('/teams', async (c) => {
  const name = (await readJsonBody<{ name?: string }>(c)).name?.trim()
  if (!name) return c.json({ error: 'Dê um nome para a equipe.' }, 400)
  return c.json({ team: toTeam(await createTeam(c.env, name)) }, 201)
})

adminRoutes.patch('/teams/:id', async (c) => {
  const name = (await readJsonBody<{ name?: string }>(c)).name?.trim()
  if (!name) return c.json({ error: 'Dê um nome para a equipe.' }, 400)
  if (!(await renameTeam(c.env, c.req.param('id'), name))) return c.json({ error: 'Equipe não encontrada.' }, 404)
  return c.json({ ok: true })
})

adminRoutes.delete('/teams/:id', async (c) => {
  if (!(await deleteTeam(c.env, c.req.param('id')))) return c.json({ error: 'Equipe não encontrada.' }, 404)
  return c.body(null, 204)
})

adminRoutes.post('/teams/:id/members', async (c) => {
  const teamId = c.req.param('id')
  const userId = (await readJsonBody<{ userId?: string }>(c)).userId
  if (!(await teamExists(c.env, teamId))) return c.json({ error: 'Equipe não encontrada.' }, 404)
  if (!userId || !(await findUserById(c.env, userId))) return c.json({ error: 'Usuário não encontrado.' }, 404)
  await addTeamMember(c.env, teamId, userId)
  return c.json({ ok: true }, 201)
})

adminRoutes.delete('/teams/:id/members/:userId', async (c) => {
  if (!(await removeTeamMember(c.env, c.req.param('id'), c.req.param('userId')))) {
    return c.json({ error: 'Essa pessoa não está na equipe.' }, 404)
  }
  return c.body(null, 204)
})
