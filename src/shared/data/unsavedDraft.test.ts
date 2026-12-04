import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearDraft, draftIsNewer, readDraft, sendOnExit, writeDraft } from './unsavedDraft'

const data = { objects: [], flowNodes: [], flowConnections: [] }

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('rascunho de segurança', () => {
  it('grava, lê e apaga por projeto', () => {
    writeDraft('p1', data)
    expect(readDraft('p1')?.objects).toEqual([])
    expect(readDraft('p2')).toBeNull()
    clearDraft('p1')
    expect(readDraft('p1')).toBeNull()
  })

  it('ignora conteúdo corrompido', () => {
    localStorage.setItem('argus:unsaved:p1', '{nada')
    expect(readDraft('p1')).toBeNull()
    localStorage.setItem('argus:unsaved:p1', JSON.stringify({ objects: 'x' }))
    expect(readDraft('p1')).toBeNull()
  })

  it('só vale quando é mais novo que a versão do servidor', () => {
    const draft = { ...data, savedAt: '2026-12-04T10:00:00.000Z' }
    expect(draftIsNewer(draft, '2026-12-04T09:59:00.000Z')).toBe(true)
    expect(draftIsNewer(draft, '2026-12-04T10:01:00.000Z')).toBe(false)
    expect(draftIsNewer(draft, undefined)).toBe(true)
  })

  it('envia layout e fluxo com keepalive ao fechar, e recusa o que passa do limite', () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })))
    vi.stubGlobal('fetch', fetchMock)
    expect(sendOnExit('p1', data)).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/api\/projects\/p1\/layout$/)
    expect(init.keepalive).toBe(true)
    const big = { ...data, objects: [{ note: 'x'.repeat(70 * 1024) }] as never[] }
    expect(sendOnExit('p1', big)).toBe(false)
    vi.unstubAllGlobals()
  })
})
