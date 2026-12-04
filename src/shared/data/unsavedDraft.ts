import { API_BASE_URL } from './apiClient'
import type { FlowConnection, FlowNode } from '../../types/flow'
import type { LayoutObject } from '../../types/layout'

/**
 * Rascunho de segurança do modo conta. O autosave manda cada alteração ao servidor ~0,6 s
 * depois; este módulo cobre o que pode se perder nesse intervalo ou sem internet:
 *
 * - toda alteração ainda não confirmada pelo servidor fica copiada no localStorage do aparelho
 *   e é apagada assim que o servidor confirma;
 * - ao reabrir o projeto, um rascunho mais novo que a versão do servidor é recuperado (e o
 *   autosave o envia);
 * - ao fechar/ocultar a aba com algo pendente, o estado atual é enviado com `keepalive`, que o
 *   navegador completa mesmo depois de a página sumir.
 */
export interface UnsavedDraft {
  savedAt: string
  objects: LayoutObject[]
  flowNodes: FlowNode[]
  flowConnections: FlowConnection[]
}

const key = (id: string) => `argus:unsaved:${id}`

export function writeDraft(id: string, data: Omit<UnsavedDraft, 'savedAt'>): void {
  try {
    localStorage.setItem(key(id), JSON.stringify({ ...data, savedAt: new Date().toISOString() }))
  } catch {
    // cota cheia / modo privado: o autosave remoto continua funcionando
  }
}

export function readDraft(id: string): UnsavedDraft | null {
  try {
    const raw = localStorage.getItem(key(id))
    if (!raw) return null
    const d = JSON.parse(raw) as UnsavedDraft
    return Array.isArray(d.objects) && Array.isArray(d.flowNodes) && Array.isArray(d.flowConnections) ? d : null
  } catch {
    return null
  }
}

export function clearDraft(id: string): void {
  try {
    localStorage.removeItem(key(id))
  } catch {
    // nada a fazer
  }
}

/** O rascunho só vale se for mais novo que a última gravação do servidor. */
export function draftIsNewer(draft: UnsavedDraft, serverUpdatedAt: string | undefined): boolean {
  if (!serverUpdatedAt) return true
  return Date.parse(draft.savedAt) > Date.parse(serverUpdatedAt)
}

/** Limite do navegador para corpos `keepalive` (64 KiB somando as requisições em voo). */
const KEEPALIVE_LIMIT = 60 * 1024

/** Envia o estado ao servidor durante o fechamento da página. Devolve false se não coube no
 * limite do keepalive — nesse caso o rascunho local garante a recuperação na próxima abertura. */
export function sendOnExit(id: string, data: Omit<UnsavedDraft, 'savedAt'>): boolean {
  const layout = JSON.stringify({ objects: data.objects })
  const flow = JSON.stringify({ flowNodes: data.flowNodes, flowConnections: data.flowConnections })
  if (layout.length + flow.length > KEEPALIVE_LIMIT) return false
  const init = (body: string): RequestInit => ({
    method: 'PUT',
    body,
    keepalive: true,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
  try {
    void fetch(`${API_BASE_URL}/api/projects/${id}/layout`, init(layout)).catch(() => {})
    void fetch(`${API_BASE_URL}/api/projects/${id}/flow`, init(flow)).catch(() => {})
    return true
  } catch {
    return false
  }
}
