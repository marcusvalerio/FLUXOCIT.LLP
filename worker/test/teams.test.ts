import { beforeEach, describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { api, signupAndLogin } from './helpers'

const db = () => (env as unknown as { DB: D1Database }).DB
const json = (body: unknown) => ({ body: JSON.stringify(body) })

beforeEach(async () => {
  for (const t of ['project_messages', 'project_activity', 'invites', 'team_members', 'projects', 'teams', 'password_reset_tokens', 'sessions', 'users'])
    await db().exec(`DELETE FROM ${t}`)
})

describe('equipes', () => {
  it('membros da equipe veem e editam o projeto; quem é de fora não', async () => {
    const admin = await signupAndLogin('admin@example.com')
    await db().prepare('UPDATE users SET is_admin = 1 WHERE id = ?1').bind(admin.user.id).run()
    const ana = await signupAndLogin('ana@example.com')
    const bia = await signupAndLogin('bia@example.com')
    const caio = await signupAndLogin('caio@example.com')

    const team = (await (await api('/api/admin/teams', { method: 'POST', cookie: admin.cookie, ...json({ name: 'Turno A' }) }))
      .json<{ team: { id: string } }>()).team
    for (const u of [ana, bia]) {
      const r = await api(`/api/admin/teams/${team.id}/members`, { method: 'POST', cookie: admin.cookie, ...json({ userId: u.user.id }) })
      expect(r.status).toBe(201)
    }

    const teams = await (await api('/api/teams', { cookie: ana.cookie })).json<{ teams: { name: string }[] }>()
    expect(teams.teams.map((t) => t.name)).toEqual(['Turno A'])

    // caio não está na equipe: não pode criar nela
    expect((await api('/api/projects', { method: 'POST', cookie: caio.cookie, ...json({ name: 'X', teamId: team.id }) })).status).toBe(403)

    const created = await api('/api/projects', { method: 'POST', cookie: ana.cookie, ...json({ name: 'CD', teamId: team.id }) })
    expect(created.status).toBe(201)
    const { project } = await created.json<{ project: { id: string; teamName: string; isOwner: boolean } }>()
    expect(project.teamName).toBe('Turno A')
    expect(project.isOwner).toBe(true)

    const list = await (await api('/api/projects', { cookie: bia.cookie })).json<{ projects: { id: string; isOwner: boolean; ownerEmail: string }[] }>()
    expect(list.projects).toHaveLength(1)
    expect(list.projects[0]).toMatchObject({ id: project.id, isOwner: false, ownerEmail: 'ana@example.com' })

    const save = await api(`/api/projects/${project.id}/layout`, { method: 'PUT', cookie: bia.cookie, ...json({ objects: [] }) })
    expect(save.status).toBeLessThan(300)

    expect((await api(`/api/projects/${project.id}`, { cookie: caio.cookie })).status).toBe(404)
    // só a dona exclui ou muda a equipe
    expect((await api(`/api/projects/${project.id}`, { method: 'DELETE', cookie: bia.cookie })).status).toBe(404)
    expect((await api(`/api/projects/${project.id}`, { method: 'PATCH', cookie: bia.cookie, ...json({ teamId: null }) })).status).toBe(403)

    // tirar bia da equipe corta o acesso
    await api(`/api/admin/teams/${team.id}/members/${bia.user.id}`, { method: 'DELETE', cookie: admin.cookie })
    expect((await api(`/api/projects/${project.id}`, { cookie: bia.cookie })).status).toBe(404)

    // excluir a equipe devolve o projeto à dona como pessoal
    expect((await api(`/api/admin/teams/${team.id}`, { method: 'DELETE', cookie: admin.cookie })).status).toBe(204)
    const mine = await (await api(`/api/projects/${project.id}`, { cookie: ana.cookie })).json<{ project: { teamId: string | null } }>()
    expect(mine.project.teamId).toBeNull()
  })

  it('só admin gerencia equipes', async () => {
    const u = await signupAndLogin('u@example.com')
    expect((await api('/api/admin/teams', { cookie: u.cookie })).status).toBe(403)
  })
})
