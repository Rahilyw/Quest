'use strict'

/**
 * This week copy helpers. Run: node apps/mobile/__tests__/thisWeekLabels.test.js
 */

const assert = require('assert')
const path = require('path')
const {
  chipDate,
  daysLeftInVictoria,
  chipDaysLeft,
  pickedFromLabel,
  todayCountLabel,
  xpChipLabel,
  durationTail,
  greetingLine,
  sentenceJoiner,
  cityEmptyLine,
  standingFallback,
} = require(path.join(__dirname, '../lib/thisWeekLabels.js'))

const NB = ' '

let passed = 0
function test(name, fn) {
  fn()
  passed += 1
  console.log(`ok ${passed} ${name}`)
}

// Monday 30 Nov 2026, 10:00 America/Vancouver
const NOW = new Date('2026-11-30T18:00:00.000Z')

test('chip date is weekday, day, month in Victoria', () => {
  assert.strictEqual(chipDate(NOW), 'Mon 30 Nov')
})

test('chip date uses the Victoria day, not UTC', () => {
  // Sun 6 Dec 22:30 Vancouver is already Mon 7 Dec in UTC
  assert.strictEqual(chipDate(new Date('2026-12-07T06:30:00.000Z')), 'Sun 6 Dec')
})

test('days left counts to Sunday in Victoria', () => {
  assert.strictEqual(daysLeftInVictoria(NOW), 6)
  assert.strictEqual(daysLeftInVictoria(new Date('2026-12-07T06:30:00.000Z')), 0)
})

test('chip days left pluralises and ends on Last day', () => {
  assert.strictEqual(chipDaysLeft(6), `6${NB}days left`)
  assert.strictEqual(chipDaysLeft(1), `1${NB}day left`)
  assert.strictEqual(chipDaysLeft(0), 'Last day')
  assert.strictEqual(chipDaysLeft(-1), 'Last day')
})

test('picked from label names Victoria and pluralises', () => {
  assert.strictEqual(pickedFromLabel(4, true), `Picked from 4${NB}quests near you in Victoria`)
  assert.strictEqual(pickedFromLabel(1, false), `Picked from 1${NB}quest in Victoria`)
})

test('today count label pluralises and handles zero', () => {
  assert.strictEqual(todayCountLabel(12), `12${NB}completions today`)
  assert.strictEqual(todayCountLabel(1), `1${NB}completion today`)
  assert.strictEqual(todayCountLabel(0), 'No completions yet today')
})

test('xp chip label has a plus, separators and NBSP', () => {
  assert.strictEqual(xpChipLabel(150), '+150 XP')
  assert.strictEqual(xpChipLabel(1280), '+1,280 XP')
})

test('duration tail with NBSP, empty when unknown', () => {
  assert.strictEqual(durationTail(24), 'in 24 min')
  assert.strictEqual(durationTail(null), '')
  assert.strictEqual(durationTail(0), '')
})

test('greeting line matches the mockup', () => {
  assert.strictEqual(greetingLine('Rahil'), 'Hi Rahil! Today you could ')
})

test('two picks join with plain and, three or more with a serial comma', () => {
  assert.strictEqual(sentenceJoiner(0, 2), '')
  assert.strictEqual(sentenceJoiner(1, 2), ' and ')
  assert.strictEqual(sentenceJoiner(1, 3), ', ')
  assert.strictEqual(sentenceJoiner(2, 3), ', and ')
})

test('city sheet never claims nobody posted while loading or failed', () => {
  assert.strictEqual(cityEmptyLine('loading', 0), 'Loading the city…')
  assert.strictEqual(cityEmptyLine('error', 0), 'Couldn’t load the city. Pull to try again.')
  assert.strictEqual(cityEmptyLine('ready', 0), 'Nobody’s posted today. Go be first.')
  assert.strictEqual(cityEmptyLine('ready', 3), null)
})

test('no rank yet still shows the streak', () => {
  assert.strictEqual(standingFallback(null), 'Finish a quest and you’ll show up this week.')
  assert.strictEqual(
    standingFallback(`Your streak is 6${NB}weeks.`),
    `Finish a quest and you’ll show up this week. Your streak is 6${NB}weeks.`,
  )
})

console.log(`\n${passed} passed`)
