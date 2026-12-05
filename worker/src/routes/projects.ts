import { Hono } from 'hono'
import { diffObjects, emptyDiff, listActivity, listMessages, postMessage, recordActivity } from '../activity'
import {
  createProject,
  deleteProject,
  duplicateProject,
  findProjectForUser,
  isTeamMember,
  listProjectsForUser,
  setProjectTeam,
  renameProject,
  saveProjectFlow,
  saveProjectLayout,
} from '../db'
import { isArrayBody, readJsonBody, readNumber, readString } from '../http'
import { requireAuth } from '../middleware'
import type { Env, ProjectRow, SessionUser } from '../types'

export const projectRoutes = new Hono<{ Bindings: Env; Variables: { user: SessionUser } }>()

projectRoutes.use('*', requireAuth)

function toSummary(row: ProjectRow, userId: string) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    teamId: row.team_id ?? null,
    teamName: row.team_name ?? null,
    ownerEmail: row.owner_email ?? null,
    isOwner: row.user_id === userId,
  }
}

function toFull(row: ProjectRow, userId: string) {
  return {
    ...toSummary(row, userId),
    scalePxPerMeter: row.scale_px_per_meter,
    gridStepM: row.grid_step_m,
    widthM: row.width_m ?? undefined,
    heightM: row.height_m ?? undefined,
    objects: JSON.parse(row.layout_objects),
    flowNodes: JSON.parse(row.flow_nodes),
    flowConnections: JSON.parse(row.flow_connections),
    version: row.version,
  }
}

projectRoutes.get('/', async (c) => {
  const rows = await listProjectsForUser(c.env, c.get('user').id)
  const userId = c.get('user').id
  return c.json({ projects: rows.map((r) => toSummary(r, userId)) })
})

projectRoutes.post('/', async (c) => {
  // O corpo é JSON arbitrário: cada campo é lido pelo tipo esperado. Nome ausente ou vazio cai
  // no padrão de propósito (criar projeto não deve exigir batismo); tipo errado não derruba nada.
  const body = await readJsonBody<Record<string, unknown>>(c)
  const userId = c.get('user').id
  const teamId = readString(body.teamId) ?? null
  if (teamId && !(await isTeamMember(c.env, teamId, userId))) {
    return c.json({ error: 'Você não faz parte dessa equipe.' }, 403)
  }
  const created = await createProject(c.env, userId, {
    name: readString(body.name) ?? 'Novo projeto',
    description: readString(body.description),
    widthM: readNumber(body.widthM),
    heightM: readNumber(body.heightM),
    teamId,
  })
  const row = (await findProjectForUser(c.env, created.id, userId)) ?? created
  return c.json({ project: toFull(row, userId) }, 201)
})

projectRoutes.get('/:id', async (c) => {
  const row = await findProjectForUser(c.env, c.req.param('id'), c.get('user').id)
  if (!row) return c.json({ error: 'Projeto não encontrado.' }, 404)
  return c.json({ project: toFull(row, c.get('user').id) })
})

projectRoutes.patch('/:id', async (c) => {
  const userId = c.get('user').id
  const id = c.req.param('id')
  const body = await readJsonBody<Record<string, unknown>>(c)

  // Equipe: string = mover para a equipe; null = voltar a ser pessoal. Só o dono decide.
  if ('teamId' in body) {
    const teamId = body.teamId === null ? null : readString(body.teamId)
    if (teamId === undefined) return c.json({ error: 'teamId inválido.' }, 400)
    if (teamId && !(await isTeamMember(c.env, teamId, userId))) {
      return c.json({ error: 'Você não faz parte dessa equipe.' }, 403)
    }
    if (!(await setProjectTeam(c.env, id, userId, teamId))) {
      return c.json({ error: 'Só quem criou o projeto pode mudar a equipe dele.' }, 403)
    }
    if (!('name' in body)) return c.body(null, 204)
  }

  const name = readString(body.name)
  if (!name) return c.json({ error: 'Nome não pode ser vazio.' }, 400)

  const ok = await renameProject(c.env, id, userId, name)
  if (!ok) return c.json({ error: 'Projeto não encontrado.' }, 404)
  return c.body(null, 204)
})

projectRoutes.delete('/:id', async (c) => {
  const ok = await deleteProject(c.env, c.req.param('id'), c.get('user').id)
  if (!ok) return c.json({ error: 'Projeto não encontrado.' }, 404)
  return c.body(null, 204)
})

projectRoutes.post('/:id/duplicate', async (c) => {
  const userId = c.get('user').id
  const source = await findProjectForUser(c.env, c.req.param('id'), userId)
  if (!source) return c.json({ error: 'Projeto não encontrado.' }, 404)
  // A cópia é de quem duplicou (e continua na mesma equipe, se houver).
  const copy = await duplicateProject(c.env, { ...source, user_id: userId }, `${source.name} (cópia)`)
  return c.json({ project: toFull({ ...copy, owner_email: c.get('user').email }, userId) }, 201)
})

projectRoutes.put('/:id/layout', async (c) => {
  const userId = c.get('user').id
  const id = c.req.param('id')
  const body = await readJsonBody<Record<string, unknown>>(c)
  if (!isArrayBody(body.objects)) {
    return c.json({ error: 'Corpo inválido: objects deve ser uma lista.' }, 400)
  }
  const before = await findProjectForUser(c.env, id, userId)
  if (!before) return c.json({ error: 'Projeto não encontrado.' }, 404)
  const widthM = readNumber(body.widthM)
  const heightM = readNumber(body.heightM)
  const ok = await saveProjectLayout(c.env, id, userId, {
    objects: body.objects,
    widthM: readNumber(body.widthM),
    heightM: readNumber(body.heightM),
    scalePxPerMeter: readNumber(body.scalePxPerMeter),
    gridStepM: readNumber(body.gridStepM),
  })
  if (!ok) return c.json({ error: 'Projeto não encontrado.' }, 404)
  const diff = diffObjects(safeParse(before.layout_objects), body.objects)
  if ((widthM !== undefined && widthM !== before.width_m) || (heightM !== undefined && heightM !== before.height_m)) diff.env = true
  await recordActivity(c.env, id, userId, diff).catch(() => {}) // histórico nunca derruba o salvamento
  return c.body(null, 204)
})

projectRoutes.put('/:id/flow', async (c) => {
  const userId = c.get('user').id
  const id = c.req.param('id')
  const body = await readJsonBody<Record<string, unknown>>(c)
  if (!isArrayBody(body.flowNodes) || !isArrayBody(body.flowConnections)) {
    return c.json({ error: 'Corpo inválido: flowNodes/flowConnections devem ser listas.' }, 400)
  }
  const before = await findProjectForUser(c.env, id, userId)
  const ok = await saveProjectFlow(c.env, id, userId, body.flowNodes, body.flowConnections)
  if (!ok) return c.json({ error: 'Projeto não encontrado.' }, 404)
  const changed =
    !before ||
    before.flow_nodes !== JSON.stringify(body.flowNodes) ||
    before.flow_connections !== JSON.stringify(body.flowConnections)
  if (changed) await recordActivity(c.env, id, userId, { ...emptyDiff(), flow: true }).catch(() => {})
  return c.body(null, 204)
})

function safeParse(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  try {
    const v = JSON.parse(String(raw ?? '[]'))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

// --- histórico e chat (quem acessa o projeto vê e participa) ---

projectRoutes.get('/:id/activity', async (c) => {
  const userId = c.get('user').id
  const project = await findProjectForUser(c.env, c.req.param('id'), userId)
  if (!project) return c.json({ error: 'Projeto não encontrado.' }, 404)
  return c.json({
    version: project.version,
    updatedAt: project.updated_at,
    activity: await listActivity(c.env, project.id),
  })
})

projectRoutes.get('/:id/messages', async (c) => {
  const userId = c.get('user').id
  const project = await findProjectForUser(c.env, c.req.param('id'), userId)
  if (!project) return c.json({ error: 'Projeto não encontrado.' }, 404)
  return c.json({ messages: await listMessages(c.env, project.id, c.req.query('after') ?? null) })
})

projectRoutes.post('/:id/messages', async (c) => {
  const user = c.get('user')
  const project = await findProjectForUser(c.env, c.req.param('id'), user.id)
  if (!project) return c.json({ error: 'Projeto não encontrado.' }, 404)
  const text = (await readJsonBody<{ body?: string }>(c)).body?.trim() ?? ''
  if (!text) return c.json({ error: 'Mensagem vazia.' }, 400)
  if (text.length > 2000) return c.json({ error: 'Mensagem muito longa (máx. 2000 caracteres).' }, 400)
  const row = await postMessage(c.env, project.id, user.id, text)
  return c.json({ message: { id: row.id, userId: user.id, userEmail: user.email, body: text, at: row.at } }, 201)
})
