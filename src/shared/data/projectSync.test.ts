import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyOps, readOps } from '../lib/listOps'

// Servidor de mentira com a mesma regra do worker: aplica as alterações sobre a versão atual.
const server = { version: 1, objects: [] as { id: string; v: number }[], flowNodes: [] as unknown[], flowConnections: [] as unknown[] }
vi.mock('./apiClient', () => ({
  API_BASE_URL: '',
  apiFetch: async (path: string, init?: RequestInit) => {
    if (path.includes('/changes')) {
      const b = JSON.parse(String(init?.body))
      server.objects = applyOps(server.objects, readOps(b.objects)) as typeof server.objects
      server.version++
      return JSON.parse(JSON.stringify(server))
    }
    const since = Number(path.split('since=')[1])
    return since === server.version ? undefined : JSON.parse(JSON.stringify(server))
  },
}))

describe('projectSync: duas pessoas no mesmo projeto', () => {
  beforeEach(() => {
    server.version = 1
    server.objects = [{ id: 'a', v: 1 }]
  })
  it('uma não apaga o que a outra colocou', async () => {
    const sync = await import('./projectSync')
    // Ana
    sync.startSync('p', JSON.parse(JSON.stringify(server)))
    let ana = { objects: [{ id: 'a', v: 1 }, { id: 'x', v: 1 }], flowNodes: [], flowConnections: [] } as never as import('./projectSync').ProjectData
    await sync.pushChanges('p', () => ana, (d) => (ana = d))
    expect(server.objects.map((o) => o.id)).toEqual(['a', 'x'])
    // Rafa abriu antes da Ana salvar (base sem x) e edita a
    sync.startSync('p', { version: 1, objects: [{ id: 'a', v: 1 }], flowNodes: [], flowConnections: [] } as never)
    let rafa = { objects: [{ id: 'a', v: 2 }], flowNodes: [], flowConnections: [] } as never as import('./projectSync').ProjectData
    await sync.pushChanges('p', () => rafa, (d) => (rafa = d))
    expect(server.objects).toEqual([{ id: 'a', v: 2 }, { id: 'x', v: 1 }])
    // e a tela do Rafa passa a mostrar o x da Ana
    expect((rafa.objects as unknown as { id: string }[]).map((o) => o.id)).toEqual(['a', 'x'])
  })
})
