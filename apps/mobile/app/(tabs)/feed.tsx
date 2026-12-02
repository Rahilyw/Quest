/**
 * Quest feed: the wordmark and "Quest feed!" header with the notifications bell,
 * today's stories rail, the Following / City switch, and a virtualised stack of
 * PostBubbles. One reaction tray is open at a time; scrolling closes it.
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BrandText } from '@/components/BrandText'
import { PhotoViewer } from '@/components/PhotoViewer'
import { PostBubble } from '@/components/feed/PostBubble'
import { StoryRail } from '@/components/feed/StoryRail'
import { SkeletonBubbleStack } from '@/components/ui/SkeletonBubble'
import { Body, BodyStrong, Micro, Small, Title } from '@/components/ui/Text'
import { useActivityFeed, type FeedMode, type FeedPost } from '@/hooks/useActivityFeed'
import { useAuth } from '@/hooks/useAuth'
import { useBlockedUsers } from '@/hooks/useBlockedUsers'
import { useCityStories } from '@/hooks/useCityStories'
import { useFollowingCount } from '@/hooks/useFollowingCount'
import { useUnreadNotificationCount } from '@/hooks/useNotifications'
import { track } from '@/lib/analytics'
import { TAB_BAR_CLEARANCE } from '@/lib/constants'
import { defaultFeedMode } from '@/lib/feed'
import { formatBadgeCount } from '@/lib/socialNotifications'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'

const MODES: { key: FeedMode; label: string }[] = [
  { key: 'following', label: 'Following' },
  { key: 'city', label: 'City' },
]
/** Earlier cells sit above later ones so each bubble and its tail overlap the next. */
const Z_TOP = 1000
const MAX_SCALE = 1.3

type FeedCellProps = {
  index: number
  style?: StyleProp<ViewStyle>
  children?: ReactNode
  onLayout?: (event: LayoutChangeEvent) => void
  // Passed by VirtualizedList; kept out of the View so they never reach the DOM on web.
  item?: unknown
  cellKey?: string
}

function FeedCell({ index, style, children, onLayout, item: _item, cellKey: _cellKey, ...rest }: FeedCellProps) {
  const z = Math.max(1, Z_TOP - index)
  return (
    <View {...rest} onLayout={onLayout} style={[style, { zIndex: z, elevation: z }]}>
      {children}
    </View>
  )
}

export default function FeedScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { profile, loading: authLoading } = useAuth()
  const { blockedIds, refetch: refetchBlocks } = useBlockedUsers(profile?.id)
  const { count: followingCount } = useFollowingCount(profile?.id)
  const [mode, setMode] = useState<FeedMode | null>(null)
  const [openTrayId, setOpenTrayId] = useState<string | null>(null)
  const [storyQuestId, setStoryQuestId] = useState<string | null>(null)
  const { count: unreadCount, refetch: refetchUnread } = useUnreadNotificationCount(profile?.id)
  const { stories, refetch: refetchStories } = useCityStories(profile?.id, blockedIds)
  const { posts, loading, loadingMore, refetch, loadMore } = useActivityFeed(
    profile?.id,
    blockedIds,
    mode ?? 'city',
  )

  // Default once: Following when you follow someone, otherwise City. Never overrides a tap.
  useEffect(() => {
    if (mode !== null) return
    if (followingCount !== null) setMode(defaultFeedMode(followingCount))
    else if (!authLoading && !profile) setMode('city')
  }, [mode, followingCount, authLoading, profile])

  useFocusEffect(
    useCallback(() => {
      if (mode === null) return
      track('feed_viewed', { post_count: posts.length, mode })
    }, [posts.length, mode]),
  )

  useFocusEffect(
    useCallback(() => {
      refetchUnread()
    }, [refetchUnread]),
  )

  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([refetch(), refetchStories(), refetchUnread()])
    } finally {
      setRefreshing(false)
    }
  }, [refetch, refetchStories, refetchUnread])

  const selectMode = useCallback((next: FeedMode) => {
    setOpenTrayId(null)
    setMode(next)
  }, [])

  const story = storyQuestId !== null ? stories.find((s) => s.questId === storyQuestId) ?? null : null
  const showSkeleton = mode === null || (loading && posts.length === 0)

  const header = (
    <View style={styles.header}>
      <BrandText size="header" color={COLOR.ink} style={styles.logo} accessibilityLabel="Quest" />
      <View style={styles.titleRow}>
        <Title style={styles.title}>Quest feed!</Title>
        <Pressable
          onPress={() => router.push('/notifications')}
          accessibilityRole="button"
          accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          style={styles.bell}
        >
          <Ionicons name="notifications-outline" size={22} color={COLOR.ink} />
          {unreadCount > 0 ? (
            <View style={styles.bellDot}>
              <Micro color={COLOR.white}>{formatBadgeCount(unreadCount)}</Micro>
            </View>
          ) : null}
        </Pressable>
      </View>

      <StoryRail stories={stories} onOpen={(i) => setStoryQuestId(stories[i]?.questId ?? null)} />

      <View style={styles.modes} accessibilityRole="tablist">
        {MODES.map((tab) => {
          const selected = mode === tab.key
          return (
            <Pressable
              key={tab.key}
              onPress={() => selectMode(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`Show the ${tab.label} feed`}
              hitSlop={{ top: 4, bottom: 4 }}
              style={[styles.mode, selected && styles.modeOn]}
            >
              <Small color={selected ? COLOR.white : COLOR.ink} maxFontSizeMultiplier={MAX_SCALE}>
                {tab.label}
              </Small>
            </Pressable>
          )
        })}
      </View>
    </View>
  )

  const empty = showSkeleton ? (
    <SkeletonBubbleStack count={3} />
  ) : (
    <View style={styles.empty}>
      <Body tone="soft" style={styles.emptyCopy}>
        {mode === 'following'
          ? 'Follow people from the City tab and their quests land here.'
          : 'Nobody’s posted today. Go be first.'}
      </Body>
      <Pressable
        onPress={() => (mode === 'following' ? selectMode('city') : router.push('/quests'))}
        accessibilityRole="button"
        accessibilityLabel={mode === 'following' ? 'Browse the city' : 'Find a quest'}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
      >
        <BodyStrong color={COLOR.white}>{mode === 'following' ? 'Browse the city' : 'Find a quest'}</BodyStrong>
      </Pressable>
    </View>
  )

  const renderItem = ({ item, index }: { item: FeedPost; index: number }) => (
    <PostBubble
      post={item}
      index={index}
      isLast={index === posts.length - 1}
      currentUserId={profile?.id}
      trayOpen={openTrayId === item.id}
      onTrayChange={(open) => setOpenTrayId(open ? item.id : null)}
      onReported={() => refetch()}
      onBlocked={() => {
        refetchBlocks()
        refetch()
      }}
    />
  )

  return (
    <View style={styles.screen}>
      <FlatList
        data={showSkeleton ? [] : posts}
        keyExtractor={(post) => post.id}
        renderItem={renderItem}
        extraData={openTrayId}
        CellRendererComponent={FeedCell}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={COLOR.ink} style={styles.footer} /> : undefined
        }
        onEndReached={mode !== null ? loadMore : undefined}
        onEndReachedThreshold={0.5}
        onScrollBeginDrag={() => setOpenTrayId(null)}
        contentContainerStyle={{
          paddingTop: insets.top + SPACE.s5,
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLOR.ink} colors={[COLOR.ink]} />
        }
      />

      <PhotoViewer
        visible={story !== null}
        photos={story?.photos ?? []}
        startIndex={0}
        questTitle={story?.title ?? ''}
        onClose={() => setStoryQuestId(null)}
        onStart={() => {
          if (!story) return
          setStoryQuestId(null)
          router.push(`/quest/${story.questId}?source=feed`)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.paper },
  header: { gap: SPACE.s4, marginBottom: SPACE.s5 },
  logo: { alignSelf: 'center' },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s3,
    paddingHorizontal: SPACE.s4,
  },
  title: { flex: 1 },
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -SPACE.s2 },
  bellDot: {
    position: 'absolute',
    top: 6,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  modes: {
    flexDirection: 'row',
    marginHorizontal: SPACE.s4,
    padding: SPACE.s1,
    gap: SPACE.s1,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.paperDeep,
  },
  mode: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  modeOn: { backgroundColor: COLOR.ink },
  empty: { alignItems: 'flex-start', paddingHorizontal: SPACE.s4, gap: SPACE.s3, marginTop: SPACE.s2 },
  emptyCopy: { maxWidth: 320 },
  cta: {
    minHeight: 48,
    paddingHorizontal: SPACE.s5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPressed: { backgroundColor: COLOR.inkPressed, transform: [{ scale: 0.97 }] },
  footer: { marginTop: SPACE.s5 },
})
