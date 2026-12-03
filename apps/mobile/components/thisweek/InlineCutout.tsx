/**
 * A quest's die-cut sticker sitting inside the This week sentence like a word.
 *
 * The slot is a cap-height inline View, so it sits on the text baseline on every platform and
 * takes the sticker's width (plus a gap either side) in the line. The sticker is absolutely
 * positioned inside it, one line tall and centred on the line, so it never covers a letter
 * on its own line or the lines above and below. Decorative: the phrase beside it names the quest.
 */
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Sticker } from '@/components/Sticker'
import type { InlineCutoutMetrics } from '@/lib/inlineCutout'

export function InlineCutout({ uri, tilt, metrics }: { uri: string; tilt: number; metrics: InlineCutoutMetrics }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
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
        onError={() => setFailed(true)}
        style={[styles.image, { left: metrics.gap, top: metrics.top }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  slot: { overflow: 'visible' },
  image: { position: 'absolute' },
})
