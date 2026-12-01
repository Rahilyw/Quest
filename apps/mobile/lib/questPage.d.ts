import type { Quest } from './types'

export type Step = { key: 'go' | 'do' | 'prove'; title: string; body: string | null }
export type Dest = { lat: number; lng: number; label: string }
export type Chip = { key: 'xp' | 'boost' | 'time' | 'length'; label: string }
type Coords = { lat: number; lng: number }

export function questSteps(quest: Quest, opts: { boosted: boolean }): Step[]
export function heroChips(
  quest: Pick<Quest, 'xp_reward' | 'duration_min' | 'distance_m'>,
  opts: { boosted: boolean },
): Chip[]
export function destination(quest: Quest, coords: Coords | null): Dest | null
export function distanceAway(dest: Dest | null, coords: Coords | null): string | null
export function walkLine(meters: number | null): string | null
export function whereFacts(dest: Dest | null, coords: Coords | null, inside: boolean): { away: string | null; walk: string | null }
export function heroLayout(opts: {
  heroHeight: number
  barTop: number
  hasStack: boolean
  chipCount: number
  fontScale: number
}): { titleLines: number; fadeHeight: number }
export function directionsUrl(os: string, dest: Dest): string
export function seeAllLabel(count: number): string | null
