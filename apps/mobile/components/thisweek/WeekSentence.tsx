import { Sticker } from '@/components/Sticker'
import { Sentence } from '@/components/ui/Text'
import type { PickedQuest } from '@/lib/thisWeek'
import { greetingLine } from '@/lib/thisWeekLabels'
import { COLOR } from '@/lib/theme'

export type WeekSentenceState = 'loading' | 'error' | 'ready'

interface Props {
  name: string
  picked: PickedQuest[]
  state: WeekSentenceState
  onOpen: (questId: string) => void
}

/**
 * "Hi Rahil! Today you could go for a run down Dallas Road [sticker], …".
 * Each phrase is the tap target; its sticker is decorative.
 */
export function WeekSentence({ name, picked, state, onOpen }: Props) {
  if (state === 'loading') return <Sentence color={COLOR.inkFaint}>Finding this week…</Sentence>
  if (state === 'error') {
    return <Sentence color={COLOR.inkFaint}>Couldn’t load this week. Pull to try again.</Sentence>
  }
  if (picked.length === 0) {
    return <Sentence color={COLOR.inkFaint}>{`Hi ${name}! Nothing new near you this week.`}</Sentence>
  }
  const last = picked.length - 1
  return (
    <Sentence color={COLOR.inkFaint}>
      {greetingLine(name)}
      {picked.map((item, index) => {
        const joiner = index === 0 ? '' : index === last ? ', and ' : ', '
        return (
          <Sentence key={item.quest.id} color={COLOR.inkFaint}>
            {joiner}
            <Sentence
              color={COLOR.white}
              onPress={() => onOpen(item.quest.id)}
              accessibilityRole="button"
              accessibilityLabel={item.phrase}
              suppressHighlighting
            >
              {item.phrase}
            </Sentence>
            {item.quest.cutout_url ? (
              <>
                {' '}
                <Sticker uri={item.quest.cutout_url} size="inline" tilt={index % 2 === 0 ? -6 : 6} />
              </>
            ) : null}
          </Sentence>
        )
      })}
      .
    </Sentence>
  )
}
