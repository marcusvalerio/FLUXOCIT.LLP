import { useEffect, useState } from 'react'
import { useEditorStore } from '../state/useEditorStore'
import { layoutRepository } from '../../../shared/data/repository'
import { computeCapacity } from '../../../shared/lib/addressing'
import { computeProjectMetrics } from '../../../shared/lib/metrics'
import type { Layout, LayoutSummary } from '../../../types/layout'

interface Figures {
  positions: number
  streets: number
  storageM2: number
  aislesM: number
  equipment: number
  docks: number
}

function figuresOf(objects: Layout['objects'], widthM: number, heightM: number): Figures {
  const m = computeProjectMetrics(objects, [], widthM, heightM, [])
  const c = computeCapacity(objects)
  return {
    positions: c.totalPositions,
    streets: c.streets.length,
    storageM2: m.areaArmazenagemM2,
    aislesM: m.comprimentoCorredoresM,
    equipment: m.qtdEquipamentos,
    docks: m.qtdDocas,
  }
}

function pct(a: number, b: number): string {
  if (b === 0) return a === 0 ? '0%' : 'novo'
  const p = ((a - b) / b) * 100
  return `${p >= 0 ? '+' : ''}${p.toFixed(0)}%`
}

/** Atual × proposta: compara este projeto com outro da lista (ex.: uma cópia com a proposta). */
export function CompareSection() {
  const layoutId = useEditorStore((s) => s.layoutId)
  const objects = useEditorStore((s) => s.objects)
  const envWidthM = useEditorStore((s) => s.envWidthM)
  const envHeightM = useEditorStore((s) => s.envHeightM)
  const [list, setList] = useState<LayoutSummary[] | null>(null)
  const [otherId, setOtherId] = useState('')
  const [other, setOther] = useState<Layout | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    layoutRepository.listLayouts().then(setList, () => setError('Não deu para carregar a lista de projetos.'))
  }, [])

  useEffect(() => {
    if (!otherId) {
      setOther(null)
      return
    }
    let alive = true
    layoutRepository.getLayout(otherId).then(
      (l) => alive && setOther(l),
      () => alive && setError('Não deu para abrir esse projeto.'),
    )
    return () => {
      alive = false
    }
  }, [otherId])

  const options = (list ?? []).filter((l) => l.id !== layoutId)
  if (list && options.length === 0) {
    return (
      <p className="text-xs text-text-secondary">
        Para comparar atual × proposta, duplique este projeto na lista de projetos e monte a proposta na cópia.
      </p>
    )
  }

  const mine = figuresOf(objects, envWidthM, envHeightM)
  const theirs = other ? figuresOf(other.objects, other.widthM ?? envWidthM, other.heightM ?? envHeightM) : null
  const rows: { label: string; key: keyof Figures; unit?: string; digits?: number }[] = [
    { label: 'Posições de pallet', key: 'positions' },
    { label: 'Ruas', key: 'streets' },
    { label: 'Armazenagem', key: 'storageM2', unit: ' m²', digits: 0 },
    { label: 'Corredores', key: 'aislesM', unit: ' m', digits: 0 },
    { label: 'Equipamentos', key: 'equipment' },
    { label: 'Docas', key: 'docks' },
  ]
  const fmt = (v: number, d = 0, u = '') => `${v.toLocaleString('pt-BR', { maximumFractionDigits: d })}${u}`

  return (
    <div className="space-y-2">
      <label className="block text-xs text-text-secondary">
        Comparar este projeto (proposta) com:
        <select
          className="mt-1 w-full rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-text-primary"
          value={otherId}
          onChange={(e) => {
            setError(null)
            setOtherId(e.target.value)
          }}
        >
          <option value="">{list ? 'Escolha o projeto atual…' : 'Carregando…'}</option>
          {options.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="text-xs text-danger">{error}</p>}
      {theirs && other && (
        <>
          <div className="rounded-lg border border-border bg-surface-alt/40 px-3 py-2">
            <p className="font-heading text-lg font-semibold leading-none tabular-nums">
              {pct(mine.positions, theirs.positions)} <span className="text-sm font-medium">de capacidade</span>
            </p>
            <p className="mt-1 text-[11px] text-text-secondary">
              {fmt(mine.positions)} posições aqui contra {fmt(theirs.positions)} em “{other.name}”.
            </p>
          </div>
          <table className="w-full table-fixed text-[13px]">
            <thead className="text-[11px] uppercase tracking-wide text-text-secondary">
              <tr>
                <th className="w-[38%] py-1 text-left font-semibold"></th>
                <th className="py-1 pl-2 text-right font-semibold">Atual</th>
                <th className="py-1 pl-2 text-right font-semibold">Proposta</th>
                <th className="w-[16%] py-1 pl-2 text-right font-semibold">Δ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-border">
                  <td className="py-1.5 pr-1 leading-tight text-text-secondary">{r.label}</td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right tabular-nums">{fmt(theirs[r.key], r.digits, r.unit)}</td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right tabular-nums">{fmt(mine[r.key], r.digits, r.unit)}</td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right font-medium tabular-nums">{pct(mine[r.key], theirs[r.key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
