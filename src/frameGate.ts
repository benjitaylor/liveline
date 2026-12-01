/**
 * Decides whether a frame would look different from the last one drawn.
 *
 * Between readings a live chart mostly slides left by a fraction of a pixel per
 * frame. Frames that move nothing by at least REDRAW_EPS_PX device pixels are
 * skipped, so the canvas is only redrawn when the picture would visibly change.
 * Everything is compared against the last frame that was actually drawn, so the
 * skipped drift never accumulates past the threshold.
 */

/** Smallest movement, in device pixels, that is worth redrawing. */
export const REDRAW_EPS_PX = 0.25

/** Everything the single-series line frame is drawn from, besides animations that force a redraw. */
export interface FrameStamp {
  cfg: object
  w: number
  h: number
  dpr: number
  chartW: number
  chartH: number
  leftEdge: number
  span: number
  minVal: number
  maxVal: number
  smoothValue: number
  points: unknown
  pointsLen: number
  lastT: number
  lastV: number
  visibleLen: number
  visibleFirstT: number
  pulseOn: boolean
  reveal: number
  pause: number
  loadingAlpha: number
  scrub: number
}

/** Shallow compare of two engine configs, with padding compared by value (the component rebuilds it every render). */
export function sameConfig(a: object, b: object): boolean {
  if (a === b) return true
  const ra = a as Record<string, unknown>
  const rb = b as Record<string, unknown>
  const keys = Object.keys(ra)
  if (keys.length !== Object.keys(rb).length) return false
  for (const k of keys) {
    const x = ra[k]
    const y = rb[k]
    if (Object.is(x, y)) continue
    if (k === 'padding' && x && y) {
      const p = x as Record<string, number>
      const q = y as Record<string, number>
      if (p.top === q.top && p.right === q.right && p.bottom === q.bottom && p.left === q.left) continue
    }
    return false
  }
  return true
}

/** True when `cur` differs from the last drawn frame by enough to change the picture. */
export function frameChanged(prev: FrameStamp | null, cur: FrameStamp): boolean {
  if (!prev) return true
  if (prev.cfg !== cur.cfg && !sameConfig(prev.cfg, cur.cfg)) return true
  if (prev.w !== cur.w || prev.h !== cur.h || prev.dpr !== cur.dpr) return true
  if (prev.points !== cur.points || prev.pointsLen !== cur.pointsLen || prev.lastT !== cur.lastT || prev.lastV !== cur.lastV) return true
  if (prev.visibleLen !== cur.visibleLen || prev.visibleFirstT !== cur.visibleFirstT) return true
  // The pulse ring is drawn from the clock; one more frame is needed after it ends to erase it
  if (prev.pulseOn || cur.pulseOn) return true
  if (prev.reveal !== cur.reveal || prev.pause !== cur.pause || prev.loadingAlpha !== cur.loadingAlpha || prev.scrub !== cur.scrub) return true
  if (prev.span !== cur.span) return true

  // Sub-pixel drift: horizontal slide and vertical range / value easing, in device pixels
  const xPx = Math.abs(cur.leftEdge - prev.leftEdge) * (cur.chartW / cur.span) * cur.dpr
  if (xPx >= REDRAW_EPS_PX) return true
  const yPerUnit = (cur.chartH / ((cur.maxVal - cur.minVal) || 0.001)) * cur.dpr
  if (Math.abs(cur.minVal - prev.minVal) * yPerUnit >= REDRAW_EPS_PX) return true
  if (Math.abs(cur.maxVal - prev.maxVal) * yPerUnit >= REDRAW_EPS_PX) return true
  if (Math.abs(cur.smoothValue - prev.smoothValue) * yPerUnit >= REDRAW_EPS_PX) return true
  return false
}
