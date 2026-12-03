import { describe, expect, it } from 'vitest'
import { originalRequest } from '../../api/index'

describe('entrada da Vercel', () => {
  it('reconstrói o caminho original vindo do rewrite', () => {
    expect(new URL(originalRequest(new Request('https://x.app/api?__path=auth/me')).url).pathname).toBe('/api/auth/me')
    const r = originalRequest(new Request('https://x.app/api?__path=admin/users/1/reset-password&a=1', { method: 'POST' }))
    expect(r.url).toBe('https://x.app/api/admin/users/1/reset-password?a=1')
    expect(r.method).toBe('POST')
    expect(originalRequest(new Request('https://x.app/api/health')).url).toBe('https://x.app/api/health')
  })
})
