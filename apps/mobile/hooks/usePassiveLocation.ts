import { useCallback, useEffect, useState } from 'react'
import * as Location from 'expo-location'
import { ensureLocationPermission } from '@/lib/permissions'
import { withTimeout, type Coords } from '@/lib/questList'

/** A cached fix younger than this and within this accuracy is good enough for sorting. */
const CACHE_MAX_AGE_MS = 120_000
const CACHE_ACCURACY_M = 200
/** Never let a cold GPS fix hold the screen up longer than this. */
const FIX_TIMEOUT_MS = 8_000

export type PassiveLocationStatus = 'unknown' | 'granted' | 'denied'

/**
 * The player's position for sorting quests by distance. Never prompts on mount:
 * it only reads a position when permission was already granted. `request()` is
 * the one path that asks, and it runs from a tap.
 */
export function usePassiveLocation() {
  const [coords, setCoords] = useState<Coords | null>(null)
  const [status, setStatus] = useState<PassiveLocationStatus>('unknown')

  const read = useCallback(async () => {
    try {
      const cached = await Location.getLastKnownPositionAsync({
        maxAge: CACHE_MAX_AGE_MS,
        requiredAccuracy: CACHE_ACCURACY_M,
      })
      const position =
        cached ??
        (await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          FIX_TIMEOUT_MS,
          null,
        ))
      // No fix in time: keep the last known coords rather than dropping the distances.
      if (position) setCoords({ lat: position.coords.latitude, lng: position.coords.longitude })
    } catch {
      // Keep the last coords; a failed read should not blank the distances.
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const permission = await Location.getForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setStatus(permission.status === 'denied' ? 'denied' : 'unknown')
        setCoords(null)
        return
      }
      setStatus('granted')
      await read()
    } catch {
      setCoords(null)
    }
  }, [read])

  const request = useCallback(async () => {
    try {
      const granted = await ensureLocationPermission()
      setStatus(granted ? 'granted' : 'denied')
      if (granted) await read()
    } catch {
      setCoords(null)
    }
  }, [read])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { coords, status, request, refresh }
}
