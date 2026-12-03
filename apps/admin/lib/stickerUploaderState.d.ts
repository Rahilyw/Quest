export function stickerUploaderState(opts: {
  hasFile: boolean
  alt: string
  hasUrl: boolean
  altChanged: boolean
  busy: boolean
}): { canSave: boolean; label: string; hint: string | null }

export function pendingStickerError(pending: boolean): string | null
