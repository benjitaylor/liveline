import { describe, it, expect } from 'vitest'
import { frameChanged, sameConfig, REDRAW_EPS_PX, type FrameStamp } from '../frameGate'

const cfg = {}
const points: unknown[] = []

const base = (): FrameStamp => ({
  cfg, w: 300, h: 100, dpr: 2, chartW: 280, chartH: 60,
  leftEdge: 1000, span: 60, minVal: 0, maxVal: 100, smoothValue: 50,
  points, pointsLen: 10, lastT: 1059, lastV: 50,
  visibleLen: 10, visibleFirstT: 940,
  pulseOn: false, reveal: 1, pause: 0, loadingAlpha: 0, scrub: 0,
})

describe('frameChanged', () => {
  it('draws when nothing has been drawn yet', () => {
    expect(frameChanged(null, base())).toBe(true)
  })

  it('skips an identical frame', () => {
    expect(frameChanged(base(), base())).toBe(false)
  })

  it('skips a slide smaller than the threshold', () => {
    const cur = base()
    // device px moved = secs * (chartW / span) * dpr
    cur.leftEdge += (REDRAW_EPS_PX * 0.5) / ((cur.chartW / cur.span) * cur.dpr)
    expect(frameChanged(base(), cur)).toBe(false)
  })

  it('draws once the slide reaches the threshold', () => {
    const cur = base()
    cur.leftEdge += (REDRAW_EPS_PX * 1.01) / ((cur.chartW / cur.span) * cur.dpr)
    expect(frameChanged(base(), cur)).toBe(true)
  })

  it('draws when the value moves by a visible amount, not by a sliver', () => {
    const sliver = base()
    sliver.smoothValue += 0.01
    expect(frameChanged(base(), sliver)).toBe(false)
    const visible = base()
    visible.smoothValue += 1
    expect(frameChanged(base(), visible)).toBe(true)
  })

  it('draws when the range moves, the data changes, or the size changes', () => {
    const a = base(); a.maxVal = 120
    expect(frameChanged(base(), a)).toBe(true)
    const b = base(); b.lastV = 51
    expect(frameChanged(base(), b)).toBe(true)
    const c = base(); c.pointsLen = 11
    expect(frameChanged(base(), c)).toBe(true)
    const d = base(); d.w = 301
    expect(frameChanged(base(), d)).toBe(true)
  })

  it('draws while the pulse is on, and once after it ends to erase the ring', () => {
    const on = base(); on.pulseOn = true
    expect(frameChanged(base(), on)).toBe(true)
    expect(frameChanged(on, base())).toBe(true)
  })

  it('draws when an eased value is still moving', () => {
    const a = base(); a.scrub = 0.4
    expect(frameChanged(base(), a)).toBe(true)
    const b = base(); b.reveal = 0.9
    expect(frameChanged(base(), b)).toBe(true)
    const c = base(); c.pause = 0.5
    expect(frameChanged(base(), c)).toBe(true)
  })
})

describe('sameConfig', () => {
  it('compares shallowly', () => {
    const fn = () => 1
    expect(sameConfig({ a: 1, fn }, { a: 1, fn })).toBe(true)
    expect(sameConfig({ a: 1, fn }, { a: 1, fn: () => 1 })).toBe(false)
    expect(sameConfig({ a: 1 }, { a: 1, b: 2 })).toBe(false)
  })

  it('compares padding by value, since the component rebuilds it every render', () => {
    const p = () => ({ top: 12, right: 80, bottom: 28, left: 12 })
    expect(sameConfig({ padding: p() }, { padding: p() })).toBe(true)
    expect(sameConfig({ padding: p() }, { padding: { ...p(), top: 4 } })).toBe(false)
  })
})
