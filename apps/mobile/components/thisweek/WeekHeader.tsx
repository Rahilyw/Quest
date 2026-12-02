import { StyleSheet, View } from 'react-native'
import { BrandText } from '@/components/BrandText'
import { Small, Title } from '@/components/ui/Text'
import { chipDate, chipDaysLeft, daysLeftInVictoria } from '@/lib/thisWeekLabels'
import { CATEGORY, COLOR, RADIUS, SPACE, withAlpha } from '@/lib/theme'

/** Wordmark, "This week!" and the date chip (Cutouts canvas, Main board). */
export function WeekHeader({ now }: { now: Date }) {
  const date = chipDate(now)
  const left = chipDaysLeft(daysLeftInVictoria(now))
  return (
    <View style={styles.wrap}>
      <BrandText size="header" color={CATEGORY.fitness.color} style={styles.wordmark} accessibilityLabel="Quest!">
        Quest!
      </BrandText>
      <View style={styles.row}>
        <Title color={COLOR.white} style={styles.title}>
          This week!
        </Title>
        <View style={styles.chip} accessible accessibilityLabel={`${date}, ${left}`}>
          <View style={styles.dateLine}>
            <View style={styles.dot} />
            <Small color={COLOR.white}>{date}</Small>
          </View>
          <Small color={COLOR.inkFaint} tabular>
            {left}
          </Small>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: SPACE.s3 },
  wordmark: {
    alignSelf: 'center',
    textShadowColor: withAlpha(CATEGORY.fitness.color, 0.35),
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACE.s3,
  },
  title: { flexShrink: 1 },
  chip: {
    alignItems: 'flex-end',
    paddingVertical: SPACE.s1,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.control,
    backgroundColor: COLOR.onInkFill,
  },
  dateLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: CATEGORY.food.color },
})
