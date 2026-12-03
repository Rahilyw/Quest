'use strict'

/**
 * What the quest sticker uploader shows: whether its button works, what it says, and a hint
 * that explains why it doesn't. Without the hint, a photo chosen with no alt text left the
 * button silently greyed out, and pressing the edit form's Save Changes dropped the photo.
 */

const MIN_ALT = 3

function stickerUploaderState({ hasFile, alt, hasUrl, altChanged, busy }) {
  const altOk = String(alt || '').trim().length >= MIN_ALT
  if (busy) return { canSave: false, label: 'Making sticker…', hint: null }
  if (hasFile) {
    return {
      canSave: altOk,
      label: hasUrl ? 'Replace sticker' : 'Make sticker',
      hint: altOk
        ? 'Press Make sticker to save it. Save Changes doesn’t upload the photo.'
        : 'Add alt text (3 characters or more) to make the sticker.',
    }
  }
  if (!hasUrl) return { canSave: false, label: 'Make sticker', hint: 'Choose a photo of the quest’s object.' }
  return { canSave: altOk && Boolean(altChanged), label: 'Save alt text', hint: null }
}

/** The edit form's Save Changes refuses while a chosen photo hasn't been made into a sticker. */
function pendingStickerError(pending) {
  return pending
    ? 'You chose a sticker photo but haven’t made it yet. Press Make sticker first, or clear the photo.'
    : null
}

module.exports = { stickerUploaderState, pendingStickerError }
