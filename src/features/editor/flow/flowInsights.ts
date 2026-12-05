import { getFlowOperationalFields, type FlowConnection, type FlowNode } from '../../../types/flow'

/** Linha secundária do nó: capacidade e tempo, só o que estiver preenchido ("120 pallets/h · 15 min"). */
export function nodeMetricLine(node: FlowNode): string {
  const parts: string[] = []
  if (node.capacity != null) parts.push(`${node.capacity} ${node.capacityUnit ?? getFlowOperationalFields(node.type).defaultCapacityUnit}`)
  if (node.processTime != null) parts.push(`${node.processTime} ${node.processTimeUnit ?? 'min'}`)
  return parts.join(' · ')
}

/** Gargalo: a etapa de vazão (…/h) com a menor capacidade informada. Só aponta quando há ao menos
 * duas etapas de vazão comparáveis na mesma unidade — senão não há com o que comparar. */
export function findBottleneckId(nodes: FlowNode[]): string | null {
  const byUnit = new Map<string, FlowNode[]>()
  for (const n of nodes) {
    if (n.capacity == null || getFlowOperationalFields(n.type).capacity !== 'throughput') continue
    const unit = n.capacityUnit ?? getFlowOperationalFields(n.type).defaultCapacityUnit
    byUnit.set(unit, [...(byUnit.get(unit) ?? []), n])
  }
  let best: FlowNode | null = null
  for (const list of byUnit.values()) {
    if (list.length < 2) continue
    for (const n of list) if (!best || n.capacity! < best.capacity!) best = n
  }
  return best?.id ?? null
}

/** Etapas sem nenhuma conexão (nem entrando nem saindo). */
export function looseNodeIds(nodes: FlowNode[], connections: FlowConnection[]): string[] {
  const used = new Set(connections.flatMap((c) => [c.fromNodeId, c.toNodeId]))
  return nodes.filter((n) => !used.has(n.id)).map((n) => n.id)
}
