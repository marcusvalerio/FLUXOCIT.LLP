import type { LayoutObject } from '../../../types/layout'
import type { FlowConnection, FlowNode } from '../../../types/flow'
import { CATEGORY_LABELS, OBJECT_CATEGORIES_ORDER } from '../objects/catalog'
import { CATEGORY_COLORS } from '../../../shared/lib/colors'
import { computeCapacity } from '../../../shared/lib/addressing'
import { computeProjectMetrics } from '../../../shared/lib/metrics'

export interface PlanImage {
  dataUrl: string
  widthPx: number
  heightPx: number
  pxPerMeter: number
}

export interface PlanState {
  layoutName: string
  objects: LayoutObject[]
  flowNodes: FlowNode[]
  flowConnections: FlowConnection[]
  envWidthM: number
  envHeightM: number
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const n = (v: number, d = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: d })

/** A "nice" scale-bar length (1, 2, 5, 10, 20, 50 m…) near a fifth of the plan width. */
export function niceScaleMeters(planWidthM: number): number {
  const target = Math.max(planWidthM / 5, 0.5)
  const pow = 10 ** Math.floor(Math.log10(target))
  for (const k of [1, 2, 5, 10]) if (k * pow >= target * 0.7) return k * pow
  return 10 * pow
}

/** Monta a prancha A3 (planta, escala, legenda, resumo, carimbo) em HTML para imprimir/salvar em PDF. */
export function buildPlanSheet(img: PlanImage, st: PlanState, now = new Date()): string {
  const m = computeProjectMetrics(st.objects, st.flowNodes, st.envWidthM, st.envHeightM, st.flowConnections)
  const cap = computeCapacity(st.objects)
  const planWidthM = img.widthPx / img.pxPerMeter
  const barM = niceScaleMeters(planWidthM)
  const barPct = (barM / planWidthM) * 100

  const present = new Set(st.objects.map((o) => o.category))
  const legend = OBJECT_CATEGORIES_ORDER.filter((c) => present.has(c as never))
    .map((c) => `<li><i style="background:${CATEGORY_COLORS[c]}"></i>${esc(CATEGORY_LABELS[c] ?? c)}</li>`)
    .join('')

  const streets = cap.streets
    .map((s) => `<tr><td>${esc(s.street)}</td><td>${s.bays}×${s.levels}×${s.palletsPerBay}</td><td>${n(s.positions)}</td></tr>`)
    .join('')

  const date = now.toLocaleDateString('pt-BR')
  const name = esc(st.layoutName || 'Projeto sem nome')

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${name} — planta</title>
<style>
@page{size:A3 landscape;margin:10mm}
*{box-sizing:border-box}body{margin:0;font:11px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f2933}
.sheet{display:grid;grid-template-columns:1fr 70mm;gap:6mm;height:calc(297mm - 20mm);border:1.2px solid #1f2933;padding:5mm}
.plan{display:flex;flex-direction:column;min-height:0}
.plan figure{flex:1;margin:0;display:flex;align-items:center;justify-content:center;min-height:0}
.plan img{max-width:100%;max-height:100%;object-fit:contain}
.scale{display:flex;align-items:center;gap:3mm;margin-top:3mm}
.scale .bar{height:2.5mm;border:1px solid #1f2933;background:repeating-linear-gradient(90deg,#1f2933 0 50%,#fff 50% 100%)}
aside{display:flex;flex-direction:column;gap:4mm;border-left:1px solid #1f2933;padding-left:5mm;min-height:0}
h2{font-size:10px;text-transform:uppercase;letter-spacing:.06em;margin:0 0 1.5mm;color:#52606d}
ul{list-style:none;margin:0;padding:0}li{display:flex;align-items:center;gap:2mm;margin:.8mm 0}
li i{width:3.5mm;height:3.5mm;border-radius:.6mm;display:inline-block}
table{width:100%;border-collapse:collapse}td{padding:.6mm 0;border-bottom:.5px solid #cbd2d9}td:last-child{text-align:right;font-variant-numeric:tabular-nums}
.streets{overflow:hidden;flex:1;min-height:0}
.stamp{margin-top:auto;border:1.2px solid #1f2933}
.stamp div{padding:1.5mm 2mm;border-bottom:.5px solid #1f2933}.stamp div:last-child{border:0}
.stamp b{display:block;font-size:14px}.stamp small{color:#52606d;text-transform:uppercase;font-size:8px;letter-spacing:.06em}
</style></head><body><div class="sheet">
<section class="plan"><figure><img src="${img.dataUrl}" alt="Planta de ${name}"></figure>
<div class="scale"><div class="bar" style="width:${barPct.toFixed(2)}%"></div><span>${n(barM, 1)} m</span><span style="margin-left:auto">Ambiente ${n(st.envWidthM, 1)} × ${n(st.envHeightM, 1)} m</span></div></section>
<aside>
<div><h2>Legenda</h2><ul>${legend || '<li>Sem objetos</li>'}</ul></div>
<div><h2>Resumo</h2><table>
<tr><td>Área total</td><td>${n(m.areaTotalM2)} m²</td></tr>
<tr><td>Armazenagem</td><td>${n(m.areaArmazenagemM2)} m²</td></tr>
<tr><td>Circulação</td><td>${n(m.areaCirculacaoM2)} m²</td></tr>
<tr><td>Corredores</td><td>${n(m.comprimentoCorredoresM)} m</td></tr>
<tr><td>Docas</td><td>${m.qtdDocas}</td></tr>
<tr><td>Equipamentos</td><td>${m.qtdEquipamentos}</td></tr>
<tr><td><b>Posições de pallet</b></td><td><b>${n(cap.totalPositions)}</b></td></tr>
${cap.occupancyPct !== undefined ? `<tr><td>Ocupação medida</td><td>${cap.occupancyPct.toFixed(0)}%</td></tr>` : ''}
</table></div>
${streets ? `<div class="streets"><h2>Ruas (vãos × níveis × pallets)</h2><table>${streets}</table></div>` : ''}
<div class="stamp"><div><small>Projeto</small><b>${name}</b></div><div><small>Data</small> ${date} &nbsp; <small>Escala</small> gráfica</div><div><small>Feito no</small> ARGUS.LLP</div></div>
</aside></div>
<script>window.onload=()=>setTimeout(()=>window.print(),150)</script></body></html>`
}

export function printPlan(img: PlanImage, st: PlanState): void {
  const html = buildPlanSheet(img, st)
  const w = window.open('', '_blank')
  if (!w) {
    alert('O navegador bloqueou a janela de impressão. Libere pop-ups para este site e tente de novo.')
    return
  }
  w.document.open()
  w.document.write(html)
  w.document.close()
}
