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

/** Split a phrase so its last word can be glued to the sticker with a non-breaking space. */
function glueLastWord(phrase) {
  const words = String(phrase || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { lead: '', last: '' }
  const last = words.pop()
  return { lead: words.length ? `${words.join(' ')} ` : '', last }
}

module.exports = { inlineCutoutMetrics, glueLastWord, STICKER_TILTS }
