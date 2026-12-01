import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endsThisSunday, isNewThisWeek } from '@quest/geofence'
import { BrandText } from '@/components/BrandText'
import { QuestCard, QUEST_CARD_HEIGHT } from '@/components/quests/QuestCard'
import { QuestFilters } from '@/components/quests/QuestFilters'
import { QuestsMapPreview } from '@/components/quests/QuestsMapPreview'
import { BodyStrong, Small, Title } from '@/components/ui/Text'
import { usePassiveLocation } from '@/hooks/usePassiveLocation'
import { useQuests } from '@/hooks/useQuests'
import { useWeeklyQuestCounts } from '@/hooks/useWeeklyQuestCounts'
import { track } from '@/lib/analytics'
import { CITY, TAB_BAR_CLEARANCE } from '@/lib/constants'
import {
  decorate,
  effectiveSort,
  emptyLine,
  filterQuests,
  sortQuests,
  type ListQuest,
  type SortMode,
} from '@/lib/questList'
import { COLOR, RADIUS, SPACE, type CategoryKey } from '@/lib/theme'

const GAP = SPACE.s3

/**
 * Quests ("Your City!", Cutouts canvas Quests board): a map of every quest in view,
 * search with Nearby / Popular / New, category chips, and one standard card per quest.
 * Location is read only if already granted; the Nearby chip is the one place that asks.
 */
export default function QuestsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { quests, loading, error, refetch } = useQuests()
  const { counts, refresh: refreshCounts } = useWeeklyQuestCounts()
  const location = usePassiveLocation()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortMode>('nearby')
  const [category, setCategory] = useState<CategoryKey | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)

  const filtered = query.trim().length > 0 || category !== null
  const rows = useMemo(
    () =>
      sortQuests(
        filterQuests(decorate(quests, location.coords, counts), { category, query }),
        effectiveSort(sort, location.coords != null),
      ),
    [quests, location.coords, counts, category, query, sort],
  )

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      // Location refreshes alongside but never holds the spinner up.
      location.refresh()
      await Promise.all([refetch(), refreshCounts()])
    } finally {
      setRefreshing(false)
    }
  }, [refetch, refreshCounts, location.refresh])

  // Re-read position on every visit, e.g. back from Settings after turning location on.
  const refreshLocation = location.refresh
  useFocusEffect(
    useCallback(() => {
      refreshLocation()
    }, [refreshLocation]),
  )

  const seenDrop = useRef(false)
  useEffect(() => {
    if (loading || error || seenDrop.current) return
    seenDrop.current = true
    const now = new Date()
    track('weekly_drop_seen', {
      new_count: quests.filter((quest) => isNewThisWeek(quest, now)).length,
      ending_count: quests.filter((quest) => endsThisSunday(quest, now)).length,
      source: 'quests',
    })
  }, [loading, error, quests])

  const openQuest = useCallback((id: string) => router.push(`/quest/${id}?source=quests`), [router])
  const clearFilters = () => {
    setQuery('')
    setCategory(null)
  }

  const header = (
    <View style={styles.header} onLayout={(e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height)}>
      <BrandText size="header" color={COLOR.ink} style={styles.logo} accessibilityLabel="Quest" />
      <View style={styles.titleRow}>
        <Title style={styles.title}>Your City!</Title>
        <View style={styles.cityChip}>
          <View style={styles.cityDot} />
          <Small maxFontSizeMultiplier={1.3}>{CITY.name}</Small>
        </View>
      </View>
      <QuestsMapPreview
        quests={rows}
        filtered={filtered}
        state={loading ? 'loading' : error && quests.length === 0 ? 'error' : 'ready'}
        onOpenQuest={openQuest}
        onOpenMap={() => router.push('/(tabs)/map')}
      />
      <QuestFilters
        query={query}
        onQuery={setQuery}
        sort={sort}
        onSort={setSort}
        category={category}
        onCategory={setCategory}
        locationOff={location.status !== 'granted'}
        onEnableLocation={location.request}
      />
    </View>
  )

  const empty = loading && quests.length === 0 ? (
    <Small tone="soft" style={styles.note}>
      Finding quests…
    </Small>
  ) : error && quests.length === 0 ? (
    <View style={styles.empty}>
      <Small tone="soft">Couldn’t load quests. Check your signal and try again.</Small>
      <Pressable
        onPress={onRefresh}
        accessibilityRole="button"
        accessibilityLabel="Try again"
        style={({ pressed }) => [styles.inkButton, pressed && styles.inkPressed]}
      >
        <BodyStrong color={COLOR.white}>Try again</BodyStrong>
      </Pressable>
    </View>
  ) : quests.length === 0 ? (
    <View style={styles.empty}>
      <Small tone="soft">Nothing in Victoria yet. The next drop is Monday.</Small>
      <SuggestCard onPress={() => router.push('/suggest-quest')} />
    </View>
  ) : (
    <View style={styles.empty}>
      <Small tone="soft">{emptyLine(query)}</Small>
      <Pressable
        onPress={clearFilters}
        accessibilityRole="button"
        accessibilityLabel="Clear search and filters"
        style={({ pressed }) => [styles.inkButton, pressed && styles.inkPressed]}
      >
        <BodyStrong color={COLOR.white}>Clear</BodyStrong>
      </Pressable>
    </View>
  )

  return (
    <View style={styles.screen}>
      <FlatList<ListQuest>
        data={rows}
        keyExtractor={(row) => row.id}
        renderItem={({ item }) => <QuestCard row={item} onOpen={() => openQuest(item.id)} />}
        ItemSeparatorComponent={Separator}
        getItemLayout={(_, index) => ({
          length: QUEST_CARD_HEIGHT,
          offset: headerHeight + (QUEST_CARD_HEIGHT + GAP) * index,
          index,
        })}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          rows.length > 0 ? <SuggestCard onPress={() => router.push('/suggest-quest')} /> : undefined
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + SPACE.s2,
          paddingHorizontal: SPACE.s4,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
        }}
      />
    </View>
  )
}

function Separator() {
  return <View style={styles.separator} />
}

function SuggestCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Suggest a quest"
      style={({ pressed }) => [styles.suggest, pressed && styles.suggestPressed]}
    >
      <BodyStrong>Suggest a quest</BodyStrong>
      <Small tone="soft">If we publish it, the quest carries your name.</Small>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.paper },
  header: { gap: SPACE.s3, paddingBottom: SPACE.s4 },
  logo: { alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s3 },
  title: { flex: 1 },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    minHeight: 32,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLOR.rule,
    backgroundColor: COLOR.white,
  },
  cityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLOR.verified },
  separator: { height: GAP },
  note: { paddingVertical: SPACE.s6, textAlign: 'center' },
  empty: { alignItems: 'center', gap: SPACE.s3, paddingVertical: SPACE.s7 },
  inkButton: {
    minHeight: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    paddingHorizontal: SPACE.s6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inkPressed: { backgroundColor: COLOR.inkPressed, transform: [{ scale: 0.97 }] },
  suggest: {
    alignSelf: 'stretch',
    marginTop: SPACE.s5,
    minHeight: 72,
    borderRadius: RADIUS.card,
    backgroundColor: COLOR.paperDeep,
    padding: SPACE.s4,
    gap: SPACE.s1,
    justifyContent: 'center',
  },
  suggestPressed: { transform: [{ scale: 0.97 }] },
})
