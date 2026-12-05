import { useState } from 'react'
import { Circle, Group, Rect, Text } from 'react-konva'
import type Konva from 'konva'
import { useIsDarkMode } from '../../../shared/lib/useIsDarkMode'
import { FLOW_NODE_SIZE, FLOW_NODE_TYPE_COLORS, FLOW_NODE_TYPE_LABELS, type FlowNode } from '../../../types/flow'

interface FlowNodeShapeProps {
  node: FlowNode
  selected: boolean
  /** Nome do objeto do layout ao qual a etapa está ligada (ex.: "Rua A"), ou undefined. */
  linkedLabel?: string
  /** Capacidade e tempo já formatados ("120 pallets/h · 15 min"), ou ''. */
  metric: string
  bottleneck: boolean
  /** Esta etapa está sob o cursor enquanto se arrasta uma nova conexão. */
  dropTarget: boolean
  /** Há uma conexão sendo criada (mostra as alças de todas as etapas como alvo). */
  connecting: boolean
  editing: boolean
  onSelect: (id: string) => void
  /** Início do arraste — usado para registrar a posição de origem no histórico. */
  onDragStart?: (id: string, x: number, y: number) => void
  onDragMove: (id: string, x: number, y: number) => void
  onDragEnd: (id: string, x: number, y: number) => void
  onHandleDragStart: (id: string, x: number, y: number) => void
  onStartEdit: (id: string) => void
  registerRef: (id: string, node: Konva.Group | null) => void
}

const { width, height } = FLOW_NODE_SIZE
const RED = '#DC2626'
/** Soft cap on a Fluxo node's name — generous for any real process-step label, just a safety net
 * against pasting something absurdly long into the inline editor (see FlowCanvas's overlay input). */
export const MAX_NODE_NAME_LENGTH = 80

/** Uma etapa do processo: cartão claro com a barra na cor do tipo, nome numa linha, uma linha
 * secundária com a área do layout e/ou capacidade e tempo, selo de gargalo, e a alça de conexão
 * na borda direita, que só aparece ao passar o mouse, na seleção ou enquanto se conecta. */
export function FlowNodeShape({
  node,
  selected,
  linkedLabel,
  metric,
  bottleneck,
  dropTarget,
  connecting,
  editing,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  onHandleDragStart,
  onStartEdit,
  registerRef,
}: FlowNodeShapeProps) {
  const [hover, setHover] = useState(false)
  const dark = useIsDarkMode()
  const INK = dark ? '#ECEAE4' : '#16181D'
  const MUTE = dark ? '#A4A9B3' : '#585D66'
  const CARD = dark ? '#1B1D24' : '#FFFFFF'
  const color = FLOW_NODE_TYPE_COLORS[node.type]
  const label = node.name?.trim() || FLOW_NODE_TYPE_LABELS[node.type]
  // Quando a área do layout tem o mesmo nome da etapa, o chip só diz que está ligada.
  const linkText = linkedLabel ? (linkedLabel.toLowerCase().startsWith(label.toLowerCase().slice(0, 6)) ? '▦' : `▦ ${linkedLabel}`) : ''
  const sub = [linkText, metric].filter(Boolean).join(' ')
  const showHandle = hover || selected || connecting
  const border = dropTarget ? '#0796D7' : bottleneck ? RED : selected ? color : dark ? '#3A3D47' : '#CFCAC0'

  return (
    <Group
      name={`flow-node-${node.id}`}
      ref={(n) => registerRef(node.id, n)}
      x={node.x}
      y={node.y}
      draggable
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onDragStart={(e) => onDragStart?.(node.id, e.target.x(), e.target.y())}
      onDragMove={(e) => onDragMove(node.id, e.target.x(), e.target.y())}
      onDragEnd={(e) => onDragEnd(node.id, e.target.x(), e.target.y())}
      onClick={() => onSelect(node.id)}
      onTap={() => onSelect(node.id)}
      onDblClick={() => onStartEdit(node.id)}
      onDblTap={() => onStartEdit(node.id)}
    >
      <Rect
        width={width}
        height={height}
        fill={CARD}
        stroke={border}
        strokeWidth={selected || dropTarget || bottleneck ? 2.5 : 1}
        cornerRadius={10}
        shadowColor="#000000"
        shadowOpacity={selected || dropTarget ? 0.16 : 0.06}
        shadowBlur={8}
      />
      <Rect x={0} y={0} width={6} height={height} fill={color} cornerRadius={[10, 0, 0, 10]} />
      {!editing && (
        <>
          <Text
            text={label}
            x={16}
            y={sub ? 14 : 0}
            width={width - 30}
            height={sub ? 18 : height}
            verticalAlign="middle"
            fontSize={14}
            fontStyle="600"
            fill={INK}
            wrap="none"
            ellipsis
            listening={false}
          />
          {sub && (
            <Text text={sub} x={16} y={36} width={width - 30} fontSize={11} fill={MUTE} wrap="none" ellipsis listening={false} />
          )}
        </>
      )}
      {bottleneck && (
        <Group x={width - 62} y={-10} listening={false}>
          <Rect width={58} height={18} fill={RED} cornerRadius={9} />
          <Text text="Gargalo" width={58} height={18} align="center" verticalAlign="middle" fontSize={10} fontStyle="600" fill="#FFFFFF" />
        </Group>
      )}
      {/* Alça de conexão: pressione e arraste até outra etapa. Eventos simples (sem `draggable`
          do Konva) — o FlowCanvas desenha a prévia e detecta o alvo no próprio stage. */}
      <Circle
        x={width}
        y={height / 2}
        radius={showHandle ? 7 : 0.01}
        hitStrokeWidth={showHandle ? 14 : 22}
        fill={CARD}
        stroke={color}
        strokeWidth={2}
        onMouseDown={(e) => {
          e.cancelBubble = true
          onHandleDragStart(node.id, node.x + width, node.y + height / 2)
        }}
        onTouchStart={(e) => {
          e.cancelBubble = true
          onHandleDragStart(node.id, node.x + width, node.y + height / 2)
        }}
      />
    </Group>
  )
}
