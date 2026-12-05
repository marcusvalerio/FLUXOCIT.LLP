import { useEffect, useRef, useState, type FormEvent } from 'react'
import { History, MessageSquare, Send, Users, X } from 'lucide-react'
import { apiFetch } from '../../../shared/data/apiClient'
import { IconButton } from '../../../shared/ui/IconButton'
import { OBJECT_CATALOG } from '../objects/catalog'
import { useAuthStore } from '../../auth/state/useAuthStore'

interface ObjRef {
  type: string
  name?: string
}
interface Changes {
  added: Record<string, ObjRef>
  removed: Record<string, ObjRef>
  moved: Record<string, ObjRef>
  edited: Record<string, ObjRef>
  env?: boolean
  flow?: boolean
}
interface Activity {
  id: string
  userId: string
  userEmail: string
  at: string
  changes: Changes
}
interface Message {
  id: string
  userId: string
  userEmail: string
  body: string
  at: string
}

const POLL_MS = 8000
const who = (email: string) => email.split('@')[0]

function label(o: ObjRef): string {
  const def = (OBJECT_CATALOG as Record<string, { label: string } | undefined>)[o.type]
  return o.name || def?.label || o.type
}

/** "3 Empilhadeiras, Porta" — agrupa por rótulo. */
function describe(map: Record<string, ObjRef>): string {
  const count = new Map<string, number>()
  for (const o of Object.values(map)) count.set(label(o), (count.get(label(o)) ?? 0) + 1)
  return [...count].map(([l, n]) => (n > 1 ? `${n}× ${l}` : l)).join(', ')
}

function summarize(c: Changes): string[] {
  const out: string[] = []
  if (Object.keys(c.added).length) out.push(`colocou ${describe(c.added)}`)
  if (Object.keys(c.removed).length) out.push(`removeu ${describe(c.removed)}`)
  if (Object.keys(c.moved).length) out.push(`moveu ${describe(c.moved)}`)
  if (Object.keys(c.edited).length) out.push(`editou ${describe(c.edited)}`)
  if (c.env) out.push('mudou o tamanho do ambiente')
  if (c.flow) out.push('mexeu no fluxo')
  return out
}

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000)
  if (s < 60) return 'agora'
  if (s < 3600) return `há ${Math.floor(s / 60)} min`
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/**
 * Colaboração no editor: histórico (quem mexeu e o quê), chat do projeto e um aviso quando outra
 * pessoa salva o mesmo projeto — para ninguém sobrescrever o trabalho do outro sem perceber.
 */
export function CollabPanel({ projectId }: { projectId: string }) {
  const me = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'chat' | 'history'>('chat')
  const [activity, setActivity] = useState<Activity[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [unread, setUnread] = useState(0)
  const [othersChanged, setOthersChanged] = useState<Activity | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const openedAt = useRef(new Date().toISOString())
  const lastMsgAt = useRef<string | null>(null)
  const openRef = useRef(open)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    async function poll() {
      try {
        const [a, m] = await Promise.all([
          apiFetch<{ activity: Activity[] }>(`/api/projects/${projectId}/activity`),
          apiFetch<{ messages: Message[] }>(
            `/api/projects/${projectId}/messages${lastMsgAt.current ? `?after=${encodeURIComponent(lastMsgAt.current)}` : ''}`,
          ),
        ])
        if (!alive) return
        setActivity(a.activity)
        const fresh = a.activity.find((x) => x.userId !== me?.id && x.at > openedAt.current)
        if (fresh) setOthersChanged(fresh)
        if (m.messages.length) {
          const first = lastMsgAt.current === null
          lastMsgAt.current = m.messages[m.messages.length - 1]!.at
          setMessages((prev) => [...prev, ...m.messages.filter((x) => !prev.some((p) => p.id === x.id))])
          if (!first && !openRef.current) setUnread((n) => n + m.messages.filter((x) => x.userId !== me?.id).length)
        }
      } catch {
        // sem rede: tenta de novo no próximo ciclo
      }
    }
    void poll()
    const t = setInterval(() => document.visibilityState === 'visible' && void poll(), POLL_MS)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [projectId, me?.id])

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    if (open && tab === 'chat') {
      setUnread(0)
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
    }
  }, [open, tab, messages.length])

  async function send(e: FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    try {
      const { message } = await apiFetch<{ message: Message }>(`/api/projects/${projectId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      })
      lastMsgAt.current = message.at
      setMessages((prev) => [...prev, message])
      setText('')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <span className="relative shrink-0">
        <IconButton label="Equipe: chat e histórico" size="sm" tooltip tooltipSide="bottom" active={open} onClick={() => setOpen((v) => !v)}>
          <Users size={18} />
        </IconButton>
        {unread > 0 && (
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-4 text-white">
            {unread}
          </span>
        )}
      </span>

      {othersChanged && (
        <div className="fixed left-1/2 top-14 z-40 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-lg border border-warning/40 bg-surface px-3 py-2 text-sm shadow-lg">
          <span>
            <b>{who(othersChanged.userEmail)}</b> salvou alterações neste projeto ({summarize(othersChanged.changes).join('; ') || 'edição'}).
          </span>
          <button className="font-medium text-primary hover:underline" onClick={() => location.reload()}>
            Recarregar
          </button>
          <button aria-label="Fechar aviso" onClick={() => {
            openedAt.current = othersChanged.at
            setOthersChanged(null)
          }}>
            <X size={14} />
          </button>
        </div>
      )}

      {open && (
        <aside className="fixed bottom-0 right-0 top-12 z-40 flex w-full max-w-sm flex-col border-l border-border bg-surface shadow-xl">
          <div className="flex items-center gap-1 border-b border-border p-2">
            <button
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === 'chat' ? 'bg-primary/10 text-primary' : 'text-text-secondary'}`}
              onClick={() => setTab('chat')}
            >
              <MessageSquare size={16} /> Chat
            </button>
            <button
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === 'history' ? 'bg-primary/10 text-primary' : 'text-text-secondary'}`}
              onClick={() => setTab('history')}
            >
              <History size={16} /> Histórico
            </button>
            <span className="flex-1" />
            <IconButton label="Fechar" size="sm" onClick={() => setOpen(false)}>
              <X size={16} />
            </IconButton>
          </div>

          {tab === 'chat' ? (
            <>
              <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto p-3">
                {messages.length === 0 && (
                  <p className="text-center text-sm text-text-secondary">Ninguém escreveu ainda. Todo mundo com acesso ao projeto vê este chat.</p>
                )}
                {messages.map((m) => {
                  const mine = m.userId === me?.id
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <span className="text-[11px] text-text-secondary">
                        {mine ? 'Você' : who(m.userEmail)} · {ago(m.at)}
                      </span>
                      <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-1.5 text-sm ${mine ? 'bg-primary text-white' : 'bg-surface-alt text-text-primary'}`}>
                        {m.body}
                      </p>
                    </div>
                  )
                })}
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-border p-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={2000}
                  placeholder="Escreva para a equipe…"
                  aria-label="Mensagem"
                  className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <IconButton label="Enviar" type="submit" disabled={sending || !text.trim()}>
                  <Send size={16} />
                </IconButton>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-3">
              {activity.length === 0 && <p className="text-center text-sm text-text-secondary">Nenhuma alteração registrada ainda.</p>}
              <ol className="space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="border-l-2 border-primary/30 pl-3">
                    <p className="text-xs text-text-secondary">
                      <b className="text-text-primary">{a.userId === me?.id ? 'Você' : who(a.userEmail)}</b> · {ago(a.at)}
                    </p>
                    <ul className="text-sm text-text-primary">
                      {summarize(a.changes).map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </aside>
      )}
    </>
  )
}
