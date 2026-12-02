/** Loading shape of the quest page's poster: same height, Back button, title and chip bars. */
import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLOR, RADIUS, SHADOW, SPACE } from '@/lib/theme'

export function QuestHeroSkeleton({ height, topInset, onBack }: { height: number; topInset: number; onBack: () => void }) {
  return (
    <View
      style={[styles.hero, { height }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Finding this quest…"
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={[styles.back, { top: topInset + SPACE.s2 }]}
      >
        <Ionicons name="chevron-back" size={22} color={COLOR.ink} />
      </Pressable>
      <View style={styles.bars}>
        <View style={[styles.bar, styles.title]} />
        <View style={[styles.bar, styles.titleShort]} />
        <View style={styles.chipRow}>
          <View style={[styles.bar, styles.chip]} />
          <View style={[styles.bar, styles.chip]} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { backgroundColor: COLOR.paperDeep },
  back: {
    position: 'absolute',
    left: SPACE.s4,
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.float,
  },
  bars: { position: 'absolute', left: SPACE.s4, right: SPACE.s4, bottom: SPACE.s5, gap: SPACE.s2 },
  bar: { backgroundColor: COLOR.disabledFill, borderRadius: RADIUS.control },
  title: { height: 34, width: '85%' },
  titleShort: { height: 34, width: '55%' },
  chipRow: { flexDirection: 'row', gap: SPACE.s2, marginTop: SPACE.s1 },
  chip: { height: 30, width: 92, borderRadius: RADIUS.pill },
})
