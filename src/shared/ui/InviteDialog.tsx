import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { ApiError, apiFetch } from '../data/apiClient'
import { Button } from './Button'
import { Panel } from './Panel'

interface Invite {
  code: string
}

/**
 * Gera um convite e mostra link + código para mandar. Com projectId, quem entrar pelo convite
 * ganha acesso ao projeto; sem projectId (só admin) é um convite de cadastro geral.
 */
export function InviteDialog({ projectId, title, onClose }: { projectId?: string; title: string; onClose: () => void }) {
  const [maxUses, setMaxUses] = useState(projectId ? 5 : 1)
  const [invite, setInvite] = useState<Invite | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const link = invite ? `${location.origin}/convite/${invite.code}` : ''

  async function generate() {
    setBusy(true)
    setError(null)
    try {
      const r = await apiFetch<{ invite: Invite }>('/api/invites', {
        method: 'POST',
        body: JSON.stringify({ projectId, maxUses }),
      })
      setInvite(r.invite)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível gerar o convite.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    const text = `Você foi convidado para um projeto no ARGUS.LLP.\nAbra este link: ${link}\nSe já tem conta, é só entrar. Se não tem, crie a sua com o código ${invite?.code}`
    await navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <Panel className="w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-heading text-base font-semibold text-text-primary mb-2">{title}</h2>
        {!invite ? (
          <>
            <p className="text-sm text-text-secondary mb-4">
              {projectId
                ? 'Quem já tem conta entra e o projeto aparece na lista dela. Quem não tem cria a conta pelo próprio convite. Nos dois casos a pessoa cai direto neste projeto e edita junto.'
                : 'Libera o cadastro de novas pessoas, sem projeto. Cada uso é uma conta.'}
            </p>
            <label className="flex items-center gap-2 text-sm text-text-secondary mb-4">
              Quantas pessoas podem usar
              <input
                type="number"
                min={1}
                max={50}
                value={maxUses}
                onChange={(e) => setMaxUses(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
                className="w-20 rounded-md border border-border bg-surface px-2 py-1"
              />
            </label>
            {error && <p className="text-sm text-danger mb-3">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>Cancelar</Button>
              <Button variant="primary" onClick={generate} disabled={busy}>
                {busy ? 'Gerando…' : 'Gerar convite'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-text-secondary mb-2">Mande o link (ou o código) para a pessoa:</p>
            <p className="font-mono text-2xl tracking-widest text-text-primary text-center my-3">{invite.code}</p>
            <p className="break-all rounded-md bg-surface-alt p-2 text-xs text-text-secondary mb-4">{link}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>Fechar</Button>
              <Button variant="primary" onClick={copy}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copiado' : 'Copiar convite'}
              </Button>
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}
