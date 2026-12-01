/** Pieces of the Quests map card shared by the native map and the web stand-in. */
import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Small } from '@/components/ui/Text'
import { mapPillLabel, type LoadState } from '@/lib/questList'
import { COLOR, RADIUS, SHADOW, SPACE } from '@/lib/theme'
import type { Quest } from '@/lib/types'

export const MAP_PREVIEW_HEIGHT = 180
export const PIN = 22

export interface QuestsMapPreviewProps {
  quests: Quest[]
  filtered: boolean
  /** Loading or failed with nothing to show hides the count instead of claiming an empty city. */
  state: LoadState
  onOpenQuest: (id: string) => void
  onOpenMap: () => void
}

/** Count pill and "See the map", shared with the web stand-in. */
export function MapOverlays({
  count,
  filtered,
  state,
  onOpenMap,
}: {
  count: number
  filtered: boolean
  state: LoadState
  onOpenMap: () => void
}) {
  const label = mapPillLabel(count, filtered, state)
  return (
    <>
      {label ? (
        <View style={[styles.pill, styles.countPill]} pointerEvents="none">
          <Small maxFontSizeMultiplier={1.3}>{label}</Small>
        </View>
      ) : null}
      <Pressable
        onPress={onOpenMap}
        accessibilityRole="link"
        accessibilityLabel="See the map"
        hitSlop={8}
        style={({ pressed }) => [styles.pill, styles.mapPill, pressed && styles.pressed]}
      >
        <Ionicons name="map-outline" size={14} color={COLOR.ink} />
        <Small maxFontSizeMultiplier={1.3}>See the map</Small>
      </Pressable>
    </>
  )
}

export const styles = StyleSheet.create({
  frame: {
    height: MAP_PREVIEW_HEIGHT,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    backgroundColor: COLOR.paperDeep,
  },
  pinWrap: { alignItems: 'center', width: PIN, height: PIN + 6 },
  pinHead: {
    width: PIN,
    height: PIN,
    borderRadius: PIN / 2,
    borderWidth: 2.5,
    borderColor: COLOR.white,
    ...SHADOW.float,
  },
  pinStem: { width: 3, height: 7, borderRadius: 2, marginTop: -1 },
  pill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1,
    backgroundColor: COLOR.white,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.s3,
    paddingVertical: SPACE.s1 + 2,
    ...SHADOW.stack,
  },
  countPill: { top: SPACE.s3, left: SPACE.s3 },
  mapPill: { bottom: SPACE.s3, left: SPACE.s3 },
  pressed: { transform: [{ scale: 0.97 }] },
})
