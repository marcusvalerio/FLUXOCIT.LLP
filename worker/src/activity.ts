import { newId, nowIso } from './db'
import type { Env } from './types'

/** Rótulo curto de um objeto do layout, para o histórico (o front traduz o tipo pelo catálogo). */
export interface ObjRef {
  type: string
  name?: string
}

/** Mapas id → objeto, para que edições seguidas da mesma pessoa se juntem sem contar em dobro. */
export interface LayoutDiff {
  added: Record<string, ObjRef>
  removed: Record<string, ObjRef>
  moved: Record<string, ObjRef>
  edited: Record<string, ObjRef>
  env?: boolean
  flow?: boolean
}

type Obj = {
  id?: unknown
  objectType?: unknown
  name?: unknown
  x?: unknown
  y?: unknown
  rotationDeg?: unknown
  width?: unknown
  length?: unknown
  properties?: unknown
}

const ref = (o: Obj): ObjRef => ({ type: String(o.objectType ?? 'objeto'), ...(typeof o.name === 'string' && o.name ? { name: o.name } : {}) })

export function emptyDiff(): LayoutDiff {
  return { added: {}, removed: {}, moved: {}, edited: {} }
}

export function diffObjects(before: unknown[], after: unknown[]): LayoutDiff {
  const d = emptyDiff()
  const prev = new Map<string, Obj>()
  for (const o of before as Obj[]) if (o && typeof o.id === 'string') prev.set(o.id, o)
  for (const o of after as Obj[]) {
    if (!o || typeof o.id !== 'string') continue
    const p = prev.get(o.id)
    prev.delete(o.id)
    if (!p) d.added[o.id] = ref(o)
    else if (p.x !== o.x || p.y !== o.y || p.rotationDeg !== o.rotationDeg) d.moved[o.id] = ref(o)
    else if (
      p.width !== o.width ||
      p.length !== o.length ||
      p.name !== o.name ||
      JSON.stringify(p.properties ?? {}) !== JSON.stringify(o.properties ?? {})
    )
      d.edited[o.id] = ref(o)
  }
  for (const [id, o] of prev) d.removed[id] = ref(o)
  return d
}

export function isEmpty(d: LayoutDiff): boolean {
  return !d.env && !d.flow && [d.added, d.removed, d.moved, d.edited].every((m) => Object.keys(m).length === 0)
}

/** Junta duas rodadas: colocar e depois tirar o mesmo objeto se anula. */
export function mergeDiff(a: LayoutDiff, b: LayoutDiff): LayoutDiff {
  const out: LayoutDiff = {
    added: { ...a.added },
    removed: { ...a.removed },
    moved: { ...a.moved },
    edited: { ...a.edited },
    env: a.env || b.env,
    flow: a.flow || b.flow,
  }
  for (const [id, o] of Object.entries(b.added)) out.added[id] = o
  for (const [id, o] of Object.entries(b.removed)) {
    if (out.added[id]) delete out.added[id]
    else out.removed[id] = o
    delete out.moved[id]
    delete out.edited[id]
  }
  for (const [id, o] of Object.entries(b.moved)) if (!out.added[id]) out.moved[id] = o
  for (const [id, o] of Object.entries(b.edited)) if (!out.added[id]) out.edited[id] = o
  return out
}

/** Edições da mesma pessoa a menos de 10 min uma da outra viram uma entrada só. */
const MERGE_WINDOW_MS = 10 * 60 * 1000

export async function recordActivity(env: Env, projectId: string, userId: string, diff: LayoutDiff): Promise<void> {
  if (isEmpty(diff)) return
  const now = nowIso()
  const last = await env.DB.prepare(
    'SELECT id, user_id, details, updated_at FROM project_activity WHERE project_id = ?1 ORDER BY updated_at DESC LIMIT 1',
  )
    .bind(projectId)
    .first<{ id: string; user_id: string; details: string; updated_at: string }>()
  if (last && last.user_id === userId && Date.now() - Date.parse(last.updated_at) < MERGE_WINDOW_MS) {
    const merged = mergeDiff(JSON.parse(last.details) as LayoutDiff, diff)
    await env.DB.prepare('UPDATE project_activity SET details = ?1, updated_at = ?2 WHERE id = ?3')
      .bind(JSON.stringify(merged), now, last.id)
      .run()
    return
  }
  await env.DB.prepare(
    'INSERT INTO project_activity (id, project_id, user_id, kind, details, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)',
  )
    .bind(newId(), projectId, userId, 'edit', JSON.stringify(diff), now)
    .run()
}

export async function listActivity(env: Env, projectId: string, limit = 50) {
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.user_id, a.details, a.created_at, a.updated_at, u.email FROM project_activity a
     JOIN users u ON u.id = a.user_id WHERE a.project_id = ?1 ORDER BY a.updated_at DESC LIMIT ?2`,
  )
    .bind(projectId, limit)
    .all<{ id: string; user_id: string; details: string; created_at: string; updated_at: string; email: string }>()
  return (results ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    userEmail: r.email,
    startedAt: r.created_at,
    at: r.updated_at,
    changes: JSON.parse(r.details) as LayoutDiff,
  }))
}

export async function listMessages(env: Env, projectId: string, after: string | null) {
  const sql = `SELECT m.id, m.user_id, m.body, m.created_at, u.email FROM project_messages m JOIN users u ON u.id = m.user_id
     WHERE m.project_id = ?1 ${after ? 'AND m.created_at > ?2' : ''} ORDER BY m.created_at DESC LIMIT 100`
  const stmt = env.DB.prepare(sql)
  const { results } = await (after ? stmt.bind(projectId, after) : stmt.bind(projectId)).all<{
    id: string
    user_id: string
    body: string
    created_at: string
    email: string
  }>()
  return (results ?? []).reverse().map((m) => ({ id: m.id, userId: m.user_id, userEmail: m.email, body: m.body, at: m.created_at }))
}

export async function postMessage(env: Env, projectId: string, userId: string, body: string) {
  const row = { id: newId(), at: nowIso() }
  await env.DB.prepare('INSERT INTO project_messages (id, project_id, user_id, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(row.id, projectId, userId, body, row.at)
    .run()
  return row
}
