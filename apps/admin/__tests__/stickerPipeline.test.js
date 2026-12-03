'use strict'

/**
 * Sticker pipeline: an upload keeps just the cut-out object (no white edge, no shadow),
 * and stickers already baked with the old edge can have it peeled off.
 * Run: node apps/admin/__tests__/stickerPipeline.test.js
 */

const assert = require('assert')
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')
const { processSticker, peelStickerEdge, OUTPUT_LONG_SIDE } = require(path.join(__dirname, '../lib/sticker-pipeline.js'))

let passed = 0
async function check(name, fn) {
  try {
    await fn()
    passed += 1
    console.log(`  ok  ${name}`)
  } catch (err) {
    console.error(`  FAIL ${name}`)
    throw err
  }
}

/** A 1600px photo: a red 800x600 box on a plain blue backdrop. */
async function redBoxPhoto() {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600">' +
    '<rect width="1600" height="1600" fill="#2457d6"/>' +
    '<rect x="400" y="500" width="800" height="600" fill="#d62424"/></svg>'
  return sharp(Buffer.from(svg)).png().toBuffer()
}

async function pixels(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/** Every visible pixel is the red object: none of the warm-white edge or the dark shadow. */
function assertOnlyRed({ data, width, height }) {
  let visible = 0
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] <= 8) continue
    visible++
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    // Clearly red (lossy WebP darkens a corner a little): rules out the warm-white
    // edge, the grey shadow and a purple backdrop fringe.
    assert.ok(r > g + 50 && r > b + 50, `pixel ${i % width},${Math.floor(i / width)} is rgb(${r},${g},${b}), not the object`)
  }
  assert.ok(visible > 0, 'nothing visible')
}

/** Width/height of the opaque area. */
function opaqueBox({ data, width, height }) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 128) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return { w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

;(async () => {
  const fresh = await processSticker(await redBoxPhoto())

  await check('an upload keeps just the object: no white edge, no shadow', async () => {
    assertOnlyRed(await pixels(fresh.buffer))
  })

  await check('an upload is still 600px on its long side, the object filling it', async () => {
    assert.strictEqual(Math.max(fresh.width, fresh.height), OUTPUT_LONG_SIDE)
    const box = opaqueBox(await pixels(fresh.buffer))
    assert.ok(box.w >= OUTPUT_LONG_SIDE - 12, `object is ${box.w}px wide`)
    assert.ok(Math.abs(box.w / box.h - 4 / 3) < 0.03, `object is ${box.w}x${box.h}, not 4:3`)
  })

  const baked = fs.readFileSync(path.join(__dirname, 'fixtures/baked-sticker.webp'))

  await check('peeling an old sticker removes its white edge and shadow', async () => {
    const peeled = await peelStickerEdge(baked)
    assert.ok(peeled, 'expected the edge to be found')
    assertOnlyRed(await pixels(peeled.buffer))
  })

  await check('a peeled sticker keeps the object’s shape and is 600px on its long side', async () => {
    const peeled = await peelStickerEdge(baked)
    assert.strictEqual(Math.max(peeled.width, peeled.height), OUTPUT_LONG_SIDE)
    const box = opaqueBox(await pixels(peeled.buffer))
    assert.ok(Math.abs(box.w / box.h - 4 / 3) < 0.04, `object is ${box.w}x${box.h}, not 4:3`)
  })

  await check('a sticker with no white edge is left alone (safe to run twice)', async () => {
    assert.strictEqual(await peelStickerEdge(fresh.buffer), null)
  })

  await check('a new sticker of a white object (paper, a plate) is left alone too', async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1600">' +
      '<rect width="1600" height="1600" fill="#2457d6"/>' +
      '<rect x="400" y="500" width="800" height="600" fill="#fffdfa"/></svg>'
    const white = await processSticker(await sharp(Buffer.from(svg)).png().toBuffer())
    assert.strictEqual(await peelStickerEdge(white.buffer), null)
  })

  console.log(`\nstickerPipeline: ${passed} passed`)
})().catch((err) => {
  console.error(err)
  process.exit(1)
})
