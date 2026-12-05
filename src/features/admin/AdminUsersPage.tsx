import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Copy, KeyRound, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { ApiError, apiFetch } from '../../shared/data/apiClient'
import { useAuthStore } from '../auth/state/useAuthStore'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { IconButton } from '../../shared/ui/IconButton'
import { Panel } from '../../shared/ui/Panel'
import { TextField } from '../../shared/ui/TextField'
import { AdminTeamsPanel } from './AdminTeamsPanel'
import { InviteDialog } from '../../shared/ui/InviteDialog'

export interface AdminUser {
  id: string
  email: string
  isAdmin: boolean
  mustChangePassword: boolean
  createdAt: string
}

/** Senha provisória recém-gerada: só existe aqui, uma vez — o servidor guarda apenas o hash. */
interface Issued {
  email: string
  password: string
}

const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : 'Não foi possível falar com o servidor. Tente de novo.'

/**
 * Administração de contas: o admin cria o acesso com uma senha provisória e a repassa à pessoa;
 * no primeiro login ela é obrigada a definir a própria senha (RequireAuth → /change-password).
 * Toda permissão é checada de novo no servidor (worker/src/routes/admin.ts).
 */
export function AdminUsersPage() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [makeAdmin, setMakeAdmin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [issued, setIssued] = useState<Issued | null>(null)
  const [copied, setCopied] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [confirm, setConfirm] = useState<{ kind: 'reset' | 'delete'; user: AdminUser } | null>(null)

  const load = useCallback(async () => {
    try {
      const { users } = await apiFetch<{ users: AdminUser[] }>('/api/admin/users')
      setUsers(users)
    } catch (err) {
      setError(errorText(err))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function create(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const r = await apiFetch<{ user: AdminUser; tempPassword: string }>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), isAdmin: makeAdmin }),
      })
      setIssued({ email: r.user.email, password: r.tempPassword })
      setCopied(false)
      setEmail('')
      setMakeAdmin(false)
      await load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
      await load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const resetPassword = (u: AdminUser) =>
    run(async () => {
      const r = await apiFetch<{ tempPassword: string }>(`/api/admin/users/${u.id}/reset-password`, { method: 'POST' })
      setIssued({ email: u.email, password: r.tempPassword })
      setCopied(false)
    })
  const toggleAdmin = (u: AdminUser) =>
    run(() => apiFetch(`/api/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ isAdmin: !u.isAdmin }) }))
  const remove = (u: AdminUser) => run(() => apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' }))

  async function copyIssued() {
    if (!issued) return
    const text = `Acesso ao ARGUS.LLP\nEndereço: ${location.origin}\nE-mail: ${issued.email}\nSenha provisória: ${issued.password}\nNo primeiro acesso você vai definir sua própria senha.`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <IconButton label="Voltar aos projetos" onClick={() => navigate('/projects')}>
            <ArrowLeft size={18} />
          </IconButton>
          <h1 className="font-heading text-lg font-semibold text-text-primary">Usuários e equipes</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <Panel className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h2 className="font-heading text-base font-semibold text-text-primary">Código de convite</h2>
            <p className="text-sm text-text-secondary">
              A pessoa se cadastra sozinha em /signup com e-mail, senha e o código. Sem código, ninguém entra.
            </p>
          </div>
          <Button variant="primary" onClick={() => setInviting(true)}>
            <UserPlus size={18} />
            Gerar convite
          </Button>
        </Panel>
        <Panel className="p-4">
          <h2 className="font-heading text-base font-semibold text-text-primary mb-1">Dar acesso a uma pessoa</h2>
          <p className="text-sm text-text-secondary mb-3">
            Geramos uma senha provisória. Passe para a pessoa: no primeiro acesso ela define a própria senha.
          </p>
          <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <TextField label="E-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm text-text-secondary min-h-11">
              <input type="checkbox" checked={makeAdmin} onChange={(e) => setMakeAdmin(e.target.checked)} />
              Administrador
            </label>
            <Button type="submit" variant="primary" disabled={busy}>
              <UserPlus size={18} />
              {busy ? 'Criando…' : 'Criar acesso'}
            </Button>
          </form>
        </Panel>

        {issued && (
          <Panel className="p-4 border-primary/50" role="status">
            <p className="text-sm text-text-secondary">
              Senha provisória de <b className="text-text-primary">{issued.email}</b>. Ela aparece só agora: copie e envie à pessoa.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded-md bg-surface-alt px-3 py-2 font-mono text-base text-text-primary select-all">{issued.password}</code>
              <Button onClick={copyIssued}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copiado' : 'Copiar mensagem de acesso'}
              </Button>
              <Button variant="ghost" onClick={() => setIssued(null)}>
                Fechar
              </Button>
            </div>
          </Panel>
        )}

        {error && (
          <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        <Panel className="divide-y divide-border">
          {users === null && !error && <p className="p-4 text-sm text-text-secondary">Carregando…</p>}
          {users?.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text-primary">
                  {u.email} {u.id === me?.id && <span className="text-text-secondary">(você)</span>}
                </p>
                <p className="text-xs text-text-secondary">
                  {u.isAdmin ? 'Administrador' : 'Usuário'} ·{' '}
                  {u.mustChangePassword ? 'aguardando primeiro acesso' : 'senha definida'}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setConfirm({ kind: 'reset', user: u })}>
                <KeyRound size={16} />
                Nova senha provisória
              </Button>
              {u.id !== me?.id && (
                <>
                  <Button size="sm" variant={u.isAdmin ? 'primary' : 'secondary'} onClick={() => toggleAdmin(u)} aria-pressed={u.isAdmin}>
                    <ShieldCheck size={16} />
                    Admin
                  </Button>
                  <IconButton label={`Excluir ${u.email}`} onClick={() => setConfirm({ kind: 'delete', user: u })}>
                    <Trash2 size={18} />
                  </IconButton>
                </>
              )}
            </div>
          ))}
        </Panel>
        {users && <AdminTeamsPanel users={users} />}
      </main>

      {inviting && (
        <InviteDialog
          title="Convite de cadastro"
          onClose={() => {
            setInviting(false)
            void load()
          }}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === 'delete' ? 'Excluir usuário' : 'Gerar nova senha provisória'}
          message={
            confirm.kind === 'delete'
              ? `${confirm.user.email} perde o acesso e os projetos dele são apagados. Não dá para desfazer.`
              : `A senha atual de ${confirm.user.email} deixa de funcionar e ele sai de todos os aparelhos.`
          }
          confirmLabel={confirm.kind === 'delete' ? 'Excluir' : 'Gerar senha'}
          danger={confirm.kind === 'delete'}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const c = confirm
            setConfirm(null)
            void (c.kind === 'delete' ? remove(c.user) : resetPassword(c.user))
          }}
        />
      )}
    </div>
  )
}
