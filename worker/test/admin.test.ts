import { beforeEach, describe, expect, it } from 'vitest'
import { env } from 'cloudflare:test'
import { api, signupAndLogin } from './helpers'

const db = () => (env as unknown as { DB: D1Database }).DB

beforeEach(async () => {
  for (const t of ['project_messages', 'project_activity', 'invites', 'team_members', 'projects', 'teams', 'password_reset_tokens', 'sessions', 'users']) await db().exec(`DELETE FROM ${t}`)
})

async function adminCookie() {
  const s = await signupAndLogin('admin@example.com')
  await db().prepare('UPDATE users SET is_admin = 1 WHERE id = ?1').bind(s.user.id).run()
  return s
}
const json = (body: unknown) => ({ body: JSON.stringify(body) })

describe('admin', () => {
  it('bloqueia quem não é admin', async () => {
    const { cookie } = await signupAndLogin('comum@example.com')
    expect((await api('/api/admin/users', { cookie })).status).toBe(403)
    expect((await api('/api/admin/users')).status).toBe(401)
  })

  it('/me informa isAdmin', async () => {
    const { cookie } = await adminCookie()
    const me = await (await api('/api/auth/me', { cookie })).json<{ user: { isAdmin: boolean } }>()
    expect(me.user.isAdmin).toBe(true)
  })

  it('cria usuário com senha provisória que exige troca no primeiro acesso', async () => {
    const { cookie } = await adminCookie()
    const res = await api('/api/admin/users', { method: 'POST', cookie, ...json({ email: 'Pessoa@Example.com' }) })
    expect(res.status).toBe(201)
    const { user, tempPassword } = await res.json<{ user: { email: string }; tempPassword: string }>()
    expect(user.email).toBe('pessoa@example.com')
    const login = await api('/api/auth/login', { method: 'POST', ...json({ email: 'pessoa@example.com', password: tempPassword }) })
    expect(login.status).toBe(200)
    expect((await login.json<{ user: { mustChangePassword: boolean } }>()).user.mustChangePassword).toBe(true)
    expect((await api('/api/admin/users', { method: 'POST', cookie, ...json({ email: 'pessoa@example.com' }) })).status).toBe(409)
  })

  it('gera nova senha provisória e derruba as sessões da pessoa', async () => {
    const { cookie } = await adminCookie()
    const other = await signupAndLogin('outra@example.com')
    const res = await api(`/api/admin/users/${other.user.id}/reset-password`, { method: 'POST', cookie })
    const { tempPassword } = await res.json<{ tempPassword: string }>()
    expect((await api('/api/auth/me', { cookie: other.cookie })).status).toBe(401)
    const login = await api('/api/auth/login', { method: 'POST', ...json({ email: 'outra@example.com', password: tempPassword }) })
    expect(login.status).toBe(200)
  })

  it('lista, promove, impede remover o último admin e exclui', async () => {
    const { cookie, user: me } = await adminCookie()
    const other = await signupAndLogin('x@example.com')
    const list = await (await api('/api/admin/users', { cookie })).json<{ users: { email: string }[] }>()
    expect(list.users.map((u) => u.email)).toEqual(['admin@example.com', 'x@example.com'])
    expect((await api(`/api/admin/users/${me.id}`, { method: 'PATCH', cookie, ...json({ isAdmin: false }) })).status).toBe(400)
    expect((await api(`/api/admin/users/${other.user.id}`, { method: 'PATCH', cookie, ...json({ isAdmin: true }) })).status).toBe(200)
    expect((await api(`/api/admin/users/${me.id}`, { method: 'DELETE', cookie })).status).toBe(400)
    expect((await api(`/api/admin/users/${other.user.id}`, { method: 'DELETE', cookie })).status).toBe(204)
  })
})
