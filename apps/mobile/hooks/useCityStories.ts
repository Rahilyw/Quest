import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { groupStories } from '@/lib/feed'
import type { StoryGroup, StoryRow } from '@/lib/feed'

export const STORIES_SELECT =
  'id, user_id, quest_id, photo_url, selfie_url, completed_at, profile:profiles!completions_user_id_fkey(username, avatar_url), quest:quests(title, category, cutout_url, cover_image_url)'

export function useCityStories(viewerId: string | undefined, blockedIds: Set<string>) {
  const [stories, setStories] = useState<StoryGroup[]>([])
  const [loading, setLoading] = useState(true)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const refetch = useCallback(async () => {
    setLoading(true)
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { data } = await supabase
      .from('completions')
      .select(STORIES_SELECT)
      .eq('status', 'approved')
      .eq('hidden_pending_review', false)
      .gte('completed_at', since)
      .order('completed_at', { ascending: false })
      .limit(200)
    if (!mounted.current) return
    const rows = ((data ?? []) as unknown as StoryRow[]).filter((r) => !blockedIds.has(r.user_id))
    setStories(groupStories(rows, new Date()))
    setLoading(false)
  }, [viewerId, blockedIds])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { stories, loading, refetch }
}
