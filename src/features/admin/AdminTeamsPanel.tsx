import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2, UsersRound, X } from 'lucide-react'
import { ApiError, apiFetch } from '../../shared/data/apiClient'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { IconButton } from '../../shared/ui/IconButton'
import { Panel } from '../../shared/ui/Panel'
import { TextField } from '../../shared/ui/TextField'
import type { AdminUser } from './AdminUsersPage'

interface Team {
  id: string
  name: string
  members: { id: string; email: string }[]
}

const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : 'Não foi possível falar com o servidor. Tente de novo.'

/** Equipes: quem está na mesma equipe vê e edita os projetos compartilhados com ela. */
export function AdminTeamsPanel({ users }: { users: AdminUser[] }) {
  const [teams, setTeams] = useState<Team[] | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Team | null>(null)

  const load = useCallback(async () => {
    try {
      setTeams((await apiFetch<{ teams: Team[] }>('/api/admin/teams')).teams)
    } catch (err) {
      setError(errorText(err))
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function create(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    void run(async () => {
      await apiFetch('/api/admin/teams', { method: 'POST', body: JSON.stringify({ name: name.trim() }) })
      setName('')
    })
  }

  return (
    <Panel className="p-4">
      <h2 className="font-heading text-base font-semibold text-text-primary mb-1">Equipes</h2>
      <p className="text-sm text-text-secondary mb-3">
        Quem está na mesma equipe vê e edita os projetos compartilhados com ela.
      </p>
      <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end mb-4">
        <div className="flex-1">
          <TextField label="Nome da equipe" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
          <Plus size={18} />
          Criar equipe
        </Button>
      </form>
      {error && <p className="text-sm text-danger mb-3">{error}</p>}
      {teams === null && <p className="text-sm text-text-secondary">Carregando…</p>}
      {teams?.length === 0 && <p className="text-sm text-text-secondary">Nenhuma equipe ainda.</p>}
      <div className="space-y-3">
        {teams?.map((t) => {
          const outside = users.filter((u) => !t.members.some((m) => m.id === u.id))
          return (
            <div key={t.id} className="rounded-md border border-border p-3">
              <div className="flex items-center gap-2 mb-2">
                <UsersRound size={18} className="text-primary" />
                <p className="flex-1 font-medium text-text-primary">{t.name}</p>
                <IconButton label={`Excluir equipe ${t.name}`} onClick={() => setPendingDelete(t)} disabled={busy}>
                  <Trash2 size={16} />
                </IconButton>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {t.members.length === 0 && <span className="text-xs text-text-secondary">Sem membros.</span>}
                {t.members.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2 py-1 text-xs">
                    {m.email}
                    <button
                      aria-label={`Tirar ${m.email} da equipe`}
                      disabled={busy}
                      onClick={() => run(() => apiFetch(`/api/admin/teams/${t.id}/members/${m.id}`, { method: 'DELETE' }))}
                      className="text-text-secondary hover:text-danger"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              {outside.length > 0 && (
                <select
                  aria-label={`Adicionar pessoa à equipe ${t.name}`}
                  value=""
                  disabled={busy}
                  onChange={(e) =>
                    e.target.value &&
                    run(() =>
                      apiFetch(`/api/admin/teams/${t.id}/members`, {
                        method: 'POST',
                        body: JSON.stringify({ userId: e.target.value }),
                      }),
                    )
                  }
                  className="rounded-md border border-border bg-surface px-2 py-1 text-sm"
                >
                  <option value="">+ Adicionar pessoa…</option>
                  {outside.map((u) => (
                    <option key={u.id} value={u.id}>{u.email}</option>
                  ))}
                </select>
              )}
            </div>
          )
        })}
      </div>
      {pendingDelete && (
        <ConfirmDialog
          title="Excluir equipe"
          message={`A equipe ${pendingDelete.name} deixa de existir. Os projetos dela continuam com quem criou, como pessoais.`}
          confirmLabel="Excluir"
          danger
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const t = pendingDelete
            setPendingDelete(null)
            void run(() => apiFetch(`/api/admin/teams/${t.id}`, { method: 'DELETE' }))
          }}
        />
      )}
    </Panel>
  )
}
