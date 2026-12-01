const widths = new Map<string, number>()
const MAX_ENTRIES = 500
let watching = false

/**
 * Width of `text` in `font`, measured once per (font, text) pair.
 * Setting `ctx.font` and calling `measureText` make the browser flush pending
 * style, so repeated labels should not pay for it every frame. `ctx.font` is
 * only assigned on a cache miss.
 */
export function textWidth(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  if (!watching && typeof document !== 'undefined' && document.fonts) {
    watching = true
    // A web font arriving changes widths — drop what was measured with the fallback
    document.fonts.addEventListener?.('loadingdone', () => widths.clear())
  }
  const key = font + '|' + text
  let w = widths.get(key)
  if (w === undefined) {
    ctx.font = font
    w = ctx.measureText(text).width
    if (widths.size >= MAX_ENTRIES) widths.clear()
    widths.set(key, w)
  }
  return w
}
