import type { LayoutObject, ObjectCategory, ObjectTypeKey } from '../../types/layout'
import type { FlowConnection, FlowNode } from '../../types/flow'

/**
 * Projeto demonstrativo de PRODUÇÃO: uma fábrica pequena dentro do CD — recebimento de matéria-
 * prima, armazenagem, supermercado de peças abastecendo a linha, usinagem (CNC/prensa), linha de
 * montagem, célula robotizada, inspeção de qualidade, embalagem com envolvedora e expedição.
 * Segue as mesmas premissas de segurança do demo de CD (vias de pessoas ≥ 1,20 m segregadas,
 * zonas de manobra nas docas, extintores e rota até a saída). Medidas em cm.
 */
export const DEMO_PRODUCTION_PROJECT = {
  name: 'Demonstrativo — Produção',
  widthM: 40,
  heightM: 28,
  description:
    'Fábrica de demonstração: matéria-prima → supermercado → usinagem → montagem → inspeção → embalagem → expedição. ' +
    'Referência ilustrativa: valide com o responsável técnico de segurança.',
}

function obj(
  id: string,
  objectType: ObjectTypeKey,
  category: ObjectCategory,
  x: number,
  y: number,
  width: number,
  length: number,
  properties: Record<string, unknown> = {},
  name?: string,
  rotationDeg = 0,
): LayoutObject {
  return { id, objectType, category, x, y, width, length, rotationDeg, zIndex: 0, properties, ...(name ? { name } : {}) }
}

export function buildProductionDemoObjects(): LayoutObject[] {
  const objects: LayoutObject[] = [
    // --- Áreas
    obj('prd-area-admin', 'area', 'area', 100, 100, 900, 380, { areaType: 'administrative' }, 'Administrativo / PCP'),
    obj('prd-area-maint', 'area', 'area', 1600, 100, 900, 380, { areaType: 'custom' }, 'Manutenção e ferramentaria'),
    obj('prd-area-prod', 'area-production', 'production', 1600, 620, 1750, 1150, {}, 'Produção'),
    obj('prd-area-receiving', 'area-receiving', 'area', 100, 1950, 900, 500, {}, 'Recebimento de matéria-prima'),
    obj('prd-area-qa', 'area-inspection', 'area', 1600, 1900, 550, 500, {}, 'Inspeção de qualidade'),
    obj('prd-area-finished', 'area-staging', 'storage', 2850, 1900, 500, 500, {}, 'Produto acabado'),
    obj('prd-area-shipping', 'area-shipping', 'area', 3420, 1900, 480, 500, {}, 'Expedição'),

    // --- Armazenagem de matéria-prima: 4 ruas e corredores de 3,50 m
    obj('prd-rack-1', 'rack', 'storage', 100, 620, 900, 110, { bays: 4, levels: 4 }, 'MP — Rua 1'),
    obj('prd-aisle-1', 'corridor', 'storage', 100, 730, 900, 350, { corridorType: 'forklift', direction: 'two-way' }, 'Corredor MP 1'),
    obj('prd-rack-2', 'rack', 'storage', 100, 1080, 900, 110, { bays: 4, levels: 4 }, 'MP — Rua 2'),
    obj('prd-rack-3', 'rack', 'storage', 100, 1190, 900, 110, { bays: 4, levels: 4 }, 'MP — Rua 3'),
    obj('prd-aisle-2', 'corridor', 'storage', 100, 1300, 900, 350, { corridorType: 'forklift', direction: 'two-way' }, 'Corredor MP 2'),
    obj('prd-rack-4', 'rack', 'storage', 100, 1650, 900, 110, { bays: 4, levels: 4 }, 'MP — Rua 4'),
    obj('prd-aisle-main', 'corridor', 'storage', 1050, 620, 350, 2100, { corridorType: 'forklift', direction: 'two-way' }, 'Corredor principal'),

    // --- Circulação de pessoas (≥ 1,20 m) e saída
    obj('prd-walk-north', 'pedestrian-lane', 'flow', 100, 500, 3800, 120, { flowType: 'people' }, 'Rota de pedestres'),
    obj('prd-walk-main', 'pedestrian-lane', 'flow', 1420, 620, 120, 2160, { flowType: 'people' }, 'Rota até a saída'),
    obj('prd-exit', 'door', 'structure', 1420, 2780, 120, 20, {}, 'Saída de pessoas'),
    obj('prd-col-1', 'column', 'structure', 1560, 1820, 40, 40),
    obj('prd-col-2', 'column', 'structure', 2800, 1820, 40, 40),

    // --- Supermercado de peças (abastece a linha) e AGVs
    obj('prd-kanban-1', 'kanban-rack', 'production', 1680, 660, 320, 80, { lanes: '6' }, 'Supermercado A'),
    obj('prd-kanban-2', 'kanban-rack', 'production', 2060, 660, 320, 80, { lanes: '6' }, 'Supermercado B'),
    obj('prd-agv-1', 'agv', 'production', 2470, 670, 150, 90, {}, 'AGV 1'),
    obj('prd-agv-2', 'agv', 'production', 2650, 670, 150, 90, {}, 'AGV 2'),

    // --- Linha de montagem
    obj('prd-line', 'assembly-line', 'production', 1680, 830, 1200, 320, { stations: '6', cycleTimeS: 45 }, 'Linha de montagem L1'),

    // --- Usinagem e conformação
    obj('prd-cnc-1', 'cnc-machine', 'production', 1680, 1300, 350, 250, { cycleTimeS: 120 }, 'CNC 01'),
    obj('prd-cnc-2', 'cnc-machine', 'production', 2130, 1300, 350, 250, { cycleTimeS: 120 }, 'CNC 02'),
    obj('prd-press', 'press', 'production', 2580, 1300, 260, 260, { tonnage: 200 }, 'Prensa 200 t'),
    obj('prd-safety-press', 'safety-zone', 'flow', 2540, 1590, 340, 120, {}, 'Área de risco — prensa'),

    // --- Célula robotizada e acabamento manual
    obj('prd-robot', 'robot-cell', 'production', 2960, 700, 360, 360, {}, 'Célula de solda robotizada'),
    obj('prd-bench-1', 'workstation', 'production', 2960, 1150, 170, 120, {}, 'Bancada 1'),
    obj('prd-bench-2', 'workstation', 'production', 3150, 1150, 170, 120, {}, 'Bancada 2'),
    obj('prd-bench-3', 'workstation', 'production', 2960, 1330, 170, 120, {}, 'Bancada 3'),
    obj('prd-bench-4', 'workstation', 'production', 3150, 1330, 170, 120, {}, 'Bancada 4'),

    // --- Inspeção, embalagem e produto acabado
    obj('prd-qa-bench', 'sorting-bench', 'equipment', 1680, 2000, 200, 80, {}, 'Bancada de inspeção'),
    obj('prd-qa-scale', 'scale', 'equipment', 1950, 2000, 100, 100),
    obj('prd-pack', 'packing-table', 'equipment', 2250, 1950, 160, 80, {}, 'Embalagem'),
    obj('prd-label', 'label-printer', 'equipment', 2450, 1960, 45, 35),
    obj('prd-wrap', 'stretch-wrapper', 'production', 2250, 2150, 250, 180, {}, 'Envolvedora'),
    obj('prd-fg-1', 'pallet', 'pallet', 2920, 1980, 100, 120),
    obj('prd-fg-2', 'pallet', 'pallet', 3060, 1980, 100, 120),
    obj('prd-fg-3', 'pallet', 'pallet', 3200, 1980, 100, 120),
    obj('prd-fg-4', 'pallet', 'pallet', 2920, 2180, 100, 120),

    // --- Docas e manobra
    obj('prd-dock-recv', 'dock', 'structure', 375, 2750, 350, 50, {}, 'Doca R1'),
    obj('prd-safety-recv', 'safety-zone', 'flow', 325, 2600, 450, 140, {}, 'Zona de manobra'),
    obj('prd-dock-ship', 'dock', 'structure', 3485, 2750, 350, 50, {}, 'Doca E1'),
    obj('prd-safety-ship', 'safety-zone', 'flow', 3435, 2600, 450, 140, {}, 'Zona de manobra'),

    // --- Movimentação
    obj('prd-forklift', 'forklift', 'equipment', 600, 2030, 120, 230),
    obj('prd-jack', 'pallet-jack', 'equipment', 800, 2030, 68, 150),
    obj('prd-tug', 'tug', 'equipment', 3550, 2000, 70, 130),
    obj('prd-recv-scale', 'scale', 'equipment', 200, 2030, 100, 100),
    obj('prd-mp-1', 'pallet', 'pallet', 200, 2250, 100, 120),
    obj('prd-mp-2', 'pallet', 'pallet', 350, 2250, 100, 120),

    // --- Segurança
    obj('prd-ext-1', 'fire-extinguisher', 'safety', 1450, 900, 70, 70, { agent: 'abc' }, 'Extintor 1'),
    obj('prd-ext-2', 'fire-extinguisher', 'safety', 1450, 1900, 70, 70, { agent: 'abc' }, 'Extintor 2'),
    obj('prd-ext-3', 'fire-extinguisher', 'safety', 3400, 900, 70, 70, { agent: 'co2' }, 'Extintor 3 (painéis)'),
    obj('prd-ext-4', 'fire-extinguisher', 'safety', 2700, 2000, 70, 70, { agent: 'abc' }, 'Extintor 4'),
    obj('prd-ext-5', 'fire-extinguisher', 'safety', 1020, 2200, 70, 70, { agent: 'abc' }, 'Extintor 5'),
    obj('prd-hydrant', 'fire-hydrant', 'safety', 3700, 560, 90, 30, {}, 'Hidrante'),
    obj('prd-exit-sign', 'emergency-exit', 'safety', 1450, 2740, 60, 20, {}, 'Saída'),
    obj('prd-light-1', 'emergency-light', 'safety', 1450, 700, 40, 15),
    obj('prd-light-2', 'emergency-light', 'safety', 1450, 2400, 40, 15),
    obj('prd-eyewash', 'eyewash', 'safety', 3400, 1500, 70, 70, {}, 'Lava-olhos'),
  ]
  return objects.map((o, i) => ({ ...o, zIndex: i }))
}

export function buildProductionDemoFlow(): { flowNodes: FlowNode[]; flowConnections: FlowConnection[] } {
  const flowNodes: FlowNode[] = [
    { id: 'prd-n-recv', type: 'receiving', name: 'Recebimento MP', x: 40, y: 80, linkedObjectId: 'prd-area-receiving', capacity: 20, capacityUnit: 'pallets/h' },
    { id: 'prd-n-store', type: 'storage', name: 'Armazém MP', x: 240, y: 80, linkedObjectId: 'prd-rack-2', capacity: 96, capacityUnit: 'posições' },
    { id: 'prd-n-kanban', type: 'staging', name: 'Supermercado', x: 440, y: 80, linkedObjectId: 'prd-kanban-1', capacity: 60, capacityUnit: 'caixas/h' },
    { id: 'prd-n-cnc', type: 'custom', name: 'Usinagem (CNC)', x: 640, y: 80, linkedObjectId: 'prd-cnc-1', capacity: 60, capacityUnit: 'caixas/h', processTime: 120, processTimeUnit: 's' },
    { id: 'prd-n-press', type: 'custom', name: 'Estampagem', x: 640, y: 220, linkedObjectId: 'prd-press', capacity: 120, capacityUnit: 'caixas/h', processTime: 30, processTimeUnit: 's' },
    { id: 'prd-n-line', type: 'custom', name: 'Montagem L1', x: 840, y: 150, linkedObjectId: 'prd-line', capacity: 120, capacityUnit: 'caixas/h', processTime: 45, processTimeUnit: 's' },
    { id: 'prd-n-robot', type: 'custom', name: 'Solda robotizada', x: 1040, y: 150, linkedObjectId: 'prd-robot', capacity: 120, capacityUnit: 'caixas/h', processTime: 60, processTimeUnit: 's' },
    { id: 'prd-n-qa', type: 'inspection', name: 'Inspeção', x: 1240, y: 150, linkedObjectId: 'prd-area-qa', capacity: 120, capacityUnit: 'caixas/h' },
    { id: 'prd-n-pack', type: 'custom', name: 'Embalagem', x: 1440, y: 150, linkedObjectId: 'prd-wrap', capacity: 40, capacityUnit: 'pallets/h', processTime: 90, processTimeUnit: 's' },
    { id: 'prd-n-fg', type: 'staging', name: 'Produto acabado', x: 1640, y: 150, linkedObjectId: 'prd-area-finished', capacity: 20, capacityUnit: 'pallets' },
    { id: 'prd-n-ship', type: 'shipping', name: 'Expedição', x: 1840, y: 150, linkedObjectId: 'prd-area-shipping', capacity: 15, capacityUnit: 'pallets/h' },
  ]
  const c = (id: string, from: string, to: string, flowType: FlowConnection['flowType'], label?: string): FlowConnection => ({
    id,
    fromNodeId: from,
    toNodeId: to,
    flowType,
    ...(label ? { label } : {}),
  })
  const flowConnections: FlowConnection[] = [
    c('prd-c-1', 'prd-n-recv', 'prd-n-store', 'forklift'),
    c('prd-c-2', 'prd-n-store', 'prd-n-kanban', 'forklift', 'Reposição do supermercado'),
    c('prd-c-3', 'prd-n-kanban', 'prd-n-cnc', 'material', 'AGV'),
    c('prd-c-4', 'prd-n-kanban', 'prd-n-press', 'material', 'AGV'),
    c('prd-c-5', 'prd-n-cnc', 'prd-n-line', 'material'),
    c('prd-c-6', 'prd-n-press', 'prd-n-line', 'material'),
    c('prd-c-7', 'prd-n-line', 'prd-n-robot', 'material'),
    c('prd-c-8', 'prd-n-robot', 'prd-n-qa', 'material'),
    c('prd-c-9', 'prd-n-qa', 'prd-n-pack', 'people'),
    c('prd-c-10', 'prd-n-pack', 'prd-n-fg', 'pallet'),
    c('prd-c-11', 'prd-n-fg', 'prd-n-ship', 'forklift'),
  ]
  return { flowNodes, flowConnections }
}
