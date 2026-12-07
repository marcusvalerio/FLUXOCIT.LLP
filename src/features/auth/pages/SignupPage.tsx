import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthLayout, ErrorBanner } from '../AuthLayout'
import { useAuthStore } from '../state/useAuthStore'
import { ApiError, apiFetch } from '../../../shared/data/apiClient'
import { Button } from '../../../shared/ui/Button'
import { TextField } from '../../../shared/ui/TextField'

/** Cadastro fácil: e-mail, senha e o código do convite (sem convite ninguém se cadastra). */
export function SignupPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const register = useAuthStore((s) => s.register)
  const error = useAuthStore((s) => s.error)
  const clearError = useAuthStore((s) => s.clearError)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState(params.get('convite') ?? '')
  const [inviteInfo, setInviteInfo] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const initialCode = params.get('convite')
  useEffect(() => {
    if (!initialCode) return
    apiFetch<{ invite: { projectName: string | null; createdBy: string | null } }>(`/api/invites/${encodeURIComponent(initialCode)}`)
      .then(({ invite }) =>
        setInviteInfo(
          invite.projectName
            ? `${invite.createdBy ?? 'Alguém'} convidou você para o projeto “${invite.projectName}”.`
            : 'Convite válido, é só criar sua conta.',
        ),
      )
      .catch((err) =>
        setLocalError(
          // Só 404/410 significa convite inválido; o resto (sem internet, servidor fora) não é culpa do convite.
          err instanceof ApiError && (err.status === 404 || err.status === 410)
            ? 'Esse convite não vale mais. Peça um novo a quem convidou você.'
            : 'Não deu para conferir o convite agora (sem conexão com o servidor). Você ainda pode se cadastrar com o código.',
        ),
      )
  }, [initialCode])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submitting) return
    if (password.length < 8) {
      setLocalError('A senha precisa ter pelo menos 8 caracteres.')
      return
    }
    setSubmitting(true)
    try {
      const projectId = await register(email.trim(), password, code.trim())
      navigate(projectId ? `/editor/${projectId}` : '/projects', { replace: true })
    } catch {
      // erro já exibido pelo store
    } finally {
      setSubmitting(false)
    }
  }

  const clear = () => {
    if (error) clearError()
    if (localError) setLocalError(null)
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Use o código do convite que você recebeu">
      {inviteInfo && <p className="mb-3 rounded-md bg-primary/10 p-3 text-sm text-action">{inviteInfo}</p>}
      {(localError || error) && <ErrorBanner message={localError ?? error ?? ''} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            clear()
          }}
        />
        <TextField
          label="Senha (mínimo 8 caracteres)"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clear()
          }}
        />
        <TextField
          label="Código do convite"
          required
          placeholder="ABCD-1234"
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            clear()
          }}
        />
        <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
          {submitting ? 'Criando conta…' : 'Criar conta e entrar'}
        </Button>
      </form>
      <div className="text-center mt-4 text-sm">
        <Link to={code.trim() ? `/login?convite=${encodeURIComponent(code.trim())}` : '/login'} className="text-action hover:underline">
          Já tenho conta, entrar
        </Link>
      </div>
    </AuthLayout>
  )
}
