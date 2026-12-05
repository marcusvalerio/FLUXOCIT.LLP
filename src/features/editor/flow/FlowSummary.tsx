import { MousePointerClick } from 'lucide-react'
import { useEditorStore } from '../state/useEditorStore'
import { FLOW_NODE_TYPE_LABELS } from '../../../types/flow'
import { findBottleneckId, looseNodeIds } from './flowInsights'

/** Painel do Fluxo sem seleção: em vez de um vazio, um resumo do processo e a dica do que fazer. */
export function FlowSummary() {
  const nodes = useEditorStore((s) => s.flowNodes)
  const connections = useEditorStore((s) => s.flowConnections)
  const bottleneck = nodes.find((n) => n.id === findBottleneckId(nodes))
  const loose = looseNodeIds(nodes, connections).length
  const linked = nodes.filter((n) => n.linkedObjectId).length
  const rows: [string, string][] = [
    ['Etapas', String(nodes.length)],
    ['Conexões', String(connections.length)],
    ['Ligadas ao layout', `${linked} de ${nodes.length}`],
    ['Etapas soltas', String(loose)],
  ]
  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-surface-alt/60 px-3 py-2.5 text-xs leading-relaxed text-text-secondary">
        <MousePointerClick size={15} className="mt-0.5 shrink-0 text-action" />
        <span>Selecione uma etapa ou conexão para editar. Para ligar etapas, arraste do círculo na borda direita até outra etapa.</span>
      </div>
      <dl className="divide-y divide-border rounded-lg border border-border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-3 py-2">
            <dt className="text-text-secondary">{k}</dt>
            <dd className="font-semibold tabular-nums text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>
      {bottleneck && (
        <p className="rounded-lg border border-[#DC2626]/40 px-3 py-2 text-sm text-text-primary">
          <span className="font-semibold text-[#B91C1C]">Gargalo: </span>
          {bottleneck.name?.trim() || FLOW_NODE_TYPE_LABELS[bottleneck.type]}, a menor vazão do fluxo.
        </p>
      )}
    </div>
  )
}
