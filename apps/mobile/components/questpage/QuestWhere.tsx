/**
 * "Where": the real zone on a small map, the place, how far you are, the zone status line,
 * and Directions to Apple Maps, Google Maps or the web. Anywhere and city-wide quests get
 * one line instead: there is nowhere specific to go.
 */
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ZoneMap } from '@/components/ZoneMap'
import { Body, BodyStrong, Heading, Small } from '@/components/ui/Text'
import { destination, directionsUrl, distanceAway, walkLine } from '@/lib/questPage'
import { haversineMeters } from '@/lib/geo'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'
import type { Quest } from '@/lib/types'
import { ZoneLine, type ZoneKind } from './ZoneLine'

export interface QuestWhereProps {
  quest: Quest
  coords: { lat: number; lng: number } | null
  zone: { kind: ZoneKind | 'hidden'; text: string }
  onAskLocation: () => void
}

export function QuestWhere({ quest, coords, zone, onAskLocation }: QuestWhereProps) {
  const dest = destination(quest, coords)

  if (!dest) {
    const city = quest.geofence_type === 'city'
    return (
      <View style={styles.section}>
        <Heading>Where</Heading>
        <Body tone="soft">
          {city ? 'Anywhere inside Victoria.' : 'Anywhere in Victoria. No need to be anywhere specific.'}
        </Body>
        {city && zone.kind !== 'hidden' ? <ZoneLine kind={zone.kind} text={zone.text} onAsk={onAskLocation} /> : null}
      </View>
    )
  }

  const away = distanceAway(dest, coords)
  const walk = coords ? walkLine(haversineMeters(coords, dest)) : null
  const openDirections = () => {
    Linking.openURL(directionsUrl(Platform.OS, dest)).catch(() => Linking.openURL(directionsUrl('web', dest)))
  }

  return (
    <View style={styles.section}>
      <Heading>Where</Heading>
      <View style={styles.place}>
        <ZoneMap quest={quest} coords={coords} />
        <View style={styles.placeCopy}>
          <BodyStrong numberOfLines={2}>{dest.label}</BodyStrong>
          {away ? <Small tabular>{away}</Small> : null}
          {walk ? (
            <Small tone="soft" tabular>
              {walk}
            </Small>
          ) : null}
        </View>
      </View>
      {zone.kind !== 'hidden' ? <ZoneLine kind={zone.kind} text={zone.text} onAsk={onAskLocation} /> : null}
      <Pressable
        onPress={openDirections}
        accessibilityRole="link"
        accessibilityLabel={`Directions to ${dest.label}`}
        accessibilityHint="Opens your maps app"
        style={({ pressed }) => [styles.directions, pressed && styles.pressed]}
      >
        <Ionicons name="navigate-outline" size={18} color={COLOR.ink} accessibilityElementsHidden importantForAccessibility="no" />
        <BodyStrong>Directions</BodyStrong>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: SPACE.s3 },
  place: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s4 },
  placeCopy: { flex: 1, gap: SPACE.s1 },
  directions: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s2,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLOR.ink,
    backgroundColor: COLOR.white,
  },
  pressed: { transform: [{ scale: 0.97 }] },
})
