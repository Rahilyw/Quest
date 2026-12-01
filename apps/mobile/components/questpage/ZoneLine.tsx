/** One-line zone status (BRAND.md §7, "The zone"): checking, inside, outside or location off. */
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Micro, Small } from '@/components/ui/Text'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'

export type ZoneKind = 'checking' | 'inside' | 'outside' | 'denied'

export function ZoneLine({ kind, text, onAsk }: { kind: ZoneKind; text: string; onAsk: () => void }) {
  const mark = (
    <View style={[styles.mark, kind === 'checking' && styles.markChecking, kind === 'denied' && styles.markDenied]}>
      {kind === 'checking' ? <ActivityIndicator size="small" color={COLOR.inkSoft} /> : null}
      {kind === 'inside' ? (
        <Ionicons name="checkmark" size={16} color={COLOR.ink} accessibilityElementsHidden importantForAccessibility="no" />
      ) : null}
      {kind === 'outside' ? (
        <Ionicons name="arrow-forward" size={16} color={COLOR.ink} accessibilityElementsHidden importantForAccessibility="no" />
      ) : null}
      {kind === 'denied' ? <Micro>!</Micro> : null}
    </View>
  )

  if (kind === 'denied') {
    return (
      <Pressable onPress={onAsk} accessibilityRole="button" accessibilityLabel={text} style={styles.zone}>
        {mark}
        <Small style={styles.zoneText}>{text}</Small>
      </Pressable>
    )
  }

  return (
    <View style={styles.zone} accessibilityRole="text">
      {mark}
      <Small style={styles.zoneText}>{text}</Small>
    </View>
  )
}

const styles = StyleSheet.create({
  zone: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s2, minHeight: 48 },
  zoneText: { flex: 1 },
  mark: { width: 28, height: 28, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  markChecking: { backgroundColor: COLOR.paperDeep },
  markDenied: { borderWidth: 1.5, borderColor: COLOR.ink },
})
