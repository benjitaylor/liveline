import { describe, expect, it } from 'vitest'
import { timeAxisTicks } from '../timeAxis'

describe('time axis alignment', () => {
  it.each([0, 330, 345, -300])('aligns local ticks at offset %i minutes', minutes => {
    for (const interval of [1800, 7200, 86400]) {
      const ticks = timeAxisTicks(0, 172800, interval, true, () => minutes * 60)
      expect(ticks.size).toBeGreaterThan(0)
      for (const key of ticks) expect(Math.abs((key / 100 + minutes * 60) % interval)).toBe(0)
    }
  })

  it('leaves UTC ticks independent of the client offset', () => {
    expect([...timeAxisTicks(1, 7200, 3600, false, () => 19800)]).toEqual([360000, 720000])
  })

  it.each([[5, 4, 23], [4, 5, 25]])('tracks local midnight across a clock change from UTC-%i', (before, after, hours) => {
    const start = before * 3600
    const ticks = timeAxisTicks(start, start + 26 * 3600, 86400, true,
      t => -(t < start + 7200 ? before : after) * 3600)
    expect([...ticks]).toEqual([start * 100, (start + hours * 3600) * 100])
  })
})

it('keeps every ten-minute tick during the repeated hour', () => {
  const start = Date.UTC(2026, 10, 1, 5, 0) / 1000
  const ticks = timeAxisTicks(start, start + 7200, 600, true,
    t => (t < start + 3600 ? -4 : -5) * 3600)
  expect([...ticks]).toEqual(Array.from({ length: 13 }, (_, i) => (start + 600 * i) * 100))
})
