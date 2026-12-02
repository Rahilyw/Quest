import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { reactionState } from '@/lib/feed'
import type { ReactionState } from '@/lib/feed'

export type FeedMode = 'city' | 'following'

export interface FeedPost {
  id: string
  user_id: string
  photo_url: string
  selfie_url: string | null
  caption: string | null
  completed_at: string
  user: {
    username: string
    level: number
    avatar_url: string | null
  }
  questId: string
  quest: {
    title: string
    xp_reward: number
    category: string
    cutout_url: string | null
    action_phrase: string | null
    cover_image_url: string | null
  }
  viewerReported: boolean
  comment_count: number
  reactions: ReactionState
}

const POST_SELECT =
  'id, user_id, quest_id, photo_url, selfie_url, caption, completed_at, profile:profiles!completions_user_id_fkey(username, level, avatar_url), quest:quests(title, xp_reward, category, cutout_url, action_phrase, cover_image_url), likes:completion_likes(count), comments:completion_comments(count), reactions:completion_reactions(kind)'

type Row = {
  id: string
  user_id: string
  quest_id: string
  photo_url: string
  selfie_url: string | null
  caption: string | null
  completed_at: string
  profile: { username: string; level: number; avatar_url: string | null } | null
  quest: {
    title: string
    xp_reward: number
    category: string
    cutout_url: string | null
    action_phrase: string | null
    cover_image_url: string | null
  } | null
  likes: { count: number }[]
  comments: { count: number }[]
  reactions: { kind: string }[] | null
}

async function fetchViewerLikes(viewerId: string | undefined, postIds: string[]) {
  if (!viewerId || postIds.length === 0) return new Set<string>()
  const { data } = await supabase
    .from('completion_likes')
    .select('completion_id')
    .eq('user_id', viewerId)
    .in('completion_id', postIds)
  return new Set((data ?? []).map((r) => r.completion_id))
}

async function fetchViewerReactions(viewerId: string | undefined, postIds: string[]) {
  const byPost = new Map<string, string[]>()
  if (!viewerId || postIds.length === 0) return byPost
  const { data } = await supabase
    .from('completion_reactions')
    .select('completion_id, kind')
    .eq('user_id', viewerId)
    .in('completion_id', postIds)
  for (const r of data ?? []) {
    byPost.set(r.completion_id, [...(byPost.get(r.completion_id) ?? []), r.kind])
  }
  return byPost
}

export function useActivityFeed(
  viewerId: string | undefined,
  blockedIds: Set<string>,
  mode: FeedMode = 'city',
  limit = 20
) {
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const reportedIdsRef = useRef<Set<string>>(new Set())
  /** Bumped on every refetch so a slower, older request (another mode) can't overwrite a newer one. */
  const requestRef = useRef(0)

  const fetchPage = useCallback(
    async (cursor: string | null): Promise<{ posts: FeedPost[]; hasMore: boolean }> => {
      let followingIds: string[] | null = null
      if (mode === 'following') {
        if (!viewerId) return { posts: [], hasMore: false }
        const { data } = await supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', viewerId)
        followingIds = (data ?? []).map((r) => r.following_id)
        if (followingIds.length === 0) return { posts: [], hasMore: false }
      }

      let query = supabase
        .from('completions')
        .select(POST_SELECT)
        .eq('status', 'approved')
        .eq('hidden_pending_review', false)
        .order('completed_at', { ascending: false })
        .limit(limit)
      if (cursor) query = query.lt('completed_at', cursor)
      if (followingIds) query = query.in('user_id', followingIds)

      const { data } = await query
      const rows = (data ?? []) as unknown as Row[]
      const ids = rows.map((r) => r.id)
      const [viewerLiked, viewerReactions] = await Promise.all([
        fetchViewerLikes(viewerId, ids),
        fetchViewerReactions(viewerId, ids),
      ])

      const mapped = rows
        .filter((row) => row.profile && row.quest)
        .filter((row) => !blockedIds.has(row.user_id))
        .map((row) => ({
          id: row.id,
          user_id: row.user_id,
          questId: row.quest_id,
          photo_url: row.photo_url,
          selfie_url: row.selfie_url,
          caption: row.caption,
          completed_at: row.completed_at,
          user: row.profile!,
          quest: row.quest!,
          viewerReported: reportedIdsRef.current.has(row.id),
          comment_count: row.comments?.[0]?.count ?? 0,
          reactions: reactionState({
            like_count: row.likes?.[0]?.count ?? 0,
            reactions: row.reactions ?? [],
            viewer_liked: viewerLiked.has(row.id),
            viewer_reactions: viewerReactions.get(row.id) ?? [],
          }),
        }))

      return { posts: mapped, hasMore: rows.length === limit }
    },
    [viewerId, blockedIds, mode, limit]
  )

  const refetch = useCallback(async () => {
    const request = ++requestRef.current
    setLoading(true)

    if (viewerId) {
      const { data } = await supabase
        .from('completion_reports')
        .select('completion_id')
        .eq('reporter_id', viewerId)
      reportedIdsRef.current = new Set((data ?? []).map((r) => r.completion_id))
    }

    const page = await fetchPage(null)
    if (request !== requestRef.current) return
    setPosts(page.posts)
    setHasMore(page.hasMore)
    setLoading(false)
  }, [viewerId, fetchPage])

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore || posts.length === 0) return
    setLoadingMore(true)
    const request = requestRef.current
    const cursor = posts[posts.length - 1].completed_at
    const page = await fetchPage(cursor)
    if (request !== requestRef.current) {
      setLoadingMore(false)
      return
    }
    setPosts((prev) => {
      const seen = new Set(prev.map((p) => p.id))
      return [...prev, ...page.posts.filter((p) => !seen.has(p.id))]
    })
    setHasMore(page.hasMore)
    setLoadingMore(false)
  }, [loading, loadingMore, hasMore, posts, fetchPage])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { posts, loading, loadingMore, hasMore, refetch, loadMore }
}

export function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}
