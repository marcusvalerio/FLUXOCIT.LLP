import { Hono } from 'hono'
import { listTeamsForUser } from '../db'
import { requireAuth } from '../middleware'
import type { Env, SessionUser } from '../types'

/** As equipes de quem está logado — para escolher onde criar/mover um projeto. */
export const teamRoutes = new Hono<{ Bindings: Env; Variables: { user: SessionUser } }>()
teamRoutes.use('*', requireAuth)
teamRoutes.get('/', async (c) => {
  const teams = await listTeamsForUser(c.env, c.get('user').id)
  return c.json({ teams: teams.map((t) => ({ id: t.id, name: t.name })) })
})
