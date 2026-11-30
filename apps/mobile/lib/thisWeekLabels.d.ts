/** Copy and date helpers for the This week screen. */
export function chipDate(now: Date): string
export function daysLeftInVictoria(now: Date): number
export function chipDaysLeft(n: number): string
export function pickedFromLabel(poolSize: number, usedLocation: boolean): string
export function todayCountLabel(n: number): string
export function xpChipLabel(xp: number): string
export function durationTail(min: number | null): string
export function greetingLine(name: string): string
export function sentenceJoiner(index: number, count: number): string
export function cityEmptyLine(state: 'loading' | 'error' | 'ready', noteCount: number): string | null
export function standingFallback(streakLine: string | null | undefined): string
