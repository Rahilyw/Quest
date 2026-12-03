/**
 * A quest's cut-out sticker sitting inside the This week sentence like a word.
 *
 * The slot is a cap-height inline View, so it sits on the text baseline on every platform and
 * takes the sticker's width (plus a gap either side) in the line. The sticker is absolutely
 * positioned inside it, one line tall and centred on the line, so it never covers a letter
 * on its own line or the lines above and below. Decorative: the phrase beside it names the quest.
 */
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Sticker } from '@/components/Sticker'
import { showCutout, type InlineCutoutMetrics } from '@/lib/inlineCutout'

const NBSP = '\u00A0'

/**
 * Rendered inside a Text: the leading non-breaking space glues the sticker to the word before
 * it, and it goes away with the sticker if the image fails, so no stray space is left behind.
 * A failure hides only that URL; a re-uploaded cutout or a refresh key gets a fresh try.
 */
export function InlineCutout({ uri, tilt, metrics }: { uri: string; tilt: number; metrics: InlineCutoutMetrics }) {
  const [failedUri, setFailedUri] = useState<string | null>(null)
  if (!showCutout(uri, failedUri)) return null
  return (
    <>
      {NBSP}
      <View
        style={[styles.slot, { width: metrics.slotWidth, height: metrics.slotHeight }]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Sticker
          uri={uri}
          size={metrics.image}
          tilt={tilt}
          onError={() => setFailedUri(uri)}
          style={[styles.image, { left: metrics.gap, top: metrics.top }]}
        />
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  slot: { overflow: 'visible' },
  image: { position: 'absolute' },
})
