import { expect, it, vi } from 'vitest'
import { drawGrid, type GridState } from '../grid'
import type { ChartLayout, LivelinePalette } from '../../types'

function render(minVal: number, maxVal: number, state: GridState) {
  const valRange = maxVal - minVal
  const layout = {
    minVal, maxVal, valRange, w: 400, h: 300,
    pad: { left: 0, right: 0, top: 0, bottom: 0 },
    toY: (value: number) => (maxVal - value) * 300 / valRange,
  } as ChartLayout
  const ctx = {
    globalAlpha: 1, setLineDash: vi.fn(), save: vi.fn(), restore: vi.fn(),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fillText: vi.fn(),
  }
  drawGrid(ctx as unknown as CanvasRenderingContext2D, layout, {} as LivelinePalette, String, state, 16)
  return ctx.fillText.mock.calls.map(([label]) => Number(label))
}

it.each([[0.000118, 0.000142], [-0.000142, -0.000118], [1.085, 1.087], [0, 100]])(
  'keeps distinct tick values across %d to %d', (min, max) => {
    const state: GridState = { interval: 0, labels: new Map() }
    const labels = render(min, max, state)
    expect(new Set(labels).size).toBeGreaterThanOrEqual(3)
    expect(labels.every(value => value >= min && value <= max)).toBe(true)
    const size = state.labels.size
    render(min, max, state)
    expect(state.labels.size).toBe(size)
  },
)

it('maintains separate animation state when zoom changes the tick spacing', () => {
  const state: GridState = { interval: 0, labels: new Map() }
  render(0.000118, 0.000142, state)
  const firstInterval = state.interval
  const oldTicks = [...state.labels.keys()].filter(key => state.labels.get(key)! > 0.02)
  const zoomed = render(0.000129, 0.000131, state)
  expect(state.interval).toBeLessThan(firstInterval)
  expect(oldTicks.some(key => state.labels.has(key))).toBe(true)
  expect(zoomed.filter(value => !oldTicks.includes(value)).length).toBeGreaterThan(2)
  for (let i = 0; i < 60; i++) render(0.000129, 0.000131, state)
  expect([...state.labels.keys()].every(value => value >= 0.000129 && value <= 0.000131)).toBe(true)
})

it('skips a non-finite scale without hanging or corrupting prior labels', () => {
  const state: GridState = { interval: 1, labels: new Map([[1, 1]]) }
  expect(render(-Number.MAX_VALUE, Number.MAX_VALUE, state)).toEqual([])
  expect(render(0, Number.MIN_VALUE, state)).toEqual([])
  expect(state.labels).toEqual(new Map([[1, 1]]))
})

it('retains one animation key for the same anchor across interval changes', () => {
  const state: GridState = { interval: 0, labels: new Map() }
  render(0.4, 0.7, state)
  const initial = state.labels.get(0.6)!
  expect(initial).toBeGreaterThan(0)
  render(0, 0.8, state)
  expect([...state.labels.keys()].filter(t => Math.abs(t - 0.6) < 1e-12)).toEqual([0.6])
  expect(state.labels.get(0.6)).toBeGreaterThan(initial)
})
