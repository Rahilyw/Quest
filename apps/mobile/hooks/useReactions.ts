import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert } from 'react-native'
import { supabase } from '@/lib/supabase'
import { track } from '@/lib/analytics'
import { applyReaction } from '@/lib/feed'
import type { ReactionKind, ReactionState } from '@/lib/feed'
import { socialRateLimitMessage } from '@/lib/socialNotifications'
import type { FeedPost } from '@/hooks/useActivityFeed'

type WriteError = { code?: string; hint?: string | null } | null

export function useReactions(post: FeedPost, viewerId?: string) {
  const [state, setState] = useState<ReactionState>(post.reactions)
  const stateRef = useRef(state)
  const pending = useRef<Set<ReactionKind>>(new Set())
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    stateRef.current = post.reactions
    setState(post.reactions)
  }, [post.id, post.reactions])

  const commit = useCallback((next: ReactionState) => {
    stateRef.current = next
    if (mounted.current) setState(next)
  }, [])

  const write = useCallback(
    async (kind: ReactionKind, on: boolean): Promise<WriteError> => {
      const row = { completion_id: post.id, user_id: viewerId! }
      if (kind === 'heart') {
        if (on) return (await supabase.from('completion_likes').insert(row)).error
        return (
          await supabase
            .from('completion_likes')
            .delete()
            .eq('completion_id', post.id)
            .eq('user_id', viewerId!)
        ).error
      }
      if (on) return (await supabase.from('completion_reactions').insert({ ...row, kind })).error
      return (
        await supabase
          .from('completion_reactions')
          .delete()
          .eq('completion_id', post.id)
          .eq('user_id', viewerId!)
          .eq('kind', kind)
      ).error
    },
    [post.id, viewerId]
  )

  const set = useCallback(
    async (kind: ReactionKind, on: boolean) => {
      if (!viewerId || pending.current.has(kind)) return
      if (stateRef.current.mine.has(kind) === on) return
      pending.current.add(kind)
      commit(applyReaction(stateRef.current, kind, on))

      let error = await write(kind, on)
      if (error?.code === '23505') error = null
      pending.current.delete(kind)

      if (error) {
        commit(applyReaction(stateRef.current, kind, !on))
        const limited = socialRateLimitMessage(error.hint)
        Alert.alert(limited ? 'Slow down' : 'Something went wrong', limited ?? 'Couldn’t save that. Try again.')
      } else if (kind === 'heart') {
        track(on ? 'post_liked' : 'post_unliked')
      }
    },
    [viewerId, write, commit]
  )

  const toggle = useCallback(
    (kind: ReactionKind) => set(kind, !stateRef.current.mine.has(kind)),
    [set]
  )
  const setOn = useCallback((kind: ReactionKind) => set(kind, true), [set])

  return { state, toggle, setOn }
}
