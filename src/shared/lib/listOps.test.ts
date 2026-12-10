import { describe, expect, it } from 'vitest'
import { applyOps, diffList } from './listOps'

const a = { id: 'a', v: 1 }, b = { id: 'b', v: 1 }, c = { id: 'c', v: 1 }

describe('listOps', () => {
  it('junta alterações de duas pessoas sobre a mesma base', () => {
    const base = [a, b]
    const ana = diffList(base, [a, b, { id: 'x', v: 1 }])          // Ana coloca x
    const rafa = diffList(base, [{ id: 'a', v: 2 }])               // Rafa edita a e apaga b
    const server = applyOps(applyOps(base, ana), rafa)
    expect(server).toEqual([{ id: 'a', v: 2 }, { id: 'x', v: 1 }])
  })
  it('não apaga o que o outro acrescentou', () => {
    const base = [a]
    const server = applyOps(base, diffList(base, [a, c]))
    const stale = diffList(base, [{ id: 'a', v: 3 }])
    expect(applyOps(server, stale).map((x) => x.id)).toEqual(['a', 'c'])
  })
  it('sem mudança, nada a enviar', () => {
    const ops = diffList([a, b], [a, b])
    expect(ops.upsert).toEqual([])
    expect(ops.remove).toEqual([])
  })
})
