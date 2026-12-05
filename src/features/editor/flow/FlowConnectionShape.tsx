import { useEffect, useRef } from 'react'
import { Arrow, Label, Tag, Text } from 'react-konva'
import Konva from 'konva'
import { useIsDarkMode } from '../../../shared/lib/useIsDarkMode'
import { FLOW_CONNECTION_STYLE, FLOW_NODE_SIZE, type FlowConnection, type FlowNode } from '../../../types/flow'
import { routeConnection } from './connectionRouting'

interface FlowConnectionShapeProps {
  connection: FlowConnection
  fromNode: FlowNode
  toNode: FlowNode
  selected: boolean
  onSelect: (id: string) => void
}

const { width, height } = FLOW_NODE_SIZE

export function FlowConnectionShape({ connection, fromNode, toNode, selected, onSelect }: FlowConnectionShapeProps) {
  const style = FLOW_CONNECTION_STYLE[connection.flowType]
  const fromBox = { x: fromNode.x, y: fromNode.y, width, height }
  const toBox = { x: toNode.x, y: toNode.y, width, height }
  const { points, mid } = routeConnection(fromBox, toBox)
  const dark = useIsDarkMode()
  const arrowRef = useRef<Konva.Arrow>(null)
  const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const flowing = selected && !reduceMotion

  // Na conexão selecionada, o traço anda devagar no sentido do fluxo (~24 px/s). Parado se o
  // sistema pede menos movimento.
  useEffect(() => {
    const node = arrowRef.current
    if (!flowing || !node) return
    const anim = new Konva.Animation((frame) => {
      if (frame) node.dashOffset(-((frame.time / 1000) * 24) % 32)
    }, node.getLayer())
    anim.start()
    return () => {
      anim.stop()
      node.dashOffset(0)
    }
  }, [flowing])

  return (
    <>
      <Arrow
        points={points}
        bezier
        lineCap="round"
        lineJoin="round"
        stroke={selected ? '#0796D7' : style.stroke}
        fill={selected ? '#0796D7' : style.stroke}
        strokeWidth={selected ? style.strokeWidth + 1.5 : style.strokeWidth}
        dash={flowing ? [10, 6] : style.dash}
        ref={arrowRef}
        pointerLength={10}
        pointerWidth={9}
        hitStrokeWidth={16}
        onClick={() => onSelect(connection.id)}
        onTap={() => onSelect(connection.id)}
      />
      {connection.label && (
        <Label x={mid.x} y={mid.y} offsetX={-4} offsetY={10}>
          <Tag fill={dark ? '#1B1D24' : '#FFFFFF'} stroke={style.stroke} strokeWidth={1} cornerRadius={3} />
          <Text text={connection.label} fontSize={11} padding={3} fill={style.stroke} />
        </Label>
      )}
    </>
  )
}
