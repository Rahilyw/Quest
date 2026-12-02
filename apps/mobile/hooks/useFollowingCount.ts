import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export function useFollowingCount(viewerId?: string) {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    if (!viewerId) {
      setCount(null)
      return
    }
    let cancelled = false
    supabase
      .from('follows')
      .select('following_id', { count: 'exact', head: true })
      .eq('follower_id', viewerId)
      .then(({ count: n }) => {
        if (!cancelled) setCount(n ?? 0)
      })
    return () => {
      cancelled = true
    }
  }, [viewerId])

  return { count }
}
