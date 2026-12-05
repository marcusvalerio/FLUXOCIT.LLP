import { beforeEach, describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { api, signupAndLogin } from './helpers'
import { diffObjects, mergeDiff } from '../src/activity'

const db = () => (env as unknown as { DB: D1Database }).DB
const json = (body: unknown) => ({ body: JSON.stringify(body) })
const obj = (id: string, x = 0) => ({ id, objectType: 'forklift', x, y: 0, rotationDeg: 0, width: 1, length: 2, properties: {} })

beforeEach(async () => {
  for (const t of ['project_messages', 'project_activity', 'invites', 'team_members', 'projects', 'teams', 'password_reset_tokens', 'sessions', 'users'])
    await db().exec(`DELETE FROM ${t}`)
})

describe('histórico', () => {
  it('diff e junção', () => {
    const d = diffObjects([obj('a'), obj('b')], [obj('a', 5), obj('c')])
    expect(Object.keys(d.moved)).toEqual(['a'])
    expect(Object.keys(d.removed)).toEqual(['b'])
    expect(Object.keys(d.added)).toEqual(['c'])
    const m = mergeDiff(d, diffObjects([obj('a', 5), obj('c')], [obj('a', 5)]))
    expect(Object.keys(m.added)).toEqual([]) // colocou e tirou: some
  })

  it('registra quem mexeu, junta edições seguidas e tem chat', async () => {
    const ana = await signupAndLogin('ana@example.com')
    const { project } = await (await api('/api/projects', { method: 'POST', cookie: ana.cookie, ...json({ name: 'P' }) })).json<{ project: { id: string } }>()
    const put = (objects: unknown[]) => api(`/api/projects/${project.id}/layout`, { method: 'PUT', cookie: ana.cookie, ...json({ objects }) })
    await put([obj('a')])
    await put([obj('a'), obj('b')])
    await put([obj('a', 3), obj('b')])
    const r = await (await api(`/api/projects/${project.id}/activity`, { cookie: ana.cookie })).json<{
      activity: { userEmail: string; changes: { added: object; moved: object } }[]
    }>()
    expect(r.activity).toHaveLength(1)
    expect(r.activity[0]!.userEmail).toBe('ana@example.com')
    expect(Object.keys(r.activity[0]!.changes.added).sort()).toEqual(['a', 'b'])

    expect((await api(`/api/projects/${project.id}/messages`, { method: 'POST', cookie: ana.cookie, ...json({ body: 'oi equipe' }) })).status).toBe(201)
    const msgs = await (await api(`/api/projects/${project.id}/messages`, { cookie: ana.cookie })).json<{ messages: { body: string }[] }>()
    expect(msgs.messages.map((m) => m.body)).toEqual(['oi equipe'])

    const caio = await signupAndLogin('caio@example.com')
    expect((await api(`/api/projects/${project.id}/messages`, { cookie: caio.cookie })).status).toBe(404)
  })
})
