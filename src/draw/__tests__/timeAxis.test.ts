import { describe, it, expect } from 'vitest'
import { drawTimeAxis, type TimeAxisState } from '../timeAxis'
import { textWidth } from '../../canvas/text'
import type { ChartLayout, LivelinePalette } from '../../types'

/** A recording stand-in for CanvasRenderingContext2D. */
function fakeCtx() {
  const calls: string[] = []
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get(t, k: string) {
      if (k in t) return t[k]
      return (...args: unknown[]) => {
        calls.push(k)
        return k === 'measureText' ? { width: String(args[0]).length * 6 } : undefined
      }
    },
    set(t, k: string, v) {
      calls.push(`set:${k}`)
      t[k] = v
      return true
    },
  })
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls }
}

const palette = { gridLine: '#333', timeLabel: '#999', labelFont: '11px monospace' } as LivelinePalette
const layout = (): ChartLayout => ({
  w: 300, h: 100, pad: { top: 12, right: 12, bottom: 28, left: 12 }, chartW: 276, chartH: 60,
  leftEdge: 1000, rightEdge: 1030, minVal: 0, maxVal: 1, valRange: 1,
  toX: (t) => 12 + ((t - 1000) / 30) * 276, toY: (v) => v,
})
const state = (): TimeAxisState => ({ labels: new Map() })

describe('drawTimeAxis', () => {
  it('makes no font or text calls when the labels are empty', () => {
    const { ctx, calls } = fakeCtx()
    const s = state()
    for (let i = 0; i < 20; i++) drawTimeAxis(ctx, layout(), palette, 30, 30, () => '', s, 16)
    expect(calls.some(c => /font|Text|textAlign/.test(c))).toBe(false)
    expect(calls).toContain('stroke') // the axis line and ticks still draw
  })

  it('sets the font once and draws text for non-empty labels', () => {
    const { ctx, calls } = fakeCtx()
    const s = state()
    for (let i = 0; i < 30; i++) drawTimeAxis(ctx, layout(), palette, 30, 30, (t) => `t${Math.round(t)}`, s, 16)
    expect(calls).toContain('fillText')
    expect(calls.filter(c => c === 'set:font').length).toBeGreaterThan(0)
  })

  it('reports whether labels are still fading', () => {
    const { ctx } = fakeCtx()
    const s = state()
    const first = drawTimeAxis(ctx, layout(), palette, 30, 30, (t) => `${t}`, s, 16)
    expect(first).toBe(true)
    let last = true
    for (let i = 0; i < 400 && last; i++) last = drawTimeAxis(ctx, layout(), palette, 30, 30, (t) => `${t}`, s, 16)
    expect(last).toBe(false)
  })
})

describe('textWidth', () => {
  it('measures each (font, text) pair once', () => {
    const { ctx, calls } = fakeCtx()
    const a = textWidth(ctx, '11px monospace', 'hello')
    const b = textWidth(ctx, '11px monospace', 'hello')
    textWidth(ctx, '12px monospace', 'hello')
    expect(a).toBe(b)
    expect(calls.filter(c => c === 'measureText').length).toBe(2)
  })
})
