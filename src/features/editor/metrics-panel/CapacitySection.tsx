import { computeCapacity } from '../../../shared/lib/addressing'
import { useEditorStore } from '../state/useEditorStore'

const fmt = (n: number) => n.toLocaleString('pt-BR')

/** Capacidade de armazenagem: posições por rua e por área, e a ocupação real medida em campo. */
export function CapacitySection() {
  const objects = useEditorStore((s) => s.objects)
  const selectObject = useEditorStore((s) => s.selectObject)
  const cap = computeCapacity(objects)

  if (cap.streets.length === 0) {
    return (
      <p className="rounded-md bg-surface-alt/60 p-2.5 text-xs text-text-secondary">
        Coloque porta-paletes na planta: cada um vira uma rua (A, B, C…) com os vãos numerados e a capacidade somada aqui.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-border bg-surface-alt/40 px-3 py-2.5">
          <p className="font-heading text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Posições</p>
          <p className="mt-1 font-heading text-lg font-semibold leading-none tabular-nums">{fmt(cap.totalPositions)}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-alt/40 px-3 py-2.5">
          <p className="font-heading text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Ocupadas</p>
          <p className="mt-1 font-heading text-lg font-semibold leading-none tabular-nums">{cap.measuredPositions ? fmt(cap.occupiedPositions) : '—'}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-alt/40 px-3 py-2.5">
          <p className="font-heading text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Ocupação</p>
          <p className="mt-1 font-heading text-lg font-semibold leading-none tabular-nums">{cap.occupancyPct === undefined ? '—' : `${cap.occupancyPct.toFixed(0)}%`}</p>
        </div>
      </div>
      {cap.measuredPositions > 0 && cap.measuredPositions < cap.totalPositions && (
        <p className="text-[11px] leading-tight text-text-secondary">
          Ocupação sobre as ruas medidas ({fmt(cap.measuredPositions)} de {fmt(cap.totalPositions)} posições).
        </p>
      )}
      {cap.measuredPositions === 0 && (
        <p className="text-[11px] leading-tight text-text-secondary">
          Meça a ocupação real: selecione uma rua e preencha "Posições ocupadas".
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface-alt/60 text-[11px] uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-2 py-1.5 text-left font-semibold">Rua</th>
              <th className="px-2 py-1.5 text-left font-semibold">Vãos × níveis × pallets</th>
              <th className="px-2 py-1.5 text-right font-semibold">Posições</th>
            </tr>
          </thead>
          <tbody>
            {cap.streets.map((s) => (
              <tr key={s.objectId} className="border-t border-border">
                <td className="px-2 py-1.5">
                  <button className="font-semibold text-primary-hover hover:underline" onClick={() => selectObject(s.objectId)}>
                    {s.street}
                  </button>
                </td>
                <td className="px-2 py-1.5 tabular-nums text-text-secondary">
                  {s.bays} × {s.levels} × {s.palletsPerBay}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {fmt(s.positions)}
                  {s.occupied !== undefined && <span className="block text-[11px] text-text-secondary">{fmt(s.occupied)} ocup.</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {cap.byArea.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-heading text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Por área</p>
          {cap.byArea.map((a) => (
            <div key={a.areaId} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-text-secondary">{a.name} · ruas {a.streets.join(', ')}</span>
              <span className="shrink-0 font-medium tabular-nums">{fmt(a.positions)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
