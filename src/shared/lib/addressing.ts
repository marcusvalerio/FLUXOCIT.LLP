import { getBoundingBox, getCenter } from './geometry'
import type { LayoutObject } from '../../types/layout'

/**
 * Endereçamento e capacidade de armazenagem — o que transforma a planta em número:
 * cada porta-pallet é uma RUA (código digitado em "Endereço/Código" ou letra automática A, B, C…
 * na ordem de leitura da planta: de cima para baixo, da esquerda para a direita), cada vão é
 * numerado (A-01, A-02…) e as posições somam vãos × níveis × pallets por vão.
 */

export interface StreetAddress {
  objectId: string
  street: string
  /** true quando a rua veio do campo "Endereço/Código", não da letra automática. */
  manual: boolean
  bays: number
  levels: number
  palletsPerBay: number
  positions: number
  /** Posições ocupadas medidas em campo (campo "Posições ocupadas"); undefined = não medido. */
  occupied?: number
  /** Numeração sequencial global: primeira e última posição desta rua (1-based). */
  firstPosition: number
  lastPosition: number
}

export function palletsPerBay(o: LayoutObject): number {
  return Math.max(1, Math.round(Number(o.properties.palletsPerBay ?? 1)) || 1)
}

export function rackPositions(o: LayoutObject): number {
  const bays = Math.max(0, Math.round(Number(o.properties.bays ?? 0)) || 0)
  const levels = Math.max(0, Math.round(Number(o.properties.levels ?? 0)) || 0)
  return bays * levels * palletsPerBay(o)
}

/** A, B, …, Z, AA, AB… */
export function streetLetter(index: number): string {
  let n = index
  let out = ''
  do {
    out = String.fromCharCode(65 + (n % 26)) + out
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return out
}

const cache = new WeakMap<LayoutObject[], Map<string, StreetAddress>>()

export function computeAddressing(objects: LayoutObject[]): Map<string, StreetAddress> {
  const hit = cache.get(objects)
  if (hit) return hit
  const racks = objects
    .filter((o) => o.objectType === 'rack')
    .map((o) => ({ o, c: getCenter(o) }))
    // Ordem de leitura: faixas de 1 m em y, depois x — ruas lado a lado ficam na mesma linha.
    .sort((a, b) => Math.round(a.c.y / 100) - Math.round(b.c.y / 100) || a.c.x - b.c.x)

  const result = new Map<string, StreetAddress>()
  const used = new Set(racks.map(({ o }) => String(o.properties.code ?? '').trim().toUpperCase()).filter(Boolean))
  let auto = 0
  let next = 1
  for (const { o } of racks) {
    const manualCode = String(o.properties.code ?? '').trim()
    let street = manualCode
    if (!street) {
      do street = streetLetter(auto++)
      while (used.has(street))
    }
    const positions = rackPositions(o)
    const occupiedRaw = o.properties.occupied
    const occupied = occupiedRaw === undefined || occupiedRaw === '' ? undefined : Math.max(0, Math.min(positions, Number(occupiedRaw) || 0))
    result.set(o.id, {
      objectId: o.id,
      street,
      manual: Boolean(manualCode),
      bays: Math.max(0, Math.round(Number(o.properties.bays ?? 0)) || 0),
      levels: Math.max(0, Math.round(Number(o.properties.levels ?? 0)) || 0),
      palletsPerBay: palletsPerBay(o),
      positions,
      occupied,
      firstPosition: positions ? next : 0,
      lastPosition: positions ? next + positions - 1 : 0,
    })
    next += positions
  }
  cache.set(objects, result)
  return result
}

export function bayLabel(street: string, bay: number): string {
  return `${street}-${String(bay).padStart(2, '0')}`
}

export interface CapacitySummary {
  totalPositions: number
  /** Soma só das ruas medidas. */
  occupiedPositions: number
  /** Posições das ruas que têm ocupação medida (base do percentual). */
  measuredPositions: number
  /** Ocupação real em % sobre as ruas medidas; undefined se nenhuma foi medida. */
  occupancyPct?: number
  streets: StreetAddress[]
  /** Posições por área (racks cujo centro cai dentro da área). */
  byArea: { areaId: string; name: string; positions: number; streets: string[] }[]
}

const AREA_OBJECT_TYPES = new Set(['area', 'area-picking', 'area-staging', 'area-inspection', 'area-shipping', 'area-receiving', 'area-production'])

export function computeCapacity(objects: LayoutObject[]): CapacitySummary {
  const addresses = computeAddressing(objects)
  const streets = [...addresses.values()]
  let occupiedPositions = 0
  let measuredPositions = 0
  for (const s of streets) {
    if (s.occupied === undefined) continue
    occupiedPositions += s.occupied
    measuredPositions += s.positions
  }
  const byId = new Map(objects.map((o) => [o.id, o]))
  const byArea: CapacitySummary['byArea'] = []
  for (const area of objects.filter((o) => AREA_OBJECT_TYPES.has(o.objectType))) {
    const box = getBoundingBox(area)
    const inside = streets.filter((s) => {
      const c = getCenter(byId.get(s.objectId)!)
      return c.x >= box.minX && c.x <= box.maxX && c.y >= box.minY && c.y <= box.maxY
    })
    if (inside.length) {
      byArea.push({
        areaId: area.id,
        name: area.name || 'Área',
        positions: inside.reduce((n, s) => n + s.positions, 0),
        streets: inside.map((s) => s.street),
      })
    }
  }
  return {
    totalPositions: streets.reduce((n, s) => n + s.positions, 0),
    occupiedPositions,
    measuredPositions,
    occupancyPct: measuredPositions ? (occupiedPositions / measuredPositions) * 100 : undefined,
    streets,
    byArea,
  }
}
