import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { BodyStrong, Body, Heading, Small } from '@/components/ui/Text'
import type { CityNote } from '@/hooks/useThisWeek'
import { cityEmptyLine, todayCountLabel } from '@/lib/thisWeekLabels'
import { CATEGORY, COLOR, RADIUS, SPACE } from '@/lib/theme'
import { CityNoteRow } from './CityNoteRow'

interface Props {
  state: 'loading' | 'error' | 'ready'
  notes: CityNote[]
  todayCount: number
  bottomInset: number
  onOpenFeed: () => void
}

/** The paper sheet under the week: "From the city:", three completions, and the feed link. */
export function CitySheet({ state, notes, todayCount, bottomInset, onOpenFeed }: Props) {
  const rows = state === 'ready' ? notes : []
  const emptyLine = cityEmptyLine(state, rows.length)
  return (
    <View style={[styles.sheet, { paddingBottom: bottomInset }]}>
      <View style={styles.grabber} />
      <View style={styles.head}>
        <View style={styles.headTitle}>
          <Ionicons
            name="navigate-outline"
            size={20}
            color={CATEGORY.community.color}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
          <Heading>From the city:</Heading>
        </View>
        {state === 'ready' ? (
          <View style={styles.count} accessibilityLiveRegion="polite">
            <View style={styles.live} />
            <Small tone="soft" tabular>
              {todayCountLabel(todayCount)}
            </Small>
          </View>
        ) : null}
      </View>

      {emptyLine ? (
        <Body tone="soft" style={styles.empty}>
          {emptyLine}
        </Body>
      ) : (
        rows.map((note) => <CityNoteRow key={note.id} note={note} onPress={onOpenFeed} />)
      )}

      <View style={styles.foot}>
        <View style={styles.footNote}>
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color={COLOR.inkSoft}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
          <Small tone="soft">All verified by GPS geofence</Small>
        </View>
        <Pressable
          onPress={onOpenFeed}
          accessibilityRole="link"
          accessibilityLabel="Open City feed"
          style={({ pressed }) => [styles.feedLink, pressed && styles.pressed]}
        >
          <BodyStrong>Open City feed</BodyStrong>
          <Ionicons name="arrow-forward" size={16} color={COLOR.ink} accessibilityElementsHidden importantForAccessibility="no" />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  sheet: {
    flexGrow: 1,
    backgroundColor: COLOR.paper,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    paddingTop: 10,
    paddingHorizontal: SPACE.s4,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: RADIUS.pill, backgroundColor: COLOR.grabber },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: SPACE.s2,
    marginTop: 14,
    paddingBottom: SPACE.s2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLOR.rule,
  },
  headTitle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s2 },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.secondaryFill,
  },
  live: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLOR.verified },
  empty: { paddingVertical: SPACE.s6 },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: SPACE.s2,
    paddingVertical: 10,
  },
  footNote: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  feedLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: SPACE.s1 },
  pressed: { transform: [{ scale: 0.97 }] },
})
