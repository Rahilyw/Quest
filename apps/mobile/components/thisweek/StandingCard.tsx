import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { PenRing } from '@/components/scraps'
import { Body } from '@/components/ui/Text'
import type { Standing } from '@/hooks/useThisWeek'
import { xpLabel } from '@/lib/copy'
import { ordinal } from '@/lib/thisWeek'
import { standingFallback } from '@/lib/thisWeekLabels'
import { CATEGORY, COLOR, FONT, RADIUS, SPACE, SPONSORED } from '@/lib/theme'

interface Props {
  standing: Standing | null
  onPress: () => void
}

/** Split "Your streak is 6 weeks." so the count can be bold. */
function streakParts(line: string): { lead: string; count: string } | null {
  const match = /^(.*?is )(.+?)\.$/.exec(line)
  return match ? { lead: match[1], count: match[2] } : null
}

/**
 * "You're (7th) with 640 XP. Two quests gets you past Sam. Your streak is 6 weeks [flame]."
 * One Body run so the sentence wraps as text; the ringed rank is an inline view.
 */
export function StandingCard({ standing, onPress }: Props) {
  const rank = standing?.rank ?? null
  const streakLine = standing?.streakLine ?? null
  const streak = streakLine ? streakParts(streakLine) : null
  const label = rank
    ? [`You’re ${ordinal(rank)} with ${xpLabel(standing!.weeklyXp)}.`, standing?.passLine, streakLine]
        .filter(Boolean)
        .join(' ')
    : standingFallback(streakLine)

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${label} Open Rankings.`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {rank ? (
        <Body color={COLOR.white}>
          {'You’re '}
          <View style={styles.rankMark}>
            <View style={styles.ring} pointerEvents="none">
              <PenRing width={54} height={32} color={CATEGORY.food.color} />
            </View>
            <Body color={COLOR.white} tabular style={styles.strong}>
              {ordinal(rank)}
            </Body>
          </View>
          {' with '}
          <Body color={CATEGORY.fitness.color} tabular style={styles.strong}>
            {xpLabel(standing!.weeklyXp)}
          </Body>
          {'. '}
          {standing?.passLine ? `${standing.passLine} ` : ''}
          {streak ? (
            <>
              {streak.lead}
              <Body color={COLOR.white} tabular style={styles.strong}>
                {streak.count}
              </Body>{' '}
              <Ionicons name="flame" size={16} color={SPONSORED.color} />.
            </>
          ) : null}
        </Body>
      ) : (
        <Body color={COLOR.white}>{standingFallback(streakLine)}</Body>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 14,
    paddingHorizontal: SPACE.s4,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLOR.onInkRule,
    backgroundColor: COLOR.onInkCard,
    minHeight: 48,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  rankMark: { minWidth: 44, height: 24, alignItems: 'center', justifyContent: 'center', marginBottom: -6 },
  ring: { position: 'absolute', width: 54, height: 32, top: -4, left: -5 },
  strong: { fontFamily: FONT.black },
})
