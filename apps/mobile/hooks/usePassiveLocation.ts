import { useCallback, useEffect, useState } from 'react'
import * as Location from 'expo-location'
import { ensureLocationPermission } from '@/lib/permissions'
import type { Coords } from '@/lib/questList'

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
      const last = await Location.getLastKnownPositionAsync()
      const position =
        last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude })
    } catch {
      setCoords(null)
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
