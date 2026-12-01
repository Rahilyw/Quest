import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Avatar } from '@/components/Avatar'
import { Small } from '@/components/ui/Text'
import type { WeekFriend } from '@/hooks/useThisWeek'
import { pickedFromLabel } from '@/lib/thisWeekLabels'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'

interface Props {
  poolSize: number
  usedLocation: boolean
  friends: WeekFriend[]
  newCount: number
  onOpenQuests: () => void
}

/** "Picked from 4 quests near you in Victoria" pill, friend faces, and the "N new" link. */
export function PickedFromPill({ poolSize, usedLocation, friends, newCount, onOpenQuests }: Props) {
  const label = pickedFromLabel(poolSize, usedLocation)
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onOpenQuests}
        accessibilityRole="link"
        accessibilityLabel={`${label}. See all quests.`}
        hitSlop={6}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        {friends.length > 0 ? (
          <View style={styles.faces} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {friends.slice(0, 3).map((friend, index) => (
              <View key={friend.userId} style={[styles.face, index > 0 && styles.faceOverlap]}>
                <Avatar username={friend.username} uri={friend.avatarUrl} size={20} />
              </View>
            ))}
          </View>
        ) : null}
        <Small color={COLOR.inkFaint} tabular style={styles.label}>
          {label}
        </Small>
        <Ionicons
          name="compass-outline"
          size={14}
          color={COLOR.inkFaint}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Pressable>
      {newCount > 0 ? (
        <Pressable
          onPress={onOpenQuests}
          accessibilityRole="link"
          accessibilityLabel={`${newCount} new this week. See them in Quests.`}
          style={({ pressed }) => [styles.newLink, pressed && styles.pressed]}
        >
          <Small color={COLOR.white} tabular>{`${newCount} new this week`}</Small>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={COLOR.white}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  pill: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.onInkFill,
    maxWidth: '100%',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  faces: { flexDirection: 'row' },
  face: { borderRadius: 12, borderWidth: 2, borderColor: COLOR.white },
  faceOverlap: { marginLeft: -6 },
  label: { flexShrink: 1 },
  newLink: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1,
  },
})
