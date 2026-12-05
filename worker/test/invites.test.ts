import { beforeEach, describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { api, signupAndLogin } from './helpers'

const db = () => (env as unknown as { DB: D1Database }).DB
const json = (body: unknown) => ({ body: JSON.stringify(body) })
const cookieOf = (r: Response) => (r.headers.get('set-cookie') ?? '').split(';')[0]

beforeEach(async () => {
  for (const t of ['project_messages', 'project_activity', 'invites', 'team_members', 'projects', 'teams', 'password_reset_tokens', 'sessions', 'users'])
    await db().exec(`DELETE FROM ${t}`)
})

describe('convites', () => {
  it('cadastro exige código válido; convite de projeto dá acesso ao projeto', async () => {
    const admin = await signupAndLogin('admin@example.com')
    await db().prepare('UPDATE users SET is_admin = 1 WHERE id = ?1').bind(admin.user.id).run()

    const reg = (email: string, inviteCode: string) =>
      api('/api/auth/register', { method: 'POST', ...json({ email, password: 'senha-forte-1', inviteCode }) })

    expect((await reg('x@example.com', 'AAAA-BBBB')).status).toBe(400)

    const general = (await (await api('/api/invites', { method: 'POST', cookie: admin.cookie, ...json({}) })).json<{ invite: { code: string } }>()).invite
    const r1 = await reg('ana@example.com', general.code.toLowerCase().replace('-', ''))
    expect(r1.status).toBe(201)
    expect((await r1.json<{ user: { mustChangePassword: boolean } }>()).user.mustChangePassword).toBe(false)
    expect((await reg('outro@example.com', general.code)).status).toBe(400) // já usado
    const ana = cookieOf(r1)

    // quem não é admin não gera convite geral
    expect((await api('/api/invites', { method: 'POST', cookie: ana, ...json({}) })).status).toBe(403)

    const project = (await (await api('/api/projects', { method: 'POST', cookie: ana, ...json({ name: 'CD Sul' }) })).json<{ project: { id: string } }>()).project
    const inv = (await (await api('/api/invites', { method: 'POST', cookie: ana, ...json({ projectId: project.id }) })).json<{ invite: { code: string } }>()).invite

    const info = await (await api(`/api/invites/${inv.code}`)).json<{ invite: { projectName: string } }>()
    expect(info.invite.projectName).toBe('CD Sul')

    const r2 = await reg('bia@example.com', inv.code)
    expect(r2.status).toBe(201)
    expect((await r2.json<{ projectId: string }>()).projectId).toBe(project.id)
    const bia = cookieOf(r2)
    expect((await api(`/api/projects/${project.id}`, { cookie: bia })).status).toBe(200)

    // quem já tem conta aceita convite de projeto
    const caio = await signupAndLogin('caio@example.com')
    const inv2 = (await (await api('/api/invites', { method: 'POST', cookie: bia, ...json({ projectId: project.id }) })).json<{ invite: { code: string } }>()).invite
    expect((await api(`/api/invites/${inv2.code}/accept`, { method: 'POST', cookie: caio.cookie })).status).toBe(200)
    expect((await api(`/api/projects/${project.id}`, { cookie: caio.cookie })).status).toBe(200)
  })
})
