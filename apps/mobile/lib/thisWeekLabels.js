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

module.exports = {
  chipDate,
  daysLeftInVictoria,
  chipDaysLeft,
  pickedFromLabel,
  todayCountLabel,
  xpChipLabel,
  durationTail,
  greetingLine,
}
