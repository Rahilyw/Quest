import { useCallback, useEffect, useState } from 'react'
import { currentWeekStart } from '@quest/geofence'
import { captureException } from '@/lib/sentry'
import { supabase } from '@/lib/supabase'

/**
 * Approved completions per quest since Monday 00:00 Victoria time, from public profiles.
 * Same rule as the quest page's weekly count, so the two numbers agree.
 * A failed read is reported to Sentry and leaves the map empty: the list still renders and Popular falls back to nearest.
 */
export function useWeeklyQuestCounts() {
  const [counts, setCounts] = useState<Map<string, number>>(() => new Map())

  const refresh = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('completions')
        .select('quest_id, profile:profiles!completions_user_id_fkey!inner(feed_public)')
        .eq('status', 'approved')
        .eq('profile.feed_public', true)
        .gte('completed_at', currentWeekStart(new Date()).toISOString())
      if (error) {
        captureException(error, { hook: 'useWeeklyQuestCounts' })
        return
      }
      const next = new Map<string, number>()
      for (const row of (data ?? []) as Array<{ quest_id: string | null }>) {
        if (!row.quest_id) continue
        next.set(row.quest_id, (next.get(row.quest_id) ?? 0) + 1)
      }
      setCounts(next)
    } catch (err) {
      // Network failure: keep the last counts.
      captureException(err, { hook: 'useWeeklyQuestCounts' })
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { counts, refresh }
}
