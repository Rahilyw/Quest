import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endsThisSunday, formatDropLabel, isNewThisWeek, isQuestActive } from '@quest/geofence'
import { PhotoViewer } from '@/components/PhotoViewer'
import { QuestHero } from '@/components/questpage/QuestHero'
import { QuestHeroSkeleton } from '@/components/questpage/QuestHeroSkeleton'
import { QuestPhotos } from '@/components/questpage/QuestPhotos'
import { QuestSteps } from '@/components/questpage/QuestSteps'
import { QuestWhere } from '@/components/questpage/QuestWhere'
import type { ZoneKind } from '@/components/questpage/ZoneLine'
import { SkeletonFolder } from '@/components/ui/SkeletonFolder'
import { Body, BodyStrong, Heading, Micro, Small } from '@/components/ui/Text'
import { useGeofenceCheck } from '@/hooks/useGeofenceCheck'
import { useQuest } from '@/hooks/useQuests'
import { useQuestPhotos } from '@/hooks/useQuestPhotos'
import { useXpBoosts } from '@/hooks/useXpBoosts'
import { questSourceFromParam, track, trackXpBoostSeen } from '@/lib/analytics'
import { BYPASS_GEOFENCE, TAB_BAR_CLEARANCE } from '@/lib/constants'
import { ensureLocationPermission } from '@/lib/permissions'
import { questSteps } from '@/lib/questPage'
import { paramAsString } from '@/lib/routeParams'
import { COLOR, getCategory, RADIUS, SPACE, SPONSORED, withAlpha } from '@/lib/theme'
import { outsideZoneCopy } from '@/lib/zoneStatus'

const PHOTO_LIMIT = 24
const HERO_SHARE = 0.56
const SECTION_GAP = SPACE.s6 + SPACE.s1

type Coords = { lat: number; lng: number; accuracy: number | null }
type Permission = 'checking' | 'granted' | 'denied'

/**
 * The quest page (BRAND.md §7): a poster of the place with the title, XP and facts on the
 * photo, then how it works, where to go, any sponsor reward and other players' photos.
 * Every section leads to Start quest, which stays pinned at the bottom.
 */
export default function QuestDetail() {
  const { id, source } = useLocalSearchParams<{ id: string; source?: string }>()
  const questId = paramAsString(id) ?? null
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()
  const { quest, loading } = useQuest(id)
  const { photos, weeklyCount, loading: photosLoading, refetch } = useQuestPhotos(questId, PHOTO_LIMIT)
  const { questHasBoost, boosts } = useXpBoosts(!!questId)
  const [coords, setCoords] = useState<Coords | null>(null)
  const [permission, setPermission] = useState<Permission>('checking')
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const boostSeen = useRef(false)

  const { insideGeofence, requiresLocation } = useGeofenceCheck(quest, coords, BYPASS_GEOFENCE)

  const watchRef = useRef<Location.LocationSubscription | null>(null)

  const readLocation = useCallback(async (alive: () => boolean = () => true) => {
    const stopWatch = () => {
      watchRef.current?.remove()
      watchRef.current = null
    }
    const current = await Location.getForegroundPermissionsAsync()
    if (!alive()) return
    let granted = current.granted
    if (!granted && current.status === Location.PermissionStatus.UNDETERMINED) {
      const asked = await Location.requestForegroundPermissionsAsync()
      if (!alive()) return
      granted = asked.granted
    }
    if (!alive()) return
    if (!granted) {
      stopWatch()
      setPermission('denied')
      setCoords(null)
      return
    }
    setPermission('granted')
    const apply = (location: Location.LocationObject) => {
      setCoords({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
      })
    }
    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      if (!alive()) return
      apply(location)
    } catch {
      if (!alive()) return
      setCoords(null)
      return
    }
    try {
      stopWatch()
      const watch = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 20 },
        (fix) => {
          if (alive()) apply(fix)
        },
      )
      if (!alive()) {
        watch.remove()
        return
      }
      watchRef.current = watch
    } catch {
      // The first fix still stands if the watch cannot start.
    }
  }, [])

  useEffect(() => {
    if (!quest || !requiresLocation) return
    let cancelled = false
    const alive = () => !cancelled
    readLocation(alive)
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') readLocation(alive)
    })
    return () => {
      cancelled = true
      watchRef.current?.remove()
      watchRef.current = null
      sub.remove()
    }
  }, [quest?.id, requiresLocation, readLocation])

  useFocusEffect(
    useCallback(() => {
      if (!questId) return
      refetch()
    }, [questId, refetch]),
  )

  useEffect(() => {
    if (!quest) return
    const questSource = questSourceFromParam(source)
    const now = new Date()
    track('quest_viewed', {
      quest_id: quest.id,
      category: quest.category,
      is_sponsored: quest.is_sponsored,
      source: questSource,
      new_this_week: isNewThisWeek(quest, now),
      ends_sunday: endsThisSunday(quest, now),
    })
  }, [quest?.id, source])

  useEffect(() => {
    boostSeen.current = false
  }, [quest?.id])

  useEffect(() => {
    if (!quest || !questHasBoost(quest.id) || boostSeen.current) return
    boostSeen.current = true
    const questEvent = boosts.events.find((e) => e.quest_id === quest.id)
    trackXpBoostSeen(questEvent ? 'quest' : 'weekend')
  }, [quest?.id, boosts, questHasBoost])

  const startQuest = useCallback(() => {
    if (!quest || !isQuestActive(quest, new Date())) return
    setViewerIndex(null)
    router.push(`/submit/${quest.id}`)
  }, [quest, router])

  const askLocation = useCallback(() => {
    ensureLocationPermission().then((granted) => {
      if (granted) readLocation()
    })
  }, [readLocation])

  const heroHeight = Math.round(windowHeight * HERO_SHARE)
  const footerPad = Math.max(insets.bottom, SPACE.s3)

  if (loading) {
    return (
      <View style={styles.screen}>
        <QuestHeroSkeleton height={heroHeight} topInset={insets.top} onBack={() => router.back()} />
        <SkeletonFolder style={styles.skeleton} lines={3} />
      </View>
    )
  }

  if (!quest) {
    return (
      <View style={[styles.screen, styles.missing, { paddingTop: insets.top + SPACE.s6 }]}>
        <Heading>Quest not found</Heading>
        <Body tone="soft">This quest isn’t available right now. It may have ended, or it hasn’t dropped yet.</Body>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.missingBtn, pressed && styles.startPressed]}
        >
          <BodyStrong color={COLOR.white}>Go back</BodyStrong>
        </Pressable>
      </View>
    )
  }

  const category = getCategory(quest.category)
  const boosted = questHasBoost(quest.id)
  const now = new Date()

  let zone: ZoneKind | 'hidden' = 'hidden'
  let zoneText = ''
  if (requiresLocation) {
    if (permission === 'denied') {
      zone = 'denied'
      zoneText = 'Turn on location to check in'
    } else if (permission === 'checking' || !coords) {
      zone = 'checking'
      zoneText = 'Finding you…'
    } else if (insideGeofence) {
      zone = 'inside'
      zoneText = 'You’re in the zone'
    } else {
      zone = 'outside'
      zoneText = outsideZoneCopy(quest, coords)
    }
  }

  // BRAND.md 8b: outside the zone the primary button is disabled and the reason sits above it.
  const outsideZone = zone === 'outside'
  const live = isQuestActive(quest, now)
  const windowNote = live
    ? null
    : quest.active_from && new Date(quest.active_from) > now
      ? `Drops ${formatDropLabel(quest.active_from)}. It isn’t out yet.`
      : 'This quest has ended.'
  const disabled = outsideZone || !live
  const disabledReason = !live ? windowNote : outsideZone ? zoneText : null
  const endsSoon = live && endsThisSunday(quest, now)
  const footerHeight = SPACE.s3 + 52 + footerPad + (disabledReason ? 26 : 0)
  const contentBottom = Math.max(footerHeight, insets.bottom + TAB_BAR_CLEARANCE) + SPACE.s4
  const hasSticker = !!quest.cutout_url

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: contentBottom }}>
        <QuestHero
          quest={quest}
          boosted={boosted}
          height={heroHeight}
          topInset={insets.top}
          photos={photos}
          weeklyCount={weeklyCount}
          onBack={() => router.back()}
          onOpenPhotos={() => setViewerIndex(0)}
        />

        <View style={[styles.body, { paddingTop: hasSticker ? 36 : SPACE.s5 }]}>
          {quest.suggester_username || endsSoon || windowNote ? (
            <View style={styles.notes}>
              {quest.suggester_username ? <Small tone="soft">{`Quest by @${quest.suggester_username}`}</Small> : null}
              {endsSoon ? (
                <View style={styles.endsPill}>
                  <Micro color={COLOR.white}>Ends Sunday</Micro>
                </View>
              ) : null}
              {windowNote ? <Small>{windowNote}</Small> : null}
            </View>
          ) : null}

          <QuestSteps steps={questSteps(quest, { boosted })} color={category.color} />

          {/* Anywhere quests: step 1 already says it; a Where section would only repeat it. */}
          {quest.geofence_type !== 'none' ? (
            <QuestWhere quest={quest} coords={coords} zone={{ kind: zone, text: zoneText }} onAskLocation={askLocation} />
          ) : null}

          {quest.is_sponsored ? (
            <View style={styles.sponsor}>
              <Micro>{quest.sponsor_name ? `Sponsored by ${quest.sponsor_name}` : 'Sponsored'}</Micro>
              {quest.sponsor_reward ? <BodyStrong>{quest.sponsor_reward}</BodyStrong> : null}
            </View>
          ) : null}

          <QuestPhotos
            photos={photos}
            loading={photosLoading}
            onOpen={(index) => setViewerIndex(index)}
            onStart={startQuest}
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: footerPad }]}>
        {disabledReason ? (
          <Small tone="soft" style={styles.reason} numberOfLines={1}>
            {disabledReason}
          </Small>
        ) : null}
        <Pressable
          onPress={startQuest}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Start quest: ${quest.title}`}
          accessibilityHint={disabledReason ?? 'Takes you to the photo submission screen'}
          accessibilityState={{ disabled }}
          style={({ pressed }) => [styles.start, disabled && styles.startOff, pressed && !disabled && styles.startPressed]}
        >
          <BodyStrong color={disabled ? COLOR.inkSoft : COLOR.white}>{live ? 'Start quest' : 'Not available'}</BodyStrong>
          <Ionicons
            name="camera-outline"
            size={20}
            color={disabled ? COLOR.inkSoft : COLOR.white}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Pressable>
      </View>

      <PhotoViewer
        visible={viewerIndex != null && photos.length > 0}
        photos={photos}
        startIndex={viewerIndex ?? 0}
        questTitle={quest.title}
        onClose={() => setViewerIndex(null)}
        onStart={startQuest}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.paper },
  missing: { paddingHorizontal: SPACE.s5, gap: SPACE.s3 },
  missingBtn: {
    alignSelf: 'flex-start',
    marginTop: SPACE.s2,
    minHeight: 48,
    paddingHorizontal: SPACE.s5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeleton: { paddingHorizontal: SPACE.s4, paddingTop: SPACE.s5 },
  body: { paddingHorizontal: SPACE.s4, gap: SECTION_GAP },
  notes: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACE.s2, marginBottom: -SPACE.s3 },
  endsPill: {
    backgroundColor: COLOR.ink,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.s2,
    paddingVertical: SPACE.s1,
  },
  sponsor: {
    backgroundColor: withAlpha(SPONSORED.color, 0.18),
    borderWidth: 1,
    borderColor: SPONSORED.deep,
    borderRadius: RADIUS.card,
    padding: SPACE.s4,
    gap: SPACE.s1,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACE.s4,
    paddingTop: SPACE.s3,
    gap: SPACE.s2,
    backgroundColor: COLOR.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLOR.rule,
  },
  reason: { textAlign: 'center' },
  start: {
    minHeight: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.s2,
    paddingHorizontal: SPACE.s5,
  },
  startOff: { backgroundColor: COLOR.disabledFill },
  startPressed: { backgroundColor: COLOR.inkPressed, transform: [{ scale: 0.97 }] },
})
