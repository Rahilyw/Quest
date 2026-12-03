'use strict'

/**
 * Inline cutout geometry for the This week sentence. Run: node apps/mobile/__tests__/inlineCutout.test.js
 */

const assert = require('assert')
const fs = require('fs')
const path = require('path')
const libPath = path.join(__dirname, '../lib/inlineCutout.js')
const { inlineCutoutMetrics, glueLastWord, STICKER_TILTS, cutoutScale, showCutout } = require(libPath)

let passed = 0
function check(name, fn) {
  try {
    fn()
    passed += 1
    console.log(`  ok  ${name}`)
  } catch (err) {
    console.error(`  FAIL ${name}`)
    throw err
  }
}

console.log('\n--- inlineCutout: metrics ---')
check('30pt text on a 44pt line', () => {
  assert.deepStrictEqual(inlineCutoutMetrics({ fontSize: 30, lineHeight: 44 }), {
    slotWidth: 56,
    slotHeight: 22,
    image: 44,
    top: -11,
    gap: 6,
  })
})
check('scales with text size (130%)', () => {
  assert.deepStrictEqual(inlineCutoutMetrics({ fontSize: 30, lineHeight: 44, scale: 1.3 }), {
    slotWidth: 73,
    slotHeight: 28,
    image: 57,
    top: -14,
    gap: 8,
  })
})
check('never taller than the line, never wider than its slot', () => {
  for (const scale of [1, 1.1, 1.2, 1.3]) {
    const m = inlineCutoutMetrics({ fontSize: 30, lineHeight: 44, scale })
    assert.ok(m.image <= Math.round(44 * scale), `image ${m.image} taller than the line at ${scale}`)
    assert.strictEqual(m.slotWidth, m.image + 2 * m.gap)
  }
})

console.log('\n--- inlineCutout: glueLastWord ---')
check('splits off the last word', () => {
  assert.deepStrictEqual(glueLastWord('grab a matcha at Habit Coffee'), { lead: 'grab a matcha at Habit ', last: 'Coffee' })
})
check('one word has no lead', () => {
  assert.deepStrictEqual(glueLastWord('picnic'), { lead: '', last: 'picnic' })
})
check('collapses and trims whitespace', () => {
  assert.deepStrictEqual(glueLastWord('  run  Dallas   Road '), { lead: 'run Dallas ', last: 'Road' })
})
check('empty phrase', () => {
  assert.deepStrictEqual(glueLastWord(''), { lead: '', last: '' })
})

console.log('\n--- inlineCutout: final-review fixes ---')
check('cutoutScale follows smaller and larger text, capped at 1.3', () => {
  assert.strictEqual(cutoutScale(0.85), 0.85)
  assert.strictEqual(cutoutScale(1), 1)
  assert.strictEqual(cutoutScale(1.6), 1.3)
  assert.strictEqual(cutoutScale(0), 1)            // a bad reading falls back to normal size
  assert.strictEqual(cutoutScale(Number.NaN), 1)
})
check('small text shrinks the sticker with the line (never taller than the line drawn)', () => {
  for (const scale of [0.82, 0.85, 0.94, 1, 1.15, 1.3]) {
    const m = inlineCutoutMetrics({ fontSize: 30, lineHeight: 44, scale })
    assert.ok(m.image <= 44 * scale + 0.5, `image ${m.image} taller than the ${44 * scale}pt line at ${scale}`)
  }
})
check('a failed cutout shows again once its URL changes', () => {
  assert.strictEqual(showCutout('a.webp', null), true)
  assert.strictEqual(showCutout('a.webp', 'a.webp'), false)
  assert.strictEqual(showCutout('b.webp', 'a.webp'), true)
})
check('only ordinary whitespace splits words (an author NBSP stays glued)', () => {
  assert.deepStrictEqual(glueLastWord('run 5 km'), { lead: 'run ', last: '5 km' })
})

console.log('\n--- inlineCutout: tilts and CI guard ---')
check('tilts alternate', () => {
  assert.deepStrictEqual(STICKER_TILTS, [-6, 6])
})
check('no workspace package requires (CI runs without install)', () => {
  assert.ok(!/require\(\s*['"]@quest\//.test(fs.readFileSync(libPath, 'utf8')))
})

console.log(`\ninlineCutout: ${passed} passed`)
