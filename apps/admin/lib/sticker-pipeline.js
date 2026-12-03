/**
 * Sticker pipeline (BRAND.md §6, "Processing (on upload)").
 *
 * Turns a real photo of one object (plain contrasting backdrop, or an already
 * transparent PNG/WebP) into a cut-out sticker:
 *
 *   1. Remove the backdrop: region-grow it in from the image edges with a small
 *      colour tolerance (or use the existing alpha when the photo has one).
 *   2. Keep the largest object; fill small enclosed holes; smooth the outline.
 *   3. Fit the object, as it is, to 600px on the long side with a 4px clear
 *      margin, and encode it as WebP with alpha. No white edge and no shadow.
 *
 * Stickers uploaded before December 2026 had a warm-white edge and a shadow baked
 * in; peelStickerEdge() trims those off (scripts/peel-sticker-edges.js).
 *
 * Plain CommonJS so the admin server action and `scripts/make-cutout.js` share
 * one implementation. Pixel work happens in JS on raw buffers (sharp applies its
 * pipeline operations in a fixed order, so chaining blur/threshold steps is not
 * reliable); sharp only decodes, resizes, blurs single channels and encodes.
 */

'use strict'

const OUTPUT_LONG_SIDE = 600
const WORK_LONG_SIDE = 1400
const MARGIN = 4
// The warm-white edge older stickers had baked in: a band about 24px wide at 600px.
const OLD_EDGE_RGB = [0xff, 0xfd, 0xfa]
const PEEL_DEPTH = 25
// How close to the edge's warm white a pixel must be to count as edge (lossy WebP
// keeps it within about 2 levels; an object's own pale pixels sit 20+ away).
const PEEL_WHITE = 8

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_INPUT_BYTES = 15 * 1024 * 1024
// A small file can decode to a huge bitmap (decompression bomb). 40 megapixels
// is well above any phone photo and bounded at about 160 MB of RGBA (B-3).
const MAX_INPUT_PIXELS = 40_000_000
const SHARP_INPUT_OPTIONS = { limitInputPixels: MAX_INPUT_PIXELS }

class StickerError extends Error {}

function loadSharp() {
  try {
    return require('sharp')
  } catch {
    throw new StickerError('Image processing is unavailable: the "sharp" package is not installed.')
  }
}

// ─── Mask helpers ────────────────────────────────────────────────────────────

/** Squared colour distance between pixel i and an [r,g,b] triple. */
function dist2(px, i, r, g, b) {
  const dr = px[i * 4] - r
  const dg = px[i * 4 + 1] - g
  const db = px[i * 4 + 2] - b
  return dr * dr + dg * dg + db * db
}

function medianBorderColour(px, w, h) {
  const rs = []
  const gs = []
  const bs = []
  const push = (i) => {
    rs.push(px[i * 4])
    gs.push(px[i * 4 + 1])
    bs.push(px[i * 4 + 2])
  }
  for (let x = 0; x < w; x++) {
    push(x)
    push((h - 1) * w + x)
  }
  for (let y = 1; y < h - 1; y++) {
    push(y * w)
    push(y * w + w - 1)
  }
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1]
  return [med(rs), med(gs), med(bs)]
}

/**
 * Region-grow the backdrop from the image edges. A pixel joins the backdrop
 * when it is close to the backdrop colour overall and close to the neighbour it
 * was reached from, which follows soft gradients and vignetting without
 * leaking into an object of a similar colour.
 * Returns a Uint8Array mask: 1 = object, 0 = backdrop.
 */
function growBackdrop(px, w, h) {
  const n = w * h
  const [br, bgc, bb] = medianBorderColour(px, w, h)
  const GLOBAL = 64 * 64 // squared tolerance to the backdrop colour
  const SEED = 72 * 72
  const LOCAL = 14 * 14 // squared tolerance between neighbours
  const backdrop = new Uint8Array(n)
  const queue = new Int32Array(n)
  let head = 0
  let tail = 0
  const seed = (i) => {
    if (!backdrop[i] && dist2(px, i, br, bgc, bb) < SEED) {
      backdrop[i] = 1
      queue[tail++] = i
    }
  }
  for (let x = 0; x < w; x++) {
    seed(x)
    seed((h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    seed(y * w)
    seed(y * w + w - 1)
  }
  while (head < tail) {
    const i = queue[head++]
    const x = i % w
    const y = (i - x) / w
    const r = px[i * 4]
    const g = px[i * 4 + 1]
    const b = px[i * 4 + 2]
    const visit = (j) => {
      if (backdrop[j]) return
      if (dist2(px, j, r, g, b) > LOCAL) return
      if (dist2(px, j, br, bgc, bb) > GLOBAL) return
      backdrop[j] = 1
      queue[tail++] = j
    }
    if (x > 0) visit(i - 1)
    if (x < w - 1) visit(i + 1)
    if (y > 0) visit(i - w)
    if (y < h - 1) visit(i + w)
  }
  const mask = new Uint8Array(n)
  for (let i = 0; i < n; i++) mask[i] = backdrop[i] ? 0 : 1
  return mask
}

/** Label 4-connected components where mask[i] === value. */
function components(mask, w, h, value) {
  const n = w * h
  const labels = new Int32Array(n).fill(-1)
  const sizes = []
  const touchesBorder = []
  const stack = new Int32Array(n)
  for (let start = 0; start < n; start++) {
    if (mask[start] !== value || labels[start] !== -1) continue
    const id = sizes.length
    let size = 0
    let border = false
    let top = 0
    stack[top++] = start
    labels[start] = id
    while (top > 0) {
      const i = stack[--top]
      size++
      const x = i % w
      const y = (i - x) / w
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) border = true
      const push = (j) => {
        if (mask[j] === value && labels[j] === -1) {
          labels[j] = id
          stack[top++] = j
        }
      }
      if (x > 0) push(i - 1)
      if (x < w - 1) push(i + 1)
      if (y > 0) push(i - w)
      if (y < h - 1) push(i + w)
    }
    sizes.push(size)
    touchesBorder.push(border)
  }
  return { labels, sizes, touchesBorder }
}

/** Keep the largest object, then fill enclosed holes smaller than 3% of it. */
function largestObjectClosed(mask, w, h) {
  const fg = components(mask, w, h, 1)
  if (fg.sizes.length === 0) return { mask: new Uint8Array(w * h), area: 0 }
  let best = 0
  for (let k = 1; k < fg.sizes.length; k++) if (fg.sizes[k] > fg.sizes[best]) best = k
  const out = new Uint8Array(w * h)
  for (let i = 0; i < out.length; i++) out[i] = fg.labels[i] === best ? 1 : 0
  const area = fg.sizes[best]
  const bg = components(out, w, h, 0)
  const maxHole = area * 0.03
  for (let i = 0; i < out.length; i++) {
    const l = bg.labels[i]
    if (l !== -1 && !bg.touchesBorder[l] && bg.sizes[l] <= maxHole) out[i] = 1
  }
  let filled = 0
  for (let i = 0; i < out.length; i++) filled += out[i]
  return { mask: out, area: filled }
}

/**
 * Enclosed gaps the edge-grow can't reach (a mug handle, the space inside a
 * ring) show the backdrop colour. Punch them out when they are large enough to
 * be a real gap rather than a pale detail. Returns how many pixels it removed.
 */
function punchEnclosedBackdrop(px, mask, w, h, area) {
  const [br, bgc, bb] = medianBorderColour(px, w, h)
  const TIGHT = 36 * 36
  const cand = new Uint8Array(w * h)
  for (let i = 0; i < cand.length; i++) cand[i] = mask[i] && dist2(px, i, br, bgc, bb) < TIGHT ? 1 : 0
  const c = components(cand, w, h, 1)
  const minGap = area * 0.02
  let removed = 0
  for (let i = 0; i < cand.length; i++) {
    const l = c.labels[i]
    if (l !== -1 && c.sizes[l] >= minGap) {
      mask[i] = 0
      removed++
    }
  }
  return removed
}

/** 1-D squared Euclidean distance transform (Felzenszwalb & Huttenlocher). */
function edt1d(f, n, d, v, z) {
  let k = 0
  v[0] = 0
  z[0] = -Infinity
  z[1] = Infinity
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    while (s <= z[k]) {
      k--
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    }
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = Infinity
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
  }
}

/** Distance (px) from every pixel to the nearest pixel with inside[i] = 1. */
function distanceToShape(inside, w, h) {
  const INF = 1e20
  const grid = new Float64Array(w * h)
  for (let i = 0; i < grid.length; i++) grid[i] = inside[i] ? 0 : INF
  const m = Math.max(w, h)
  const f = new Float64Array(m)
  const d = new Float64Array(m)
  const v = new Int32Array(m)
  const z = new Float64Array(m + 1)
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
    edt1d(f, h, d, v, z)
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x]
    edt1d(f, w, d, v, z)
    for (let x = 0; x < w; x++) grid[y * w + x] = Math.sqrt(d[x])
  }
  return grid
}

/**
 * Fit a cut-out (straight RGBA) to 600px on its long side inside a 4px clear margin,
 * and encode it as WebP with alpha.
 */
async function encodeSticker(rgba, w, h) {
  const sharp = loadSharp()
  const inner = OUTPUT_LONG_SIDE - 2 * MARGIN
  const scale = inner / Math.max(w, h)
  const ow = Math.max(1, Math.round(w * scale))
  const oh = Math.max(1, Math.round(h * scale))
  // Resize premultiplied, so the colour under clear pixels (the old backdrop) can't
  // tint the outline. Told the input is premultiplied, sharp hands back straight alpha.
  const pre = Buffer.alloc(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const a = rgba[i * 4 + 3] / 255
    pre[i * 4] = Math.round(rgba[i * 4] * a)
    pre[i * 4 + 1] = Math.round(rgba[i * 4 + 1] * a)
    pre[i * 4 + 2] = Math.round(rgba[i * 4 + 2] * a)
    pre[i * 4 + 3] = rgba[i * 4 + 3]
  }
  const sized = await sharp(pre, { raw: { width: w, height: h, channels: 4, premultiplied: true } })
    .resize(ow, oh, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer()
  const result = await sharp(sized, { raw: { width: ow, height: oh, channels: 4 } })
    .extend({ top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 100, effort: 5 })
    .toBuffer({ resolveWithObject: true })
  return { buffer: result.data, width: result.info.width, height: result.info.height }
}

/**
 * Trim the warm-white edge and shadow off a sticker made before December 2026.
 * The edge was a band about 24px wide all round the object, so everything less than
 * PEEL_DEPTH px in from the outline goes (small notches the band filled stay filled).
 * Returns null, changing nothing, when the sticker doesn't have that edge: the band
 * isn't mostly warm white, or there's no dark shadow just outside it.
 *
 * @param {Buffer} input  A sticker WebP/PNG.
 * @returns {Promise<{ buffer: Buffer, width: number, height: number } | null>}
 */
async function peelStickerEdge(input) {
  const sharp = loadSharp()
  const { data: px, info } = await sharp(input, SHARP_INPUT_OPTIONS)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const w = info.width
  const h = info.height
  const n = w * h
  const outside = new Uint8Array(n)
  for (let i = 0; i < n; i++) outside[i] = px[i * 4 + 3] < 128 ? 1 : 0
  // For a solid pixel: how far in from the outline it sits.
  const depth = distanceToShape(outside, w, h)

  let band = 0
  let white = 0
  let rim = 0
  let dark = 0
  for (let i = 0; i < n; i++) {
    const a = px[i * 4 + 3]
    if (!outside[i] && depth[i] >= 3 && depth[i] <= 18) {
      band++
      if (dist2(px, i, OLD_EDGE_RGB[0], OLD_EDGE_RGB[1], OLD_EDGE_RGB[2]) <= 24 * 24) white++
    } else if (a > 4 && a < 100) {
      rim++
      if (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2] < 3 * 90) dark++
    }
  }
  if (band === 0 || white / band < 0.9 || rim === 0 || dark / rim < 0.5) return null

  // What goes: the outside, the band, and any edge white joined to them. The band
  // also filled small notches (between ice cubes, inside a handle) deeper than the
  // band; flooding in from outside through pixels of the edge's exact warm white
  // reaches those. The object's own whites are rarely that exact colour.
  const removed = new Uint8Array(n)
  const queue = new Int32Array(n)
  let head = 0
  let tail = 0
  for (let i = 0; i < n; i++) {
    if (outside[i] || depth[i] <= PEEL_DEPTH) {
      removed[i] = 1
      queue[tail++] = i
    }
  }
  while (head < tail) {
    const i = queue[head++]
    const x = i % w
    const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]
    for (const j of next) {
      if (j < 0 || j >= n || removed[j]) continue
      if (dist2(px, j, OLD_EDGE_RGB[0], OLD_EDGE_RGB[1], OLD_EDGE_RGB[2]) > PEEL_WHITE * PEEL_WHITE) continue
      removed[j] = 1
      queue[tail++] = j
    }
  }
  // Keep what lies more than 1.5px from anything removed: that drops the pixels
  // blended between the edge and the object, and softens the new outline.
  const clear = distanceToShape(removed, w, h)

  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  const alpha = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    if (removed[i]) continue
    const k = clear[i] - 1.5
    if (k <= 0) continue
    alpha[i] = Math.round(Math.min(1, k) * px[i * 4 + 3])
    const x = i % w
    const y = (i - x) / w
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  if (maxX < 0) return null

  const cw = maxX - minX + 1
  const ch = maxY - minY + 1
  const crop = Buffer.alloc(cw * ch * 4)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const s = (minY + y) * w + (minX + x)
      const t = (y * cw + x) * 4
      crop[t] = px[s * 4]
      crop[t + 1] = px[s * 4 + 1]
      crop[t + 2] = px[s * 4 + 2]
      crop[t + 3] = alpha[s]
    }
  }
  return encodeSticker(crop, cw, ch)
}

// ─── Pipeline ────────────────────────────────────────────────────────────────

/**
 * @param {Buffer} input  PNG, JPEG or WebP bytes.
 * @returns {Promise<{ buffer: Buffer, width: number, height: number, warnings: string[] }>}
 */
async function processSticker(input) {
  const sharp = loadSharp()
  const warnings = []
  if (!input || input.length === 0) throw new StickerError('The file is empty.')
  if (input.length > MAX_INPUT_BYTES) throw new StickerError('That photo is over 15 MB. Export a smaller copy.')

  let meta
  try {
    meta = await sharp(input, SHARP_INPUT_OPTIONS).metadata()
  } catch {
    throw new StickerError('That file is not an image we can read. Use a PNG, JPEG or WebP photo.')
  }
  if (!['png', 'jpeg', 'webp'].includes(meta.format)) {
    throw new StickerError('Use a PNG, JPEG or WebP photo.')
  }
  const longSide = Math.max(meta.width || 0, meta.height || 0)
  if (longSide < 400) throw new StickerError('That photo is too small. Use one at least 1500px on the long side.')
  if (longSide < 1500) warnings.push(`The photo is ${longSide}px on its long side; 1500px or more gives a crisper sticker.`)

  // 1. Decode at a working size (EXIF-rotated), as straight RGBA.
  const work = await sharp(input, SHARP_INPUT_OPTIONS)
    .rotate()
    .resize({ width: WORK_LONG_SIDE, height: WORK_LONG_SIDE, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const w = work.info.width
  const h = work.info.height
  const px = work.data
  const n = w * h

  // Does the photo already carry transparency? Count clear pixels on the border.
  let clearBorder = 0
  let borderCount = 0
  const countBorder = (i) => {
    borderCount++
    if (px[i * 4 + 3] < 16) clearBorder++
  }
  for (let x = 0; x < w; x++) {
    countBorder(x)
    countBorder((h - 1) * w + x)
  }
  for (let y = 1; y < h - 1; y++) {
    countBorder(y * w)
    countBorder(y * w + w - 1)
  }
  const transparentInput = meta.hasAlpha && clearBorder / borderCount > 0.5

  let raw
  if (transparentInput) {
    raw = new Uint8Array(n)
    for (let i = 0; i < n; i++) raw[i] = px[i * 4 + 3] >= 128 ? 1 : 0
  } else {
    raw = growBackdrop(px, w, h)
  }

  // 2. Largest object, holes closed.
  const { mask, area: closedArea } = largestObjectClosed(raw, w, h)
  let area = closedArea
  if (!transparentInput && area > 0) area -= punchEnclosedBackdrop(px, mask, w, h, area)
  const coverage = area / n
  if (coverage < 0.02) {
    throw new StickerError(
      "Couldn't find an object. Photograph it larger in the frame, on a plain contrasting backdrop."
    )
  }
  if (coverage > 0.96) {
    throw new StickerError(
      "Couldn't find a plain backdrop. Shoot the object on a plain contrasting surface, or upload a transparent PNG."
    )
  }

  // Smooth the outline a little: blur the hard mask and threshold at half.
  const smooth = await sharp(Buffer.from(mask.map((m) => (m ? 255 : 0))), { raw: { width: w, height: h, channels: 1 } })
    .blur(1.2)
    .extractChannel(0)
    .raw()
    .toBuffer()

  // Object alpha: smoothed mask, multiplied by any existing alpha.
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  const objAlpha = new Uint8Array(n)
  for (let i = 0; i < n; i++) objAlpha[i] = smooth[i] >= 128 ? (transparentInput ? px[i * 4 + 3] : 255) : 0
  // Cut from a photo, the outline pixels are part backdrop (a blue table tints the
  // object's rim blue), so drop one pixel all round. A transparent upload's own
  // alpha is already clean.
  if (!transparentInput) {
    const rim = []
    for (let i = 0; i < n; i++) {
      if (!objAlpha[i]) continue
      const x = i % w
      if (x === 0 || x === w - 1 || i < w || i >= n - w || !objAlpha[i - 1] || !objAlpha[i + 1] || !objAlpha[i - w] || !objAlpha[i + w]) {
        rim.push(i)
      }
    }
    for (const i of rim) objAlpha[i] = 0
  }
  for (let i = 0; i < n; i++) {
    const a = objAlpha[i]
    if (a > 0) {
      const x = i % w
      const y = (i - x) / w
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) throw new StickerError("Couldn't find an object in that photo.")

  // Crop the object (RGBA with the new alpha) to its bounding box.
  const cw = maxX - minX + 1
  const ch = maxY - minY + 1
  const crop = Buffer.alloc(cw * ch * 4)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const s = (minY + y) * w + (minX + x)
      const t = (y * cw + x) * 4
      crop[t] = px[s * 4]
      crop[t + 1] = px[s * 4 + 1]
      crop[t + 2] = px[s * 4 + 2]
      crop[t + 3] = objAlpha[s]
    }
  }

  // 3. Fit the object to 600px on its long side and encode it as it is: no edge, no shadow.
  const result = await encodeSticker(crop, cw, ch)
  return { ...result, warnings }
}

module.exports = {
  processSticker,
  peelStickerEdge,
  StickerError,
  ACCEPTED_TYPES,
  MAX_INPUT_BYTES,
  MAX_INPUT_PIXELS,
  SHARP_INPUT_OPTIONS,
  OUTPUT_LONG_SIDE,
}
