import type { Env, ProjectRow, UserRow } from './types'

export function nowIso(): string {
  return new Date().toISOString()
}

export function newId(): string {
  return crypto.randomUUID()
}

// --- users ---

export async function findUserByEmail(env: Env, email: string): Promise<UserRow | null> {
  const row = await env.DB.prepare('SELECT * FROM users WHERE email = ?1 COLLATE NOCASE')
    .bind(email)
    .first<UserRow>()
  return row ?? null
}

export async function findUserById(env: Env, id: string): Promise<UserRow | null> {
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?1').bind(id).first<UserRow>()
  return row ?? null
}

export async function createUser(env: Env, email: string, passwordHash: string, mustChangePassword = true): Promise<UserRow> {
  const id = newId()
  const now = nowIso()
  await env.DB.prepare(
    'INSERT INTO users (id, email, password_hash, must_change_password, created_at, updated_at) VALUES (?1, ?2, ?3, ?5, ?4, ?4)',
  )
    .bind(id, email, passwordHash, now, mustChangePassword ? 1 : 0)
    .run()
  return { id, email, password_hash: passwordHash, must_change_password: 1, created_at: now, updated_at: now }
}

export async function updateUserPassword(
  env: Env,
  userId: string,
  passwordHash: string,
  mustChangePassword: boolean,
): Promise<void> {
  await env.DB.prepare(
    'UPDATE users SET password_hash = ?1, must_change_password = ?2, updated_at = ?3 WHERE id = ?4',
  )
    .bind(passwordHash, mustChangePassword ? 1 : 0, nowIso(), userId)
    .run()
}

// --- sessions ---

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export async function createSession(env: Env, userId: string, tokenHash: string): Promise<string> {
  const id = tokenHash
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS)
  await env.DB.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(id, userId, now.toISOString(), expiresAt.toISOString())
    .run()
  return expiresAt.toISOString()
}

export async function findValidSession(env: Env, tokenHash: string): Promise<{ userId: string } | null> {
  const row = await env.DB.prepare('SELECT user_id, expires_at FROM sessions WHERE id = ?1')
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string }>()
  if (!row) return null
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE id = ?1').bind(tokenHash).run()
    return null
  }
  return { userId: row.user_id }
}

export async function deleteSession(env: Env, tokenHash: string): Promise<void> {
  await env.DB.prepare('DELETE FROM sessions WHERE id = ?1').bind(tokenHash).run()
}

export async function deleteAllSessionsForUser(env: Env, userId: string): Promise<void> {
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(userId).run()
}

// --- password reset tokens ---

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000

export async function createPasswordResetToken(env: Env, userId: string, tokenHash: string): Promise<void> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS)
  await env.DB.prepare(
    'INSERT INTO password_reset_tokens (id, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)',
  )
    .bind(tokenHash, userId, now.toISOString(), expiresAt.toISOString())
    .run()
}

export async function consumePasswordResetToken(env: Env, tokenHash: string): Promise<{ userId: string } | null> {
  const row = await env.DB.prepare(
    'SELECT user_id, expires_at, used_at FROM password_reset_tokens WHERE id = ?1',
  )
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string; used_at: string | null }>()
  if (!row || row.used_at) return null
  if (new Date(row.expires_at).getTime() <= Date.now()) return null
  await env.DB.prepare('UPDATE password_reset_tokens SET used_at = ?1 WHERE id = ?2')
    .bind(nowIso(), tokenHash)
    .run()
  return { userId: row.user_id }
}

// --- projects ---

/** Quem pode abrir/editar um projeto: o dono, ou qualquer membro da equipe do projeto. */
const canAccess = (n: number) =>
  `(projects.user_id = ?${n} OR projects.team_id IN (SELECT team_id FROM team_members WHERE user_id = ?${n}))`

const PROJECT_SELECT = `SELECT projects.*, teams.name AS team_name, users.email AS owner_email
  FROM projects LEFT JOIN teams ON teams.id = projects.team_id JOIN users ON users.id = projects.user_id`

export async function listProjectsForUser(env: Env, userId: string): Promise<ProjectRow[]> {
  const { results } = await env.DB.prepare(
    `${PROJECT_SELECT} WHERE ${canAccess(1)} ORDER BY projects.updated_at DESC`,
  )
    .bind(userId)
    .all<ProjectRow>()
  return results
}

export async function findProjectForUser(env: Env, id: string, userId: string): Promise<ProjectRow | null> {
  const row = await env.DB.prepare(`${PROJECT_SELECT} WHERE projects.id = ?1 AND ${canAccess(2)}`)
    .bind(id, userId)
    .first<ProjectRow>()
  return row ?? null
}

export interface NewProjectInput {
  name: string
  description?: string
  widthM?: number
  heightM?: number
  teamId?: string | null
}

export async function createProject(env: Env, userId: string, input: NewProjectInput): Promise<ProjectRow> {
  const id = newId()
  const now = nowIso()
  const row: ProjectRow = {
    id,
    user_id: userId,
    name: input.name,
    description: input.description ?? null,
    status: 'active',
    scale_px_per_meter: 50,
    grid_step_m: 0.1,
    width_m: input.widthM ?? null,
    height_m: input.heightM ?? null,
    layout_objects: '[]',
    flow_nodes: '[]',
    flow_connections: '[]',
    version: 1,
    created_at: now,
    updated_at: now,
    team_id: input.teamId ?? null,
  }
  await env.DB.prepare(
    `INSERT INTO projects
      (id, user_id, name, description, status, scale_px_per_meter, grid_step_m, width_m, height_m,
       layout_objects, flow_nodes, flow_connections, version, created_at, updated_at, team_id)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`,
  )
    .bind(
      row.id,
      row.user_id,
      row.name,
      row.description,
      row.status,
      row.scale_px_per_meter,
      row.grid_step_m,
      row.width_m,
      row.height_m,
      row.layout_objects,
      row.flow_nodes,
      row.flow_connections,
      row.version,
      row.created_at,
      row.updated_at,
      row.team_id ?? null,
    )
    .run()
  return row
}

export async function renameProject(env: Env, id: string, userId: string, name: string): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE projects SET name = ?1, updated_at = ?2 WHERE id = ?3 AND ${canAccess(4)}`,
  )
    .bind(name, nowIso(), id, userId)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export async function deleteProject(env: Env, id: string, userId: string): Promise<boolean> {
  const result = await env.DB.prepare('DELETE FROM projects WHERE id = ?1 AND user_id = ?2')
    .bind(id, userId)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export interface LayoutSaveInput {
  objects: unknown[]
  widthM?: number
  heightM?: number
  scalePxPerMeter?: number
  gridStepM?: number
}

export async function saveProjectLayout(
  env: Env,
  id: string,
  userId: string,
  input: LayoutSaveInput,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE projects SET
       layout_objects = ?1,
       width_m = COALESCE(?2, width_m),
       height_m = COALESCE(?3, height_m),
       scale_px_per_meter = COALESCE(?4, scale_px_per_meter),
       grid_step_m = COALESCE(?5, grid_step_m),
       version = version + 1,
       updated_at = ?6
     WHERE id = ?7 AND ${canAccess(8)}`,
  )
    .bind(
      JSON.stringify(input.objects),
      input.widthM ?? null,
      input.heightM ?? null,
      input.scalePxPerMeter ?? null,
      input.gridStepM ?? null,
      nowIso(),
      id,
      userId,
    )
    .run()
  return (result.meta.changes ?? 0) > 0
}

export async function saveProjectFlow(
  env: Env,
  id: string,
  userId: string,
  flowNodes: unknown[],
  flowConnections: unknown[],
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE projects SET flow_nodes = ?1, flow_connections = ?2, version = version + 1, updated_at = ?3 WHERE id = ?4 AND ${canAccess(5)}`,
  )
    .bind(JSON.stringify(flowNodes), JSON.stringify(flowConnections), nowIso(), id, userId)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export async function duplicateProject(env: Env, source: ProjectRow, newName: string): Promise<ProjectRow> {
  const id = newId()
  const now = nowIso()
  const row: ProjectRow = {
    ...source,
    id,
    name: newName,
    version: 1,
    created_at: now,
    updated_at: now,
  }
  await env.DB.prepare(
    `INSERT INTO projects
      (id, user_id, name, description, status, scale_px_per_meter, grid_step_m, width_m, height_m,
       layout_objects, flow_nodes, flow_connections, version, created_at, updated_at, team_id)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`,
  )
    .bind(
      row.id,
      row.user_id,
      row.name,
      row.description,
      row.status,
      row.scale_px_per_meter,
      row.grid_step_m,
      row.width_m,
      row.height_m,
      row.layout_objects,
      row.flow_nodes,
      row.flow_connections,
      row.version,
      row.created_at,
      row.updated_at,
      row.team_id ?? null,
    )
    .run()
  return row
}

// --- administração de usuários ---

export interface AdminUserRow {
  id: string
  email: string
  must_change_password: number
  is_admin: number
  created_at: string
}

export async function listUsers(env: Env): Promise<AdminUserRow[]> {
  const { results } = await env.DB.prepare(
    'SELECT id, email, must_change_password, is_admin, created_at FROM users ORDER BY created_at ASC',
  ).all<AdminUserRow>()
  return results
}

/** Troca a senha por uma provisória: o usuário é obrigado a definir outra no próximo acesso. */
export async function setTemporaryPassword(env: Env, userId: string, passwordHash: string): Promise<boolean> {
  const r = await env.DB.prepare(
    'UPDATE users SET password_hash = ?1, must_change_password = 1, updated_at = ?2 WHERE id = ?3',
  )
    .bind(passwordHash, nowIso(), userId)
    .run()
  return (r.meta.changes ?? 0) > 0
}

export async function setUserAdmin(env: Env, userId: string, isAdmin: boolean): Promise<boolean> {
  const r = await env.DB.prepare('UPDATE users SET is_admin = ?1, updated_at = ?2 WHERE id = ?3')
    .bind(isAdmin ? 1 : 0, nowIso(), userId)
    .run()
  return (r.meta.changes ?? 0) > 0
}

export async function countAdmins(env: Env): Promise<number> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE is_admin = 1').first<{ n: number | string }>()
  return Number(row?.n ?? 0)
}

export async function deleteUser(env: Env, userId: string): Promise<boolean> {
  // projetos, sessões e tokens saem junto (ON DELETE CASCADE)
  const r = await env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(userId).run()
  return (r.meta.changes ?? 0) > 0
}

// --- equipes ---

export interface TeamRow {
  id: string
  name: string
  created_at: string
}

export async function isTeamMember(env: Env, teamId: string, userId: string): Promise<boolean> {
  const row = await env.DB.prepare('SELECT 1 AS ok FROM team_members WHERE team_id = ?1 AND user_id = ?2')
    .bind(teamId, userId)
    .first<{ ok: number }>()
  return !!row
}

export async function listTeamsForUser(env: Env, userId: string): Promise<TeamRow[]> {
  const { results } = await env.DB.prepare(
    'SELECT teams.* FROM teams JOIN team_members m ON m.team_id = teams.id WHERE m.user_id = ?1 ORDER BY teams.name',
  )
    .bind(userId)
    .all<TeamRow>()
  return results
}

export async function listTeamsWithMembers(env: Env): Promise<(TeamRow & { members: { id: string; email: string }[] })[]> {
  const { results: teams } = await env.DB.prepare('SELECT * FROM teams ORDER BY name').all<TeamRow>()
  const { results: members } = await env.DB.prepare(
    'SELECT m.team_id, users.id, users.email FROM team_members m JOIN users ON users.id = m.user_id ORDER BY users.email',
  ).all<{ team_id: string; id: string; email: string }>()
  return teams.map((t) => ({ ...t, members: members.filter((m) => m.team_id === t.id).map(({ id, email }) => ({ id, email })) }))
}

export async function createTeam(env: Env, name: string): Promise<TeamRow> {
  const row = { id: newId(), name, created_at: nowIso() }
  await env.DB.prepare('INSERT INTO teams (id, name, created_at) VALUES (?1, ?2, ?3)').bind(row.id, row.name, row.created_at).run()
  return row
}

export async function renameTeam(env: Env, id: string, name: string): Promise<boolean> {
  const r = await env.DB.prepare('UPDATE teams SET name = ?1 WHERE id = ?2').bind(name, id).run()
  return (r.meta.changes ?? 0) > 0
}

/** Os projetos da equipe voltam a ser só do dono (team_id = NULL); nunca são apagados. */
export async function deleteTeam(env: Env, id: string): Promise<boolean> {
  await env.DB.prepare('UPDATE projects SET team_id = NULL WHERE team_id = ?1').bind(id).run()
  await env.DB.prepare('DELETE FROM team_members WHERE team_id = ?1').bind(id).run()
  const r = await env.DB.prepare('DELETE FROM teams WHERE id = ?1').bind(id).run()
  return (r.meta.changes ?? 0) > 0
}

export async function addTeamMember(env: Env, teamId: string, userId: string): Promise<void> {
  if (await isTeamMember(env, teamId, userId)) return
  await env.DB.prepare('INSERT INTO team_members (team_id, user_id, created_at) VALUES (?1, ?2, ?3)')
    .bind(teamId, userId, nowIso())
    .run()
}

export async function removeTeamMember(env: Env, teamId: string, userId: string): Promise<boolean> {
  const r = await env.DB.prepare('DELETE FROM team_members WHERE team_id = ?1 AND user_id = ?2').bind(teamId, userId).run()
  return (r.meta.changes ?? 0) > 0
}

export async function teamExists(env: Env, id: string): Promise<boolean> {
  return !!(await env.DB.prepare('SELECT 1 AS ok FROM teams WHERE id = ?1').bind(id).first<{ ok: number }>())
}

/** Move um projeto para uma equipe (ou de volta para pessoal com null). Só o dono pode. */
export async function setProjectTeam(env: Env, id: string, userId: string, teamId: string | null): Promise<boolean> {
  const r = await env.DB.prepare('UPDATE projects SET team_id = ?1, updated_at = ?2 WHERE id = ?3 AND user_id = ?4')
    .bind(teamId, nowIso(), id, userId)
    .run()
  return (r.meta.changes ?? 0) > 0
}

// --- convites ---

export interface InviteRow {
  code: string
  created_by: string
  project_id: string | null
  max_uses: number
  uses: number
  created_at: string
  project_name?: string | null
  creator_email?: string | null
}

/** Código curto e fácil de digitar (sem 0/O/1/I). */
function newInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  let out = ''
  for (const b of bytes) out += alphabet[b % alphabet.length]
  return `${out.slice(0, 4)}-${out.slice(4)}`
}

export function normalizeInviteCode(code: string): string {
  const raw = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  return raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : code.trim().toUpperCase()
}

export async function createInvite(
  env: Env,
  createdBy: string,
  projectId: string | null,
  maxUses: number,
): Promise<InviteRow> {
  const row: InviteRow = { code: newInviteCode(), created_by: createdBy, project_id: projectId, max_uses: maxUses, uses: 0, created_at: nowIso() }
  await env.DB.prepare('INSERT INTO invites (code, created_by, project_id, max_uses, uses, created_at) VALUES (?1, ?2, ?3, ?4, 0, ?5)')
    .bind(row.code, row.created_by, row.project_id, row.max_uses, row.created_at)
    .run()
  return row
}

export async function findInvite(env: Env, code: string): Promise<InviteRow | null> {
  const row = await env.DB.prepare(
    `SELECT invites.*, projects.name AS project_name, users.email AS creator_email FROM invites
     LEFT JOIN projects ON projects.id = invites.project_id
     LEFT JOIN users ON users.id = invites.created_by
     WHERE invites.code = ?1`,
  )
    .bind(normalizeInviteCode(code))
    .first<InviteRow>()
  return row ?? null
}

/** Gasta um uso do convite; false se já esgotou (checagem atômica). */
export async function consumeInvite(env: Env, code: string): Promise<boolean> {
  const res = await env.DB.prepare('UPDATE invites SET uses = uses + 1 WHERE code = ?1 AND uses < max_uses')
    .bind(normalizeInviteCode(code))
    .run()
  return (res.meta?.changes ?? 0) > 0
}

export async function listInvitesBy(env: Env, userId: string | null): Promise<InviteRow[]> {
  const sql = `SELECT invites.*, projects.name AS project_name, users.email AS creator_email FROM invites
     LEFT JOIN projects ON projects.id = invites.project_id
     LEFT JOIN users ON users.id = invites.created_by
     ${userId ? 'WHERE invites.created_by = ?1' : ''} ORDER BY invites.created_at DESC LIMIT 100`
  const stmt = env.DB.prepare(sql)
  const { results } = await (userId ? stmt.bind(userId) : stmt).all<InviteRow>()
  return results ?? []
}

export async function deleteInvite(env: Env, code: string, userId: string | null): Promise<boolean> {
  const res = userId
    ? await env.DB.prepare('DELETE FROM invites WHERE code = ?1 AND created_by = ?2').bind(normalizeInviteCode(code), userId).run()
    : await env.DB.prepare('DELETE FROM invites WHERE code = ?1').bind(normalizeInviteCode(code)).run()
  return (res.meta?.changes ?? 0) > 0
}

/**
 * Dá a um usuário acesso a um projeto. O acesso compartilhado é sempre via equipe: se o projeto
 * ainda é pessoal, cria uma equipe com o nome dele (com o dono dentro) e passa o projeto para ela.
 */
export async function grantProjectAccess(env: Env, projectId: string, userId: string): Promise<void> {
  const project = await env.DB.prepare('SELECT id, name, user_id, team_id FROM projects WHERE id = ?1')
    .bind(projectId)
    .first<{ id: string; name: string; user_id: string; team_id: string | null }>()
  if (!project) return
  let teamId = project.team_id
  if (!teamId) {
    teamId = (await createTeam(env, project.name)).id
    await addTeamMember(env, teamId, project.user_id)
    await env.DB.prepare('UPDATE projects SET team_id = ?1 WHERE id = ?2').bind(teamId, projectId).run()
  }
  await addTeamMember(env, teamId, userId)
}
