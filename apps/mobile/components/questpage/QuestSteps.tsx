/**
 * "How it works": three numbered steps (it really is a sequence: get there, do it, snap it).
 * Numbers sit in discs tinted with the quest's category colour; a short connector joins them.
 */
import { StyleSheet, View } from 'react-native'
import { Body, BodyStrong, Heading, Micro } from '@/components/ui/Text'
import type { Step } from '@/lib/questPage'
import { COLOR, SPACE, withAlpha } from '@/lib/theme'

const DISC = 28

export function QuestSteps({ steps, color }: { steps: Step[]; color: string }) {
  return (
    <View style={styles.section}>
      <Heading>How it works</Heading>
      <View>
        {steps.map((step, index) => {
          const last = index === steps.length - 1
          return (
            <View
              key={step.key}
              style={styles.row}
              accessible
              accessibilityLabel={`Step ${index + 1} of ${steps.length}, ${step.title}.${step.body ? ` ${step.body}` : ''}`}
            >
              <View style={styles.rail}>
                <View style={[styles.disc, { backgroundColor: withAlpha(color, 0.35) }]}>
                  <Micro tabular color={COLOR.ink}>
                    {index + 1}
                  </Micro>
                </View>
                {!last ? <View style={[styles.connector, { backgroundColor: withAlpha(color, 0.35) }]} /> : null}
              </View>
              <View style={[styles.copy, !last && styles.copyGap]}>
                <BodyStrong>{step.title}</BodyStrong>
                {step.body ? <Body tone="soft">{step.body}</Body> : null}
              </View>
            </View>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: SPACE.s3 },
  row: { flexDirection: 'row', gap: SPACE.s3 },
  rail: { width: DISC, alignItems: 'center' },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center' },
  connector: { width: 2, flex: 1, marginVertical: SPACE.s1, borderRadius: 1 },
  copy: { flex: 1, gap: SPACE.s1, paddingTop: 2 },
  copyGap: { paddingBottom: SPACE.s4 },
})
