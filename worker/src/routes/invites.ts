import { Hono } from 'hono'
import {
  consumeInvite,
  createInvite,
  deleteInvite,
  findInvite,
  findProjectForUser,
  grantProjectAccess,
  listInvitesBy,
  type InviteRow,
} from '../db'
import { readJsonBody } from '../http'
import { requireAuth } from '../middleware'
import type { Env, SessionUser } from '../types'

const toInvite = (i: InviteRow) => ({
  code: i.code,
  projectId: i.project_id,
  projectName: i.project_name ?? null,
  createdBy: i.creator_email ?? null,
  maxUses: i.max_uses,
  uses: i.uses,
  createdAt: i.created_at,
})

/**
 * Convites. Qualquer pessoa logada convida para um projeto que ela acessa; convite geral (sem
 * projeto) só o admin gera — é o que impede qualquer um de se cadastrar.
 */
export const inviteRoutes = new Hono<{ Bindings: Env; Variables: { user: SessionUser } }>()

/** Público: confere um código antes do cadastro (mostra para qual projeto é). */
inviteRoutes.get('/:code', async (c) => {
  const invite = await findInvite(c.env, c.req.param('code'))
  if (!invite || invite.uses >= invite.max_uses) return c.json({ error: 'Convite inválido ou já usado.' }, 404)
  return c.json({ invite: { projectName: invite.project_name ?? null, createdBy: invite.creator_email ?? null } })
})

inviteRoutes.use('*', requireAuth)

inviteRoutes.get('/', async (c) => {
  const user = c.get('user')
  return c.json({ invites: (await listInvitesBy(c.env, user.isAdmin ? null : user.id)).map(toInvite) })
})

inviteRoutes.post('/', async (c) => {
  const user = c.get('user')
  const body = await readJsonBody<{ projectId?: string; maxUses?: number }>(c)
  const projectId = typeof body.projectId === 'string' && body.projectId ? body.projectId : null
  if (projectId && !(await findProjectForUser(c.env, projectId, user.id))) {
    return c.json({ error: 'Projeto não encontrado.' }, 404)
  }
  if (!projectId && !user.isAdmin) {
    return c.json({ error: 'Convide a partir de um projeto.' }, 403)
  }
  const maxUses = Math.min(50, Math.max(1, Math.floor(Number(body.maxUses) || 1)))
  const invite = await createInvite(c.env, user.id, projectId, maxUses)
  return c.json({ invite: toInvite({ ...invite, creator_email: user.email }) }, 201)
})

/** Quem já tem conta aceita um convite de projeto. */
inviteRoutes.post('/:code/accept', async (c) => {
  const user = c.get('user')
  const invite = await findInvite(c.env, c.req.param('code'))
  if (!invite || invite.uses >= invite.max_uses) return c.json({ error: 'Convite inválido ou já usado.' }, 404)
  if (!invite.project_id) return c.json({ error: 'Você já tem conta — esse convite é só para cadastro.' }, 400)
  if (!(await findProjectForUser(c.env, invite.project_id, user.id))) {
    if (!(await consumeInvite(c.env, invite.code))) return c.json({ error: 'Convite inválido ou já usado.' }, 404)
    await grantProjectAccess(c.env, invite.project_id, user.id)
  }
  return c.json({ projectId: invite.project_id })
})

inviteRoutes.delete('/:code', async (c) => {
  const user = c.get('user')
  if (!(await deleteInvite(c.env, c.req.param('code'), user.isAdmin ? null : user.id))) {
    return c.json({ error: 'Convite não encontrado.' }, 404)
  }
  return c.body(null, 204)
})
