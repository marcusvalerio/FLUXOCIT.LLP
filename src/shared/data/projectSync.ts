import type { FlowConnection, FlowNode } from '../../types/flow'
import type { LayoutObject } from '../../types/layout'
import { applyOps, diffList, isEmptyOps, type ListOps } from '../lib/listOps'
import { API_BASE_URL, apiFetch } from './apiClient'

/**
 * Sincronização do projeto com o servidor no modo conta, pensada para várias pessoas no mesmo
 * projeto:
 * - guarda a "base" (o último estado que o servidor confirmou);
 * - ao salvar, manda só a diferença entre a base e a tela (o que esta pessoa mudou);
 * - a cada poucos segundos busca o que a equipe mudou e reaplica por cima as alterações locais
 *   ainda não enviadas.
 * Nada aqui apaga o trabalho de outra pessoa: um item só some se quem o apagou foi esta tela.
 */
export interface ProjectData {
  objects: LayoutObject[]
  flowNodes: FlowNode[]
  flowConnections: FlowConnection[]
  widthM?: number
  heightM?: number
}
interface ServerState extends ProjectData {
  version: number
}
interface Ops {
  objects: ListOps<LayoutObject>
  flowNodes: ListOps<FlowNode>
  flowConnections: ListOps<FlowConnection>
  widthM?: number
  heightM?: number
}

let projectId: string | null = null
let base: ServerState | null = null
let chain: Promise<unknown> = Promise.resolve()

export function startSync(id: string, server: ServerState): void {
  projectId = id
  base = clone(server)
}
export function stopSync(id: string): void {
  if (projectId === id) {
    projectId = null
    base = null
  }
}
export const syncActive = (id: string): boolean => projectId === id && base !== null

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T
}

function opsFrom(b: ProjectData, local: ProjectData, keepRemovals = true): Ops {
  const objects = diffList(b.objects, local.objects)
  const flowNodes = diffList(b.flowNodes, local.flowNodes)
  const flowConnections = diffList(b.flowConnections, local.flowConnections)
  if (!keepRemovals) objects.remove = flowNodes.remove = flowConnections.remove = []
  return {
    objects,
    flowNodes,
    flowConnections,
    widthM: local.widthM !== undefined && local.widthM !== b.widthM ? local.widthM : undefined,
    heightM: local.heightM !== undefined && local.heightM !== b.heightM ? local.heightM : undefined,
  }
}
const opsEmpty = (o: Ops) =>
  isEmptyOps(o.objects) && isEmptyOps(o.flowNodes) && isEmptyOps(o.flowConnections) && o.widthM === undefined && o.heightM === undefined

function rebase(server: ProjectData, ops: Ops): ProjectData {
  return {
    objects: applyOps(server.objects, ops.objects),
    flowNodes: applyOps(server.flowNodes, ops.flowNodes),
    flowConnections: applyOps(server.flowConnections, ops.flowConnections),
    widthM: ops.widthM ?? server.widthM,
    heightM: ops.heightM ?? server.heightM,
  }
}
const same = (a: ProjectData, b: ProjectData) =>
  JSON.stringify([a.objects, a.flowNodes, a.flowConnections, a.widthM, a.heightM]) ===
  JSON.stringify([b.objects, b.flowNodes, b.flowConnections, b.widthM, b.heightM])

/**
 * Envia o que esta tela mudou. `read` devolve o estado atual da tela; `write` aplica na tela o
 * resultado juntado (mudanças da equipe + as locais). As chamadas ficam em fila.
 */
export function pushChanges(
  id: string,
  read: () => ProjectData,
  write: (d: ProjectData) => void,
  opts: { keepRemovals?: boolean } = {},
): Promise<void> {
  const run = async () => {
    if (!syncActive(id) || !base) return
    const sent = clone(read())
    const ops = opsFrom(base, sent, opts.keepRemovals !== false)
    if (opsEmpty(ops)) return
    const server = await apiFetch<ServerState>(`/api/projects/${id}/changes`, { method: 'POST', body: JSON.stringify(ops) })
    if (!syncActive(id)) return
    base = clone(server)
    // O que a pessoa mudou enquanto a requisição viajava continua por cima.
    const now = read()
    const merged = rebase(server, opsFrom(sent, now))
    if (!same(merged, now)) write(merged)
  }
  const p = chain.then(run, run)
  chain = p.catch(() => {})
  return p
}

/** Busca o que a equipe mudou e junta com o que ainda não foi enviado daqui. */
export function pullChanges(id: string, read: () => ProjectData, write: (d: ProjectData) => void): Promise<boolean> {
  const run = async () => {
    if (!syncActive(id) || !base) return false
    const server = await apiFetch<ServerState | undefined>(`/api/projects/${id}/state?since=${base.version}`)
    if (!server || !syncActive(id) || !base) return false
    const now = read()
    const pending = opsFrom(base, now)
    base = clone(server)
    const merged = rebase(server, pending)
    if (!same(merged, now)) write(merged)
    return true
  }
  const p = chain.then(run, run)
  chain = p.catch(() => {})
  return p
}

/** Fechando a aba: manda o pendente com keepalive. Devolve false se não deu (rascunho local cobre). */
export function pushOnExit(id: string, local: ProjectData): boolean {
  if (!syncActive(id) || !base) return false
  const ops = opsFrom(base, local)
  if (opsEmpty(ops)) return true
  const body = JSON.stringify(ops)
  if (body.length > 60 * 1024) return false
  try {
    void fetch(`${API_BASE_URL}/api/projects/${id}/changes`, {
      method: 'POST',
      body,
      keepalive: true,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => {})
    return true
  } catch {
    return false
  }
}
