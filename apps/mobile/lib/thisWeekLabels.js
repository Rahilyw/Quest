'use strict'

/**
 * Copy and date helpers for the This week screen (Cutouts canvas, Main board).
 * Plain JS so __tests__/thisWeekLabels.test.js can run it in Node.
 */

const { NBSP, plural } = require('./copy.js')

const ZONE = 'America/Vancouver'
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function victoriaParts(now) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(now)
  const part = (type) => (parts.find((item) => item.type === type) || {}).value || ''
  return { weekday: part('weekday'), day: part('day'), month: part('month') }
}

/** "Mon 30 Nov", on the Victoria calendar day. */
function chipDate(now) {
  const { weekday, day, month } = victoriaParts(now)
  return `${weekday} ${day} ${month}`
}

/** Days until the week ends on Sunday, in Victoria: Sunday 0, Monday 6. */
function daysLeftInVictoria(now) {
  const index = WEEKDAYS.indexOf(victoriaParts(now).weekday)
  return index <= 0 ? 0 : 7 - index
}

/** "6 days left", "1 day left", "Last day". */
function chipDaysLeft(n) {
  return n <= 0 ? 'Last day' : `${plural(n, 'day')} left`
}

/** "Picked from 4 quests near you in Victoria". */
function pickedFromLabel(poolSize, usedLocation) {
  return `Picked from ${plural(poolSize, 'quest')}${usedLocation ? ' near you' : ''} in Victoria`
}

/** "12 completions today", "No completions yet today". */
function todayCountLabel(n) {
  return n > 0 ? `${plural(n, 'completion')} today` : 'No completions yet today'
}

/** "+150 XP" with a non-breaking space; thousands separated. */
function xpChipLabel(xp) {
  return `+${Number(xp).toLocaleString('en-CA')}${NBSP}XP`
}

/** "in 24 min", or "" when the duration is unknown. */
function durationTail(min) {
  return min != null && min > 0 ? `in ${min}${NBSP}min` : ''
}

/** "Hi Rahil! Today you could " (mockup copy, ruled 2026-11-30). */
function greetingLine(name) {
  return `Hi ${name}! Today you could `
}

/** Joiner before pick `index` of `count`: "A and B", "A, B, and C". */
function sentenceJoiner(index, count) {
  if (index === 0) return ''
  if (index < count - 1) return ', '
  return count === 2 ? ' and ' : ', and '
}

/** The city sheet's line when it has no rows to show; null when rows are shown. */
function cityEmptyLine(state, noteCount) {
  if (state === 'loading') return 'Loading the city…'
  if (state === 'error') return 'Couldn’t load the city. Pull to try again.'
  return noteCount > 0 ? null : 'Nobody’s posted today. Go be first.'
}

/** Standing card copy before you have a rank; keeps the streak nudge. */
function standingFallback(streakLine) {
  const lead = 'Finish a quest and you’ll show up this week.'
  return streakLine ? `${lead} ${streakLine}` : lead
}

module.exports = {
  sentenceJoiner,
  cityEmptyLine,
  standingFallback,
  chipDate,
  daysLeftInVictoria,
  chipDaysLeft,
  pickedFromLabel,
  todayCountLabel,
  xpChipLabel,
  durationTail,
  greetingLine,
}
