import type { Quest } from './types'

export type SortMode = 'nearby' | 'popular' | 'new'
export type Coords = { lat: number; lng: number }
export type ListQuest = Quest & { distanceM: number | null; weekCount: number }
export type MapPoint = {
  questId: string
  areaId: string
  lat: number
  lng: number
  radius: number | null
  category: string
}
export type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }

export function distanceTo(quest: Quest, coords: Coords | null): number | null
export function decorate(quests: Quest[], coords: Coords | null, counts: Map<string, number>): ListQuest[]
export function effectiveSort(mode: SortMode, hasCoords: boolean): SortMode
export function sortQuests(rows: ListQuest[], mode: SortMode): ListQuest[]
export function filterQuests(rows: ListQuest[], opts: { category: string | null; query: string }): ListQuest[]
export function metaLine(row: Pick<ListQuest, 'distanceM' | 'duration_min'> & { geofence_type?: string | null }): string
export function footerLine(weekCount: number): string
export function mapCountLabel(total: number, filtered: boolean): string
export type LoadState = 'loading' | 'error' | 'ready'
export function mapPillLabel(total: number, filtered: boolean, state: LoadState): string | null
export function withTimeout<T, F>(promise: Promise<T>, ms: number, fallback: F): Promise<T | F>
export function emptyLine(query: string): string
export const cardLines: { readonly title: 1; readonly description: 2 }
export function mapPoints(quests: Quest[]): MapPoint[]
export function regionFor(points: Array<{ lat: number; lng: number }>, fallback: Coords): Region
