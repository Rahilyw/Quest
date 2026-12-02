/**
 * PostBubble: one completion in the Quest feed. A speech bubble in the quest's
 * category colour holding the instant photo, the quest sticker, a "Did <quest>"
 * chip that opens the quest, and the reaction bar. Menu, report, block, share,
 * comments and viewer behaviour came over from FeedBubble unchanged.
 */

import { useEffect, useState } from 'react'
import { Alert, Modal, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Avatar } from '@/components/Avatar'
import { CommentsSheet } from '@/components/CommentsSheet'
import { PhotoViewer } from '@/components/PhotoViewer'
import { ReportPostSheet } from '@/components/ReportPostSheet'
import { ShareStoryModal } from '@/components/ShareStoryModal'
import { Sticker, questStickerAlt } from '@/components/Sticker'
import { Body, BodyStrong, Micro, Name, Small } from '@/components/ui/Text'
import { InstantPhoto } from '@/components/feed/InstantPhoto'
import { ReactionBar, ReactionTray } from '@/components/feed/ReactionBar'
import type { FeedPost } from '@/hooks/useActivityFeed'
import type { QuestPhoto } from '@/hooks/useQuestPhotos'
import { useReactions } from '@/hooks/useReactions'
import { track } from '@/lib/analytics'
import { bubbleCopy, type ReactionKind } from '@/lib/feed'
import { reportErrorMessage, type ReportReason } from '@/lib/moderation'
import { ownSelfiePath } from '@/lib/ownSelfiePath'
import { formatRelativeTime } from '@/lib/relativeTime'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { supabase } from '@/lib/supabase'
import { xpChipLabel } from '@/lib/thisWeekLabels'
import { COLOR, getCategory, RADIUS, SHADOW, SPACE, withAlpha } from '@/lib/theme'

/** Each bubble tucks this far under the one above it. */
const OVERLAP = 14
/** Earlier bubbles sit on top: zIndex counts down from here by index. */
const Z_TOP = 1000
const AVATAR = 44
const MORE_HIT = 48
const TAIL = 16
const STICKER = 56
const STICKER_TILT = -8

export interface PostBubbleProps {
  post: FeedPost
  index: number
  isLast: boolean
  currentUserId?: string
  onReported?: (completionId: string) => void
  onBlocked?: (userId: string) => void
  /** Controlled reaction tray (the screen keeps one open at a time). Omit to let the bubble manage it. */
  trayOpen?: boolean
  onTrayChange?: (open: boolean) => void
}

export function PostBubble({
  post,
  index,
  isLast,
  currentUserId,
  onReported,
  onBlocked,
  trayOpen: trayOpenProp,
  onTrayChange,
}: PostBubbleProps) {
  const router = useRouter()
  const screen = useWindowDimensions()
  const cat = getCategory(post.quest.category)
  const { state: reactions, toggle, setOn } = useReactions(post, currentUserId)
  const [menuOpen, setMenuOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reported, setReported] = useState(post.viewerReported)
  const [commentCount, setCommentCount] = useState(post.comment_count)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [trayOpenInner, setTrayOpenInner] = useState(false)
  const trayOpen = trayOpenProp ?? trayOpenInner
  // Inner width of the bubble; the window estimate holds until the first layout.
  const [photoWidth, setPhotoWidth] = useState(() => Math.max(0, Math.round(screen.width - SPACE.s4 * 4)))
  const [bubbleHeight, setBubbleHeight] = useState(0)
  const [chipTop, setChipTop] = useState(0)

  const isOwnPost = currentUserId != null && post.user_id === currentUserId
  const canReact = currentUserId != null
  const copy = bubbleCopy(post)
  const zIndex = Math.max(1, Z_TOP - index)
  const tint = { fg: cat.onColor, chip: withAlpha(cat.onColor, 0.12) }
  const photo: QuestPhoto = {
    id: post.id,
    user_id: post.user_id,
    username: post.user.username,
    avatar_url: post.user.avatar_url,
    photo_url: post.photo_url,
    completed_at: post.completed_at,
    like_count: reactions.counts.heart,
    viewer_liked: reactions.mine.has('heart'),
  }

  useEffect(() => {
    setCommentCount(post.comment_count)
  }, [post.id, post.comment_count])

  function openProfile() {
    track('profile_opened', { self: isOwnPost, source: 'feed' })
    router.push(`/user/${post.user_id}`)
  }

  function openQuest() {
    router.push(`/quest/${post.questId}?source=feed`)
  }

  function setTrayOpen(open: boolean) {
    if (trayOpenProp === undefined) setTrayOpenInner(open)
    onTrayChange?.(open)
  }

  function pickReaction(kind: ReactionKind) {
    setTrayOpen(false)
    toggle(kind)
  }

  function onPhotoLayout(e: LayoutChangeEvent) {
    const w = Math.round(e.nativeEvent.layout.width)
    if (w > 0 && w !== photoWidth) setPhotoWidth(w)
  }

  async function submitReport(reason: ReportReason, details: string) {
    if (!currentUserId) return
    const { error } = await supabase.from('completion_reports').insert({
      completion_id: post.id,
      reporter_id: currentUserId,
      reason,
      details: details || null,
    })
    if (error) {
      Alert.alert('Report failed', reportErrorMessage(error.code, error.hint ?? undefined))
      if (error.code === '23505') {
        setReported(true)
        onReported?.(post.id)
      }
      return
    }
    setReported(true)
    onReported?.(post.id)
    track('post_reported', { reason })
  }

  function handleBlock() {
    setMenuOpen(false)
    if (!currentUserId) return
    Alert.alert(`Block @${post.user.username}?`, 'Their posts will disappear from your feed. You can unblock later in Settings.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('blocked_users').insert({
            blocker_id: currentUserId,
            blocked_id: post.user_id,
          })
          if (error && error.code !== '23505') {
            Alert.alert('Could not block user', error.message)
            return
          }
          track('user_blocked', { source: 'feed' })
          onBlocked?.(post.user_id)
        },
      },
    ])
  }

  if (reported) {
    return (
      <View style={[styles.reported, { zIndex }]}>
        <Small tone="soft">Reported. Thanks for keeping the city honest.</Small>
      </View>
    )
  }

  return (
    <View
      onLayout={(e) => setBubbleHeight(e.nativeEvent.layout.height)}
      style={[
        styles.bubble,
        SHADOW.stack,
        { backgroundColor: cat.color, zIndex, marginBottom: isLast ? SPACE.s4 : -OVERLAP },
      ]}
    >
      <View
        style={[styles.tail, { backgroundColor: cat.color }, index % 2 === 0 ? styles.tailRight : styles.tailLeft]}
      />

      <View style={styles.header}>
        <Pressable
          onPress={openProfile}
          accessibilityRole="button"
          accessibilityLabel={`${post.user.username}’s profile`}
          style={styles.who}
        >
          <View style={styles.avatarRing}>
            <Avatar username={post.user.username} uri={post.user.avatar_url} size={AVATAR} />
          </View>
          <View style={styles.whoText}>
            <Name color={cat.onColor} numberOfLines={1}>
              {post.user.username}
            </Name>
            <Micro color={cat.onColor}>{formatRelativeTime(post.completed_at)}</Micro>
          </View>
        </Pressable>
        {currentUserId ? (
          <Pressable
            onPress={() => setMenuOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="More"
            style={styles.more}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={cat.onColor} />
          </Pressable>
        ) : null}
      </View>

      <Body color={cat.onColor} numberOfLines={3}>
        {copy}
      </Body>

      <View style={styles.photoWrap} onLayout={onPhotoLayout}>
        <InstantPhoto
          photoUrl={post.photo_url}
          selfiePath={ownSelfiePath(isOwnPost, post.selfie_url)}
          width={photoWidth}
          label={`${post.user.username}’s proof photo, ${post.quest.title}`}
          onPress={() => setViewerOpen(true)}
          onDoubleTap={() => {
            if (canReact) setOn('heart')
          }}
        />
        <Sticker
          uri={post.quest.cutout_url}
          size={STICKER}
          tilt={STICKER_TILT}
          alt={questStickerAlt(post.quest)}
          style={styles.sticker}
        />
      </View>

      <View
        style={[styles.chipRow, post.quest.cutout_url ? styles.chipRowBesideSticker : null]}
        onLayout={(e) => setChipTop(e.nativeEvent.layout.y)}
      >
        <Pressable
          onPress={openQuest}
          accessibilityRole="link"
          accessibilityLabel={`Did ${post.quest.title}, ${xpChipLabel(post.quest.xp_reward)}. Open quest`}
          style={({ pressed }) => [styles.questChip, pressed && styles.pressed]}
        >
          <BodyStrong numberOfLines={1} style={styles.questTitle}>
            {`Did ${post.quest.title}`}
          </BodyStrong>
          <Micro tone="soft" tabular>
            {xpChipLabel(post.quest.xp_reward)}
          </Micro>
        </Pressable>
      </View>

      <ReactionBar
        state={reactions}
        onToggle={toggle}
        commentCount={commentCount}
        onComments={() => setCommentsOpen(true)}
        tint={tint}
        onOpenTray={() => setTrayOpen(true)}
        disabled={!canReact}
      />

      {trayOpen ? (
        <>
          <Pressable
            style={styles.trayBackdrop}
            onPress={() => setTrayOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close reactions"
          />
          <ReactionTray
            state={reactions}
            onPick={pickReaction}
            style={[styles.tray, { bottom: Math.max(0, bubbleHeight - chipTop) + SPACE.s2 }]}
          />
        </>
      ) : null}

      <PhotoViewer
        visible={viewerOpen}
        photos={[photo]}
        startIndex={0}
        questTitle={post.quest.title}
        onClose={() => setViewerOpen(false)}
        onStart={() => {
          setViewerOpen(false)
          router.push(`/quest/${post.questId}?source=feed`)
        }}
      />
      <CommentsSheet
        visible={commentsOpen}
        completionId={post.id}
        currentUserId={currentUserId}
        onClose={() => setCommentsOpen(false)}
        onCountChange={setCommentCount}
      />
      {isOwnPost ? (
        <ShareStoryModal
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          data={{
            photoUri: sizedImageUrl(post.photo_url, { width: 1080 }),
            questTitle: post.quest.title,
            username: post.user.username,
            level: post.user.level,
            xpReward: post.quest.xp_reward,
            completedAt: post.completed_at,
            category: post.quest.category,
            cutoutUrl: post.quest.cutout_url,
          }}
        />
      ) : null}
      <Modal transparent visible={menuOpen} animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          style={styles.backdrop}
          onPress={() => setMenuOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss post options"
        >
          <View style={styles.sheet}>
            {isOwnPost ? (
              <Pressable
                style={styles.sheetRow}
                onPress={() => {
                  setMenuOpen(false)
                  setShareOpen(true)
                }}
                accessibilityRole="button"
                accessibilityLabel="Share to your story"
              >
                <Body>Share to your story</Body>
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuOpen(false)
                    setReportOpen(true)
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Report post"
                >
                  <Body>Report post</Body>
                </Pressable>
                <Pressable
                  style={styles.sheetRow}
                  onPress={handleBlock}
                  accessibilityRole="button"
                  accessibilityLabel={`Block ${post.user.username}`}
                >
                  <Body>{`Block @${post.user.username}`}</Body>
                </Pressable>
              </>
            )}
          </View>
        </Pressable>
      </Modal>
      <ReportPostSheet
        visible={reportOpen}
        questTitle={post.quest.title}
        onClose={() => setReportOpen(false)}
        onSubmit={submitReport}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  bubble: {
    borderRadius: RADIUS.bubble,
    padding: SPACE.s4,
    marginHorizontal: SPACE.s4,
    gap: SPACE.s3,
  },
  tail: {
    position: 'absolute',
    bottom: -6,
    width: TAIL,
    height: TAIL,
    transform: [{ rotate: '45deg' }],
  },
  tailRight: { right: SPACE.s7 },
  tailLeft: { left: SPACE.s7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s2 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.s3, minHeight: MORE_HIT },
  avatarRing: {
    borderWidth: 2,
    borderColor: COLOR.white,
    borderRadius: AVATAR / 2 + 2,
  },
  whoText: { flex: 1, gap: 2 },
  more: {
    width: MORE_HIT,
    height: MORE_HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -SPACE.s2,
  },
  photoWrap: { width: '100%' },
  sticker: { position: 'absolute', right: -SPACE.s2, bottom: -SPACE.s4 },
  chipRow: { flexDirection: 'row' },
  /** Keeps a long quest title clear of the sticker hanging off the photo. */
  chipRowBesideSticker: { paddingRight: STICKER },
  questChip: {
    flexShrink: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    paddingHorizontal: SPACE.s4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.white,
  },
  questTitle: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  trayBackdrop: { ...StyleSheet.absoluteFill, borderRadius: RADIUS.bubble },
  tray: { position: 'absolute', left: SPACE.s4 },
  reported: { marginHorizontal: SPACE.s4, marginBottom: SPACE.s3, padding: SPACE.s3 },
  backdrop: { flex: 1, backgroundColor: COLOR.scrim, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLOR.paper,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    padding: SPACE.s4,
    paddingBottom: SPACE.s7,
  },
  sheetRow: { minHeight: 48, justifyContent: 'center' },
})
