import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CitySheet } from '@/components/thisweek/CitySheet'
import { PickedFromPill } from '@/components/thisweek/PickedFromPill'
import { StandingCard } from '@/components/thisweek/StandingCard'
import { WeekHeader } from '@/components/thisweek/WeekHeader'
import { WeekSentence } from '@/components/thisweek/WeekSentence'
import { useAuth } from '@/hooks/useAuth'
import { useBlockedUsers } from '@/hooks/useBlockedUsers'
import { useThisWeek } from '@/hooks/useThisWeek'
import { useUserCompletions } from '@/hooks/useUserCompletions'
import { TAB_BAR_CLEARANCE } from '@/lib/constants'
import { track } from '@/lib/analytics'
import { greetingName } from '@/lib/thisWeek'
import { COLOR, SPACE } from '@/lib/theme'

/**
 * This week (Cutouts canvas, Main board): the ink screen with the week's sentence,
 * your standing, and the paper "From the city" sheet.
 *
 * Parked for post-launch (2026-11-30): notifications bell (still on the City feed),
 * starter quest card, XP boost banner.
 */
export default function ThisWeekScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { profile } = useAuth()
  const { excludedQuestIds, loading: playedLoading } = useUserCompletions(profile?.id)
  const { blockedIds, loading: blockedLoading } = useBlockedUsers(profile?.id)
  const week = useThisWeek(
    profile?.id,
    excludedQuestIds,
    blockedIds,
    profile?.current_streak ?? 0,
    !playedLoading && !blockedLoading,
  )
  const name = greetingName(profile?.username)
  const ready = !week.loading && !week.error
  const [refreshKey, setRefreshKey] = useState(0)
  const onRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1)
    return week.refresh()
  }, [week.refresh])

  const seenDrop = useRef(false)
  useEffect(() => {
    if (week.loading || week.error || seenDrop.current) return
    seenDrop.current = true
    track('weekly_drop_seen', {
      new_count: week.newCount,
      ending_count: week.endingCount,
      source: 'this-week',
    })
  }, [week.loading, week.error, week.newCount, week.endingCount])

  const openQuests = () => router.push('/(tabs)/quests')
  const openFeed = () => router.push('/(tabs)/feed')

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={week.refreshing}
            onRefresh={onRefresh}
            tintColor={COLOR.white}
            colors={[COLOR.white]}
            progressViewOffset={insets.top}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.top, { paddingTop: insets.top + SPACE.s4 }]}>
          <WeekHeader now={new Date()} />
          <WeekSentence
            name={name}
            picked={week.picked}
            state={week.loading ? 'loading' : week.error ? 'error' : 'ready'}
            onOpen={(id) => router.push(`/quest/${id}?source=this-week`)}
            refreshKey={refreshKey}
          />
          {ready && week.picked.length > 0 ? (
            <PickedFromPill
              poolSize={week.poolSize}
              usedLocation={week.usedLocation}
              friends={week.friends}
              newCount={week.newCount}
              onOpenQuests={openQuests}
            />
          ) : null}
          {ready ? (
            <StandingCard standing={week.standing} onPress={() => router.push('/(tabs)/leaderboard')} />
          ) : null}
        </View>
        <CitySheet
          state={week.loading ? 'loading' : week.error ? 'error' : 'ready'}
          notes={week.notes}
          todayCount={week.todayCount}
          bottomInset={insets.bottom + TAB_BAR_CLEARANCE}
          onOpenFeed={openFeed}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.ink },
  content: { flexGrow: 1 },
  top: {
    paddingHorizontal: SPACE.s4,
    paddingBottom: SPACE.s4,
    gap: SPACE.s3,
  },
})
