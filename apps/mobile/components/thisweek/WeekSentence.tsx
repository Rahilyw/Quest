import { useWindowDimensions } from 'react-native'
import { InlineCutout } from '@/components/thisweek/InlineCutout'
import { Sentence } from '@/components/ui/Text'
import { cutoutScale, glueLastWord, inlineCutoutMetrics, STICKER_TILTS } from '@/lib/inlineCutout'
import type { PickedQuest } from '@/lib/thisWeek'
import { greetingLine, sentenceJoiner } from '@/lib/thisWeekLabels'
import { COLOR, TYPE } from '@/lib/theme'

export type WeekSentenceState = 'loading' | 'error' | 'ready'

interface Props {
  name: string
  picked: PickedQuest[]
  state: WeekSentenceState
  onOpen: (questId: string) => void
  /** Bumped on pull-to-refresh so a sticker that failed to load gets another try. */
  refreshKey?: number
}

const MAX_SCALE = 1.3

/**
 * "Hi Rahil! Today you could picnic in Beacon Hill Park [sticker], grab a matcha at Habit
 * Coffee [sticker] …": Replay-sized, with each quest's real cutout sitting in the line like a
 * word, one line tall and glued to the phrase's last word so it never starts a line alone.
 * Each phrase is the tap target; its sticker is decorative. A quest with no cutout shows none.
 */
export function WeekSentence({ name, picked, state, onOpen, refreshKey = 0 }: Props) {
  const { fontScale } = useWindowDimensions()
  const metrics = inlineCutoutMetrics({ ...TYPE.weekSentence, scale: cutoutScale(fontScale) })

  if (state === 'loading') {
    return (
      <Sentence color={COLOR.inkFaint} style={TYPE.weekSentence} maxFontSizeMultiplier={MAX_SCALE}>
        Finding this week…
      </Sentence>
    )
  }
  if (state === 'error') {
    return (
      <Sentence color={COLOR.inkFaint} style={TYPE.weekSentence} maxFontSizeMultiplier={MAX_SCALE}>
        Couldn’t load this week. Pull to try again.
      </Sentence>
    )
  }
  if (picked.length === 0) {
    return (
      <Sentence color={COLOR.inkFaint} style={TYPE.weekSentence} maxFontSizeMultiplier={MAX_SCALE}>
        {`Hi ${name}! Nothing new near you this week.`}
      </Sentence>
    )
  }
  return (
    <Sentence color={COLOR.inkFaint} style={TYPE.weekSentence} maxFontSizeMultiplier={MAX_SCALE}>
      {greetingLine(name)}
      {picked.map((item, index) => {
        const joiner = sentenceJoiner(index, picked.length)
        const { lead, last } = glueLastWord(item.phrase)
        const cutout = item.quest.cutout_url
        return (
          <Sentence key={item.quest.id} color={COLOR.inkFaint} style={TYPE.weekSentence}>
            {joiner}
            <Sentence
              color={COLOR.white}
              style={TYPE.weekSentence}
              onPress={() => onOpen(item.quest.id)}
              accessibilityRole="link"
              accessibilityLabel={item.phrase}
              suppressHighlighting
            >
              {lead}
              {last}
              {cutout ? (
                <InlineCutout
                  key={`${cutout}:${refreshKey}`}
                  uri={cutout}
                  tilt={STICKER_TILTS[index % 2]}
                  metrics={metrics}
                />
              ) : null}
            </Sentence>
          </Sentence>
        )
      })}
      .
    </Sentence>
  )
}
