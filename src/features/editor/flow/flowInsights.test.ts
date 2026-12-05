import { describe, expect, it } from 'vitest'
import { findBottleneckId, looseNodeIds, nodeMetricLine } from './flowInsights'
import type { FlowNode } from '../../../types/flow'

const n = (id: string, p: Partial<FlowNode>): FlowNode => ({ id, type: 'receiving', x: 0, y: 0, ...p })

describe('flowInsights', () => {
  it('monta a linha de métrica só com o que existe', () => {
    expect(nodeMetricLine(n('a', { capacity: 120, processTime: 15 }))).toBe('120 pallets/h · 15 min')
    expect(nodeMetricLine(n('a', {}))).toBe('')
  })
  it('aponta o gargalo só entre etapas de vazão comparáveis', () => {
    expect(findBottleneckId([n('a', { capacity: 120 })])).toBeNull()
    expect(findBottleneckId([n('a', { capacity: 120 }), n('b', { type: 'shipping', capacity: 80 })])).toBe('b')
    expect(findBottleneckId([n('a', { capacity: 120 }), n('s', { type: 'storage', capacity: 5 })])).toBeNull()
  })
  it('acha etapas soltas', () => {
    expect(looseNodeIds([n('a', {}), n('b', {})], [{ id: 'c', fromNodeId: 'a', toNodeId: 'a', flowType: 'material' }])).toEqual(['b'])
  })
})
