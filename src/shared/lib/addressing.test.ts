import { describe, expect, it } from 'vitest'
import { bayLabel, computeAddressing, computeCapacity, streetLetter } from './addressing'
import type { LayoutObject } from '../../types/layout'

const rack = (id: string, x: number, y: number, props: Record<string, unknown> = {}): LayoutObject => ({
  id, objectType: 'rack', category: 'storage', x, y, width: 1000, length: 110, rotationDeg: 0, zIndex: 0,
  properties: { bays: 4, levels: 4, ...props },
})

describe('endereçamento', () => {
  it('letras automáticas na ordem de leitura e numeração sequencial', () => {
    const objs = [rack('c', 0, 900), rack('a', 0, 100), rack('b', 1200, 120)]
    const a = computeAddressing(objs)
    expect([a.get('a')!.street, a.get('b')!.street, a.get('c')!.street]).toEqual(['A', 'B', 'C'])
    expect(a.get('a')!.firstPosition).toBe(1)
    expect(a.get('b')!.firstPosition).toBe(17)
    expect(a.get('c')!.lastPosition).toBe(48)
  })

  it('respeita o código digitado e não repete letra', () => {
    const objs = [rack('x', 0, 100, { code: 'A' }), rack('y', 0, 500)]
    const a = computeAddressing(objs)
    expect(a.get('x')!.street).toBe('A')
    expect(a.get('y')!.street).toBe('B')
  })

  it('pallets por vão multiplicam as posições; ocupação medida vira %', () => {
    const objs = [rack('a', 0, 0, { palletsPerBay: 2, occupied: 24 }), rack('b', 0, 500)]
    const c = computeCapacity(objs)
    expect(c.totalPositions).toBe(32 + 16)
    expect(c.occupancyPct).toBe(75)
  })

  it('rótulos', () => {
    expect(streetLetter(0)).toBe('A')
    expect(streetLetter(26)).toBe('AA')
    expect(bayLabel('B', 3)).toBe('B-03')
  })
})
