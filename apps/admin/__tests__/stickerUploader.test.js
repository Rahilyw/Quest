'use strict'

/**
 * Quest sticker uploader: what the button says, when it works, and why not.
 * Run: node apps/admin/__tests__/stickerUploader.test.js
 */

const assert = require('assert')
const path = require('path')
const { stickerUploaderState, pendingStickerError } = require(path.join(__dirname, '../lib/stickerUploaderState.js'))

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

const base = { hasFile: false, alt: '', hasUrl: false, altChanged: false, busy: false }

check('photo chosen without alt text: button off and says why', () => {
  const s = stickerUploaderState({ ...base, hasFile: true })
  assert.strictEqual(s.canSave, false)
  assert.strictEqual(s.label, 'Make sticker')
  assert.strictEqual(s.hint, 'Add alt text (3 characters or more) to make the sticker.')
})
check('alt text too short still explains', () => {
  assert.strictEqual(stickerUploaderState({ ...base, hasFile: true, alt: ' ab ' }).canSave, false)
})
check('photo and alt text: ready, and says Save Changes will not do it', () => {
  const s = stickerUploaderState({ ...base, hasFile: true, alt: 'Iced matcha, Habit Coffee quest' })
  assert.strictEqual(s.canSave, true)
  assert.strictEqual(s.hint, 'Press Make sticker to save it. Save Changes doesn’t upload the photo.')
})
check('replacing an existing sticker', () => {
  const s = stickerUploaderState({ ...base, hasFile: true, hasUrl: true, alt: 'Iced matcha, Habit Coffee quest' })
  assert.strictEqual(s.label, 'Replace sticker')
})
check('no photo and no sticker yet: nudge to choose one, no error tone', () => {
  const s = stickerUploaderState(base)
  assert.strictEqual(s.canSave, false)
  assert.strictEqual(s.label, 'Make sticker')
  assert.strictEqual(s.hint, 'Choose a photo of the quest’s object.')
})
check('existing sticker, alt text edited: save alt text', () => {
  const s = stickerUploaderState({ ...base, hasUrl: true, alt: 'New alt text', altChanged: true })
  assert.strictEqual(s.canSave, true)
  assert.strictEqual(s.label, 'Save alt text')
  assert.strictEqual(s.hint, null)
})
check('existing sticker, nothing changed: nothing to save, no hint', () => {
  const s = stickerUploaderState({ ...base, hasUrl: true, alt: 'Old alt', altChanged: false })
  assert.strictEqual(s.canSave, false)
  assert.strictEqual(s.hint, null)
})
check('busy: button off, says it is working', () => {
  const s = stickerUploaderState({ ...base, hasFile: true, alt: 'Iced matcha, Habit Coffee quest', busy: true })
  assert.strictEqual(s.canSave, false)
  assert.strictEqual(s.label, 'Making sticker…')
  assert.strictEqual(s.hint, null)
})
check('Save Changes is blocked while a chosen photo has not been made into a sticker', () => {
  assert.strictEqual(
    pendingStickerError(true),
    'You chose a sticker photo but haven’t made it yet. Press Make sticker first, or clear the photo.',
  )
  assert.strictEqual(pendingStickerError(false), null)
})

console.log(`\nstickerUploader: ${passed} passed`)
