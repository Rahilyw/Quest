/**
 * ReactionBar: the row under a feed post's photo. Heart first (tap to love,
 * hold 300 ms for the tray), then the two most-used other reactions, then
 * comments. ReactionTray is the four-button picker the bubble floats above it.
 */

import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type StyleProp, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Micro } from '@/components/ui/Text'
import { REACTIONS, reactionLabel, topReactions, type ReactionKind, type ReactionState } from '@/lib/feed'
import { COLOR, RADIUS, SHADOW, SPACE } from '@/lib/theme'

const ICON = 20
const TRAY_ICON = 22
const HIT = 44
const LONG_PRESS_MS = 300

type IoniconName = keyof typeof Ionicons.glyphMap

function iconFor(kind: ReactionKind, filled: boolean): IoniconName {
  const base = REACTIONS.find((r) => r.kind === kind)!.icon
  return (filled ? base : `${base}-outline`) as IoniconName
}

export interface ReactionBarProps {
  state: ReactionState
  onToggle: (kind: ReactionKind) => void
  commentCount: number
  onComments: () => void
  /** fg: icons and counts on the bubble colour. chip: unselected chip fill. */
  tint: { fg: string; chip: string }
  /** Hold on the heart (or the screen reader's "More reactions" action). */
  onOpenTray?: () => void
  /** Signed out: reactions are shown but can't be changed. */
  disabled?: boolean
}

export function ReactionBar({ state, onToggle, commentCount, onComments, tint, onOpenTray, disabled }: ReactionBarProps) {
  const top = topReactions(state, 2)

  function heartAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'activate') onToggle('heart')
    else if (event.nativeEvent.actionName === 'longpress') onOpenTray?.()
  }

  return (
    <View style={styles.row}>
      <ReactionChip
        kind="heart"
        count={state.counts.heart}
        mine={state.mine.has('heart')}
        tint={tint}
        disabled={disabled}
        onPress={() => onToggle('heart')}
        onLongPress={onOpenTray}
        accessibilityActions={
          onOpenTray && !disabled
            ? [{ name: 'activate' }, { name: 'longpress', label: 'More reactions' }]
            : undefined
        }
        onAccessibilityAction={heartAction}
      />
      {top.map(({ kind, count }) => (
        <ReactionChip
          key={kind}
          kind={kind}
          count={count}
          mine={state.mine.has(kind)}
          tint={tint}
          disabled={disabled}
          onPress={() => onToggle(kind)}
        />
      ))}
      <Pressable
        onPress={onComments}
        accessibilityRole="button"
        accessibilityLabel={`Comments, ${commentCount}`}
        style={({ pressed }) => [styles.chip, { backgroundColor: tint.chip }, pressed && styles.pressed]}
      >
        <Ionicons name="chatbubble-outline" size={ICON} color={tint.fg} />
        {commentCount > 0 ? (
          <Micro color={tint.fg} tabular>
            {commentCount}
          </Micro>
        ) : null}
      </Pressable>
    </View>
  )
}

interface ChipProps {
  kind: ReactionKind
  count: number
  mine: boolean
  tint: { fg: string; chip: string }
  disabled?: boolean
  onPress: () => void
  onLongPress?: () => void
  accessibilityActions?: Array<{ name: string; label?: string }>
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void
}

function ReactionChip({
  kind,
  count,
  mine,
  tint,
  disabled,
  onPress,
  onLongPress,
  accessibilityActions,
  onAccessibilityAction,
}: ChipProps) {
  const fg = mine ? COLOR.ink : tint.fg
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress && !disabled ? onLongPress : undefined}
      delayLongPress={LONG_PRESS_MS}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={reactionLabel(kind, count, mine)}
      accessibilityState={{ selected: mine, disabled: !!disabled }}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: mine ? COLOR.white : tint.chip },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={iconFor(kind, mine)} size={ICON} color={fg} />
      {count > 0 ? (
        <Micro color={fg} tabular>
          {count}
        </Micro>
      ) : null}
    </Pressable>
  )
}

export interface ReactionTrayProps {
  state: ReactionState
  /** Toggles one reaction; the owner closes the tray. */
  onPick: (kind: ReactionKind) => void
  style?: StyleProp<ViewStyle>
}

/** Four 44 pt round reaction buttons on a white floating pill. Inline, never a modal. */
export function ReactionTray({ state, onPick, style }: ReactionTrayProps) {
  return (
    <View style={[styles.tray, SHADOW.float, style]} accessibilityRole="menu" accessibilityLabel="Reactions">
      {REACTIONS.map(({ kind }) => {
        const mine = state.mine.has(kind)
        return (
          <Pressable
            key={kind}
            onPress={() => onPick(kind)}
            accessibilityRole="button"
            accessibilityLabel={reactionLabel(kind, state.counts[kind], mine)}
            accessibilityState={{ selected: mine }}
            style={({ pressed }) => [styles.trayButton, mine && styles.trayButtonOn, pressed && styles.pressed]}
          >
            <Ionicons name={iconFor(kind, mine)} size={TRAY_ICON} color={COLOR.ink} />
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: SPACE.s2 },
  chip: {
    minWidth: HIT,
    minHeight: HIT,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s1,
  },
  pressed: { opacity: 0.7 },
  tray: {
    flexDirection: 'row',
    gap: SPACE.s1,
    padding: SPACE.s1,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.white,
  },
  trayButton: {
    width: HIT,
    height: HIT,
    borderRadius: HIT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLOR.white,
  },
  trayButtonOn: { backgroundColor: COLOR.secondaryFill },
})
