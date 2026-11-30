import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { PenRing } from '@/components/scraps'
import { Body } from '@/components/ui/Text'
import type { Standing } from '@/hooks/useThisWeek'
import { xpLabel } from '@/lib/copy'
import { ordinal } from '@/lib/thisWeek'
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

/** "You're (7th) with 640 XP. Two quests gets you past Sam. Your streak is 6 weeks [flame]." */
export function StandingCard({ standing, onPress }: Props) {
  const rank = standing?.rank ?? null
  const streak = standing?.streakLine ? streakParts(standing.streakLine) : null
  const label = rank
    ? [
        `You’re ${ordinal(rank)} with ${xpLabel(standing!.weeklyXp)}.`,
        standing?.passLine,
        standing?.streakLine,
        'Open Rankings.',
      ]
        .filter(Boolean)
        .join(' ')
    : 'Finish a quest and you’ll show up this week. Open Rankings.'

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {rank ? (
        <View style={styles.flow}>
          <Body color={COLOR.white}>You’re </Body>
          <View style={styles.rankMark}>
            <View style={styles.ring} pointerEvents="none">
              <PenRing width={54} height={32} color={CATEGORY.food.color} />
            </View>
            <Body color={COLOR.white} tabular style={styles.strong}>
              {ordinal(rank)}
            </Body>
          </View>
          <Body color={COLOR.white}>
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
        </View>
      ) : (
        <Body color={COLOR.white}>Finish a quest and you’ll show up this week.</Body>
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
  flow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  rankMark: { minWidth: 44, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 54, height: 32 },
  strong: { fontFamily: FONT.black },
})
