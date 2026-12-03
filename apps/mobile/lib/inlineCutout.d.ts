export type InlineCutoutMetrics = {
  slotWidth: number
  slotHeight: number
  image: number
  top: number
  gap: number
}

export function inlineCutoutMetrics(opts: { fontSize: number; lineHeight: number; scale?: number }): InlineCutoutMetrics
export function glueLastWord(phrase: string): { lead: string; last: string }
export const STICKER_TILTS: readonly [number, number]
export function cutoutScale(fontScale: number): number
export function showCutout(uri: string | null | undefined, failedUri: string | null): boolean
