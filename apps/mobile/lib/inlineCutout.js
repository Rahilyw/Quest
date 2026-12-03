'use strict'

/**
 * Geometry for a quest sticker that sits inside the This week sentence like a word.
 *
 * The slot is an inline View as tall as the cap height, so every platform sets it on the text
 * baseline. The sticker image is absolutely positioned inside it, one line tall and centred on
 * the cap height, so it fills its own line box and can never reach the lines above or below.
 * The slot is the image plus a gap either side, so it never covers a neighbouring letter.
 * Plain CJS so node tests can require it.
 */

const CAP_HEIGHT = 0.72
const GAP = 6
const STICKER_TILTS = [-6, 6]

function inlineCutoutMetrics({ fontSize, lineHeight, scale = 1 }) {
  const image = Math.round(lineHeight * scale)
  const gap = Math.round(GAP * scale)
  const slotHeight = Math.round(fontSize * scale * CAP_HEIGHT)
  return {
    slotWidth: image + 2 * gap,
    slotHeight,
    image,
    top: Math.round((slotHeight - image) / 2),
    gap,
  }
}

const MAX_SCALE = 1.3

/**
 * The scale the sentence is drawn at: the system text size, smaller or larger, capped at 1.3
 * (the sentence's maxFontSizeMultiplier). No floor: with small system text the line shrinks,
 * so the sticker must shrink with it or it would spill into the lines above and below.
 */
function cutoutScale(fontScale) {
  if (!Number.isFinite(fontScale) || fontScale <= 0) return 1
  return Math.min(fontScale, MAX_SCALE)
}

/** A cutout that failed to load stays hidden only for that URL; a new URL gets a fresh try. */
function showCutout(uri, failedUri) {
  return Boolean(uri) && uri !== failedUri
}

/** Split a phrase so its last word can be glued to the sticker with a non-breaking space. */
function glueLastWord(phrase) {
  // Ordinary whitespace only: a non-breaking space the author wrote ("5 km") stays glued.
  const words = String(phrase || '').trim().split(/[ \t\r\n]+/).filter(Boolean)
  if (words.length === 0) return { lead: '', last: '' }
  const last = words.pop()
  return { lead: words.length ? `${words.join(' ')} ` : '', last }
}

module.exports = { inlineCutoutMetrics, glueLastWord, STICKER_TILTS, cutoutScale, showCutout }
