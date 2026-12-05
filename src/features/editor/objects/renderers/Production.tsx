import { Circle, Line, Rect, Text } from 'react-konva'
import { CATEGORY_COLORS } from '../../../../shared/lib/colors'
import type { ObjectRenderProps } from '../types'

/** Desenhos 2D da área de produção (fabricação/montagem): vista de cima, simples e legível. */
const C = CATEGORY_COLORS.production
const steel = '#CBD5E1'
const dark = '#334155'

const count = (v: unknown, def: number, max: number) => Math.min(max, Math.max(1, Math.round(Number(v) || def)))

export function AreaProduction({ widthPx, lengthPx, obj, compact }: ObjectRenderProps) {
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill={C} opacity={0.1} stroke={C} strokeWidth={1.5} dash={[8, 5]} />
      {!compact && (
        <Text text={obj.name ?? 'Produção'} width={widthPx} height={lengthPx} align="center" verticalAlign="middle" fill={C} fontStyle="600" fontSize={14} listening={false} />
      )}
    </>
  )
}

/** Linha de montagem: esteira central com postos de trabalho alternados dos dois lados. */
export function AssemblyLine({ widthPx, lengthPx, obj }: ObjectRenderProps) {
  const n = count(obj.properties.stations, 4, 12)
  const beltH = lengthPx * 0.4
  const y0 = (lengthPx - beltH) / 2
  const step = widthPx / n
  return (
    <>
      <Rect y={y0} width={widthPx} height={beltH} fill={steel} stroke={C} strokeWidth={2} />
      {Array.from({ length: Math.max(0, Math.floor(widthPx / 10)) }, (_, i) => (
        <Line key={`r${i}`} points={[i * 10 + 5, y0 + 2, i * 10 + 5, y0 + beltH - 2]} stroke="#94A3B8" strokeWidth={1} />
      ))}
      {Array.from({ length: n }, (_, i) => {
        const top = i % 2 === 0
        return (
          <Rect
            key={i}
            x={i * step + step * 0.15}
            y={top ? 0 : y0 + beltH + 2}
            width={step * 0.7}
            height={y0 - 2}
            fill="#FED7AA"
            stroke={C}
            strokeWidth={1}
            cornerRadius={2}
          />
        )
      })}
      <Line points={[widthPx * 0.4, lengthPx / 2, widthPx * 0.6, lengthPx / 2]} stroke={C} strokeWidth={2} pointerLength={6} pointerWidth={6} />
    </>
  )
}

/** Bancada de montagem: tampo com área de trabalho, caixas de peças e operador. */
export function Workstation({ widthPx, lengthPx }: ObjectRenderProps) {
  const bin = Math.min(14, widthPx / 6)
  return (
    <>
      <Rect width={widthPx} height={lengthPx * 0.7} fill="#F1F5F9" stroke={C} strokeWidth={2} cornerRadius={2} />
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={widthPx * 0.15 + i * (bin + 4)} y={4} width={bin} height={bin * 0.7} fill={['#60A5FA', '#F87171', '#FBBF24'][i]} />
      ))}
      <Circle x={widthPx / 2} y={lengthPx * 0.86} radius={Math.min(10, lengthPx * 0.13)} fill="#FDBA74" stroke={dark} strokeWidth={1} />
    </>
  )
}

/** Máquina CNC / centro de usinagem: gabinete com porta de visor e painel de comando. */
export function CncMachine({ widthPx, lengthPx }: ObjectRenderProps) {
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#E2E8F0" stroke={C} strokeWidth={2} cornerRadius={3} />
      <Rect x={widthPx * 0.12} y={lengthPx * 0.2} width={widthPx * 0.56} height={lengthPx * 0.6} fill="#BFDBFE" stroke={dark} strokeWidth={1} />
      <Rect x={widthPx * 0.76} y={lengthPx * 0.25} width={widthPx * 0.16} height={lengthPx * 0.35} fill={dark} />
      <Circle x={widthPx * 0.4} y={lengthPx * 0.5} radius={Math.min(widthPx, lengthPx) * 0.12} stroke={dark} strokeWidth={1.5} />
    </>
  )
}

/** Prensa: base pesada, colunas nos cantos e mesa central. */
export function Press({ widthPx, lengthPx }: ObjectRenderProps) {
  const c = Math.min(widthPx, lengthPx) * 0.18
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#94A3B8" stroke={C} strokeWidth={2} />
      {[
        [0, 0],
        [widthPx - c, 0],
        [0, lengthPx - c],
        [widthPx - c, lengthPx - c],
      ].map(([x, y], i) => (
        <Rect key={i} x={x} y={y} width={c} height={c} fill={dark} />
      ))}
      <Rect x={c * 1.3} y={c * 1.3} width={widthPx - c * 2.6} height={lengthPx - c * 2.6} fill="#FDE68A" stroke={dark} strokeWidth={1} />
    </>
  )
}

/** Célula robotizada: grade de proteção, base do robô e alcance do braço. */
export function RobotCell({ widthPx, lengthPx }: ObjectRenderProps) {
  const r = Math.min(widthPx, lengthPx) * 0.38
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#FFF7ED" stroke="#F59E0B" strokeWidth={2} dash={[4, 3]} />
      <Circle x={widthPx / 2} y={lengthPx / 2} radius={r} stroke={C} strokeWidth={1} dash={[3, 3]} opacity={0.6} />
      <Circle x={widthPx / 2} y={lengthPx / 2} radius={Math.max(4, r * 0.25)} fill={C} />
      <Line points={[widthPx / 2, lengthPx / 2, widthPx / 2 + r * 0.6, lengthPx / 2 - r * 0.45, widthPx / 2 + r * 0.9, lengthPx / 2]} stroke={dark} strokeWidth={4} lineCap="round" lineJoin="round" />
    </>
  )
}

/** AGV / AMR: veículo autônomo baixo com sensores frontais. */
export function Agv({ widthPx, lengthPx }: ObjectRenderProps) {
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#F8FAFC" stroke={C} strokeWidth={2} cornerRadius={Math.min(widthPx, lengthPx) * 0.2} />
      <Rect x={widthPx * 0.2} y={lengthPx * 0.2} width={widthPx * 0.6} height={lengthPx * 0.6} fill="#FDBA74" cornerRadius={3} />
      <Rect x={widthPx - 4} y={lengthPx * 0.3} width={3} height={lengthPx * 0.4} fill="#22C55E" />
    </>
  )
}

/** Supermercado de peças (kanban): estante inclinada com caixas por canal. */
export function KanbanRack({ widthPx, lengthPx, obj }: ObjectRenderProps) {
  const n = count(obj.properties.lanes, 5, 12)
  const step = widthPx / n
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#FFFBEB" stroke={C} strokeWidth={2} />
      {Array.from({ length: n }, (_, i) => (
        <Rect key={i} x={i * step + 2} y={3} width={step - 4} height={lengthPx - 6} fill={i % 3 === 0 ? '#93C5FD' : i % 3 === 1 ? '#FCA5A5' : '#FDE68A'} opacity={0.8} />
      ))}
    </>
  )
}

/** Envolvedora de pallets (stretch): mesa giratória e torre do filme. */
export function StretchWrapper({ widthPx, lengthPx }: ObjectRenderProps) {
  const r = Math.min(widthPx, lengthPx) * 0.4
  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#F1F5F9" stroke={C} strokeWidth={2} />
      <Circle x={widthPx * 0.45} y={lengthPx / 2} radius={r} fill="#E2E8F0" stroke={dark} strokeWidth={1.5} />
      <Rect x={widthPx * 0.45 - r * 0.6} y={lengthPx / 2 - r * 0.6} width={r * 1.2} height={r * 1.2} fill="#8B5E34" opacity={0.6} />
      <Rect x={widthPx * 0.88} y={lengthPx * 0.35} width={widthPx * 0.1} height={lengthPx * 0.3} fill={dark} />
    </>
  )
}
