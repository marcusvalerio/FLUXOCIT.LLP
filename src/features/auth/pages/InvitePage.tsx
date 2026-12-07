import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AuthLayout, ErrorBanner } from '../AuthLayout'
import { useAuthStore } from '../state/useAuthStore'
import { ApiError, apiFetch } from '../../../shared/data/apiClient'

/**
 * Link de convite (/convite/CODIGO).
 * Já logado: aceita o convite e abre o projeto.
 * Sem sessão: mostra quem convidou e deixa escolher entre entrar com a conta que já tem
 * ou criar uma conta nova; nos dois caminhos o código segue junto e o acesso ao projeto é liberado.
 */
export function InvitePage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const status = useAuthStore((s) => s.status)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<{ projectName: string | null; createdBy: string | null } | null>(null)
  const q = encodeURIComponent(code)

  useEffect(() => {
    if (status !== 'authenticated') return
    apiFetch<{ projectId: string }>(`/api/invites/${q}/accept`, { method: 'POST' })
      .then(({ projectId }) => navigate(`/editor/${projectId}`, { replace: true }))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Sem conexão com o servidor. Confira a internet e tente de novo.'))
  }, [status, q, navigate])

  useEffect(() => {
    if (status !== 'unauthenticated') return
    apiFetch<{ invite: { projectName: string | null; createdBy: string | null } }>(`/api/invites/${q}`)
      .then(({ invite }) => setInfo(invite))
      .catch((err) =>
        setError(
          err instanceof ApiError && (err.status === 404 || err.status === 410)
            ? 'Esse convite não vale mais. Peça um novo a quem convidou você.'
            : 'Sem conexão com o servidor. Confira a internet e tente de novo.',
        ),
      )
  }, [status, q])

  if (status === 'unauthenticated') {
    const who = info?.createdBy ?? 'Alguém'
    return (
      <AuthLayout
        title="Você foi convidado"
        subtitle={info?.projectName ? `${who} chamou você para o projeto “${info.projectName}”.` : `${who} chamou você para a equipe.`}
      >
        {error && <ErrorBanner message={error} />}
        {!error && (
          <div className="space-y-3">
            <Link
              to={`/login?convite=${q}`}
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-action px-4 text-sm font-semibold text-white hover:opacity-90"
            >
              Já tenho conta, entrar
            </Link>
            <Link
              to={`/signup?convite=${q}`}
              className="flex min-h-11 w-full items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-text-primary hover:bg-surface-alt"
            >
              Criar minha conta
            </Link>
            <p className="text-center text-xs text-text-secondary">Nos dois casos você entra direto no projeto.</p>
          </div>
        )}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Convite" subtitle={error ? undefined : 'Abrindo o projeto…'}>
      {error && (
        <>
          <ErrorBanner message={error} />
          <Link to="/projects" className="text-sm text-action hover:underline">
            Ir para meus projetos
          </Link>
        </>
      )}
    </AuthLayout>
  )
}
