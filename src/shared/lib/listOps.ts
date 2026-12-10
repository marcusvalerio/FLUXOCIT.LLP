/**
 * Alterações por item (id) em vez da lista inteira. Duas pessoas editando o mesmo projeto
 * mandam só o que cada uma mudou, e o servidor junta as duas em cima da versão atual.
 * Usado pelo app e pelo servidor (worker), por isso não importa nada.
 */
export interface ListOps<T = unknown> {
  upsert: T[]
  remove: string[]
}

type WithId = { id: string }

const idOf = (x: unknown): string | null =>
  x && typeof x === 'object' && typeof (x as WithId).id === 'string' ? (x as WithId).id : null

/** O que mudou de `base` para `next`: itens novos ou diferentes, e ids que sumiram. */
export function diffList<T extends WithId>(base: readonly T[], next: readonly T[]): ListOps<T> {
  const before = new Map(base.map((x) => [x.id, JSON.stringify(x)]))
  const upsert: T[] = []
  const seen = new Set<string>()
  for (const x of next) {
    seen.add(x.id)
    if (before.get(x.id) !== JSON.stringify(x)) upsert.push(x)
  }
  const remove = base.filter((x) => !seen.has(x.id)).map((x) => x.id)
  return { upsert, remove }
}

export const isEmptyOps = (ops: ListOps | undefined): boolean => !ops || (ops.upsert.length === 0 && ops.remove.length === 0)

/** Aplica as alterações sobre a lista atual: substitui no lugar, acrescenta os novos no fim. */
export function applyOps<T>(list: readonly T[], ops: ListOps<T> | undefined): T[] {
  if (!ops || isEmptyOps(ops as ListOps)) return [...list]
  const removed = new Set(ops.remove)
  const incoming = new Map<string, T>()
  for (const x of ops.upsert) {
    const id = idOf(x)
    if (id) incoming.set(id, x)
  }
  const out: T[] = []
  for (const x of list) {
    const id = idOf(x)
    if (id && removed.has(id)) continue
    if (id && incoming.has(id)) {
      out.push(incoming.get(id) as T)
      incoming.delete(id)
    } else out.push(x)
  }
  for (const x of incoming.values()) out.push(x)
  return out
}

/** Valida o formato vindo da rede. */
export function readOps(v: unknown): ListOps | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as { upsert?: unknown; remove?: unknown }
  const upsert = Array.isArray(o.upsert) ? o.upsert.filter((x) => idOf(x) !== null) : []
  const remove = Array.isArray(o.remove) ? o.remove.filter((x): x is string => typeof x === 'string') : []
  return { upsert, remove }
}
