import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AuthLayout, ErrorBanner } from '../AuthLayout'
import { useAuthStore } from '../state/useAuthStore'
import { ApiError, apiFetch } from '../../../shared/data/apiClient'

/**
 * Link de convite (/convite/CODIGO). Sem conta → vai para o cadastro com o código preenchido.
 * Já logado → aceita o convite e abre o projeto.
 */
export function InvitePage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const status = useAuthStore((s) => s.status)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status !== 'authenticated') return
    apiFetch<{ projectId: string }>(`/api/invites/${encodeURIComponent(code)}/accept`, { method: 'POST' })
      .then(({ projectId }) => navigate(`/editor/${projectId}`, { replace: true }))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Não foi possível aceitar o convite.'))
  }, [status, code, navigate])

  if (status === 'unauthenticated') return <Navigate to={`/signup?convite=${encodeURIComponent(code)}`} replace />

  return (
    <AuthLayout title="Convite" subtitle={error ? undefined : 'Abrindo o projeto…'}>
      {error && (
        <>
          <ErrorBanner message={error} />
          <Link to="/projects" className="text-sm text-primary hover:underline">
            Ir para meus projetos
          </Link>
        </>
      )}
    </AuthLayout>
  )
}
