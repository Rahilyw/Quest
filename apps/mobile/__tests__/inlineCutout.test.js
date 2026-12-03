'use strict'

/**
 * Inline cutout geometry for the This week sentence. Run: node apps/mobile/__tests__/inlineCutout.test.js
 */

const assert = require('assert')
const fs = require('fs')
const path = require('path')
const libPath = path.join(__dirname, '../lib/inlineCutout.js')
const { inlineCutoutMetrics, glueLastWord, STICKER_TILTS } = require(libPath)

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

console.log('\n--- inlineCutout: tilts and CI guard ---')
check('tilts alternate', () => {
  assert.deepStrictEqual(STICKER_TILTS, [-6, 6])
})
check('no workspace package requires (CI runs without install)', () => {
  assert.ok(!/require\(\s*['"]@quest\//.test(fs.readFileSync(libPath, 'utf8')))
})

console.log(`\ninlineCutout: ${passed} passed`)
