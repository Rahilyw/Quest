export interface CapturedAttempt {
  attemptId: string
  lat: number
  lng: number
  accuracy: number | null
  capturedAt: string
}

export type InsertErrorKind = 'duplicate' | 'rate_limited' | 'outside_zone' | 'rejected' | 'network'

export function newAttemptId(now?: number, random?: () => number): string
export function placePhotoPath(userId: string, questId: string, attemptId: string): string
export function selfiePhotoPath(userId: string, questId: string, attemptId: string): string
export function captureAttempt(
  coords: { lat: number; lng: number; accuracy?: number | null } | null | undefined,
  now?: Date,
  makeId?: (now: number) => string,
): CapturedAttempt | null
export function classifyInsertError(
  error: { code?: string | null; message?: string | null; hint?: string | null; details?: string | null } | null | undefined,
): InsertErrorKind | null
export function isMissingCaptionColumn(
  error: { code?: string | null; message?: string | null } | null | undefined,
): boolean
export function withoutCaption<T extends { caption?: unknown }>(row: T): Omit<T, 'caption'>
export function photoUrlMatchesPath(url: string | null | undefined, path: string): boolean
