import { describe, expect, it } from 'vitest'
import { buildPlanSheet, niceScaleMeters } from './printPlan'

describe('printPlan', () => {
  it('picks round scale lengths', () => {
    expect(niceScaleMeters(100)).toBe(20)
    expect(niceScaleMeters(40)).toBe(10)
    expect(niceScaleMeters(12)).toBe(2)
  })
  it('builds a sheet with title block and escaped name', () => {
    const html = buildPlanSheet(
      { dataUrl: 'data:image/png;base64,x', widthPx: 1000, heightPx: 500, pxPerMeter: 10 },
      { layoutName: 'CD <Sul>', objects: [], flowNodes: [], flowConnections: [], envWidthM: 100, envHeightM: 50 },
    )
    expect(html).toContain('CD &lt;Sul&gt;')
    expect(html).toContain('ARGUS.LLP')
    expect(html).toContain('20 m')
  })
})
