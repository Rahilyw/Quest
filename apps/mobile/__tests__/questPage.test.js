'use strict'

/**
 * Quest page helpers. Run: node apps/mobile/__tests__/questPage.test.js
 */

const assert = require('assert')
const fs = require('fs')
const path = require('path')
const {
  questSteps,
  heroChips,
  destination,
  distanceAway,
  walkLine,
  directionsUrl,
  seeAllLabel,
  heroLayout,
  whereFacts,
} = require(path.join(__dirname, '../lib/questPage.js'))

const NB = ' '
const here = { lat: 48.4284, lng: -123.3656 }

let passed = 0
function check(name, fn) {
  try {
    fn()
    passed += 1
    console.log(`  ok  ${name}`)
  } catch (err) {
    console.error(`  FAIL ${name}`)
    throw err
  }
}

const circle = {
  title: 'Sunrise at Clover Point',
  description: 'Catch the sunrise.',
  geofence_type: 'circle',
  lat: 48.41,
  lng: -123.32,
  xp_reward: 150,
  quest_geofences: [],
}

console.log('\n--- questPage: questSteps ---')
check('circle quest without an action phrase', () => {
  assert.deepStrictEqual(questSteps(circle, { boosted: false }), [
    { key: 'go', title: 'Get to the spot', body: 'Use the map below. The zone is where your photo counts.' },
    { key: 'do', title: 'Do the quest', body: 'Catch the sunrise.' },
    { key: 'prove', title: 'Snap it in the zone', body: `Your photo is the proof. +150${NB}XP lands right away.` },
  ])
})
check('action phrase becomes the do title, without a trailing period', () => {
  const steps = questSteps({ ...circle, action_phrase: 'Take a photo at the lighthouse.' }, { boosted: true })
  assert.strictEqual(steps[1].title, 'Take a photo at the lighthouse')
})
check('boost doubles the XP in the prove step', () => {
  assert.strictEqual(
    questSteps(circle, { boosted: true })[2].body,
    `Your photo is the proof. +300${NB}XP lands right away (2× today).`,
  )
})
check('anywhere quests', () => {
  const steps = questSteps({ ...circle, geofence_type: 'none' }, { boosted: false })
  assert.deepStrictEqual(steps[0], { key: 'go', title: 'Anywhere in Victoria', body: 'No need to be anywhere specific.' })
  assert.strictEqual(steps[2].title, 'Snap it')
})
check('city-wide quests', () => {
  const steps = questSteps({ ...circle, geofence_type: 'city' }, { boosted: false })
  assert.strictEqual(steps[0].title, 'Anywhere in Victoria')
  assert.strictEqual(steps[0].body, 'Anywhere inside the city limits.')
})
check('multi-area quests count the spots', () => {
  const multi = {
    ...circle,
    geofence_type: 'multi',
    quest_geofences: [{ lat: 1, lng: 1 }, { lat: 2, lng: 2 }, { lat: 3, lng: 3 }],
  }
  assert.strictEqual(questSteps(multi, { boosted: false })[0].title, 'Get to any of the 3 spots')
})
check('blank description gives a null body, never an empty string', () => {
  assert.strictEqual(questSteps({ ...circle, description: '  ' }, { boosted: false })[1].body, null)
})

console.log('\n--- questPage: heroChips ---')
check('xp only', () => {
  assert.deepStrictEqual(heroChips({ xp_reward: 1280 }, { boosted: false }), [{ key: 'xp', label: `+1,280${NB}XP` }])
})
check('xp, boost, time and route length in order', () => {
  const labels = heroChips({ xp_reward: 200, duration_min: 45, distance_m: 4000 }, { boosted: true }).map((c) => c.label)
  assert.deepStrictEqual(labels, [`+200${NB}XP`, '2× today', `45${NB}min`, `4${NB}km`])
})
check('zero and null facts are dropped', () => {
  const keys = heroChips({ xp_reward: 200, duration_min: 0, distance_m: null }, { boosted: false }).map((c) => c.key)
  assert.deepStrictEqual(keys, ['xp'])
})

console.log('\n--- questPage: destination ---')
check('anywhere and city-wide quests have no destination', () => {
  assert.strictEqual(destination({ ...circle, geofence_type: 'none' }, null), null)
  assert.strictEqual(destination({ ...circle, geofence_type: 'city' }, here), null)
})
check('circle quest uses its own point and title', () => {
  assert.deepStrictEqual(destination(circle, null), { lat: 48.41, lng: -123.32, label: 'Sunrise at Clover Point' })
})
const multi = {
  ...circle,
  geofence_type: 'multi',
  lat: 0,
  lng: 0,
  quest_geofences: [
    { lat: 48.5, lng: -123.4, label: 'North spot' },
    { lat: 48.4285, lng: -123.3656, label: null },
    { lat: null, lng: null, label: 'x' },
  ],
}
check('multi picks the nearest area; a null label falls back to the title', () => {
  assert.deepStrictEqual(destination(multi, here), { lat: 48.4285, lng: -123.3656, label: 'Sunrise at Clover Point' })
})
check('multi without a position picks the first usable area', () => {
  assert.deepStrictEqual(destination(multi, null), { lat: 48.5, lng: -123.4, label: 'North spot' })
})
check('multi with no usable areas has no destination', () => {
  assert.strictEqual(destination({ ...circle, geofence_type: 'multi', quest_geofences: [] }, null), null)
})

console.log('\n--- questPage: distanceAway / walkLine ---')
check('distanceAway needs both a destination and a position', () => {
  assert.strictEqual(distanceAway(null, here), null)
  assert.strictEqual(distanceAway({ lat: 48.4284, lng: -123.3656, label: 'x' }, null), null)
  assert.strictEqual(distanceAway({ lat: 48.4284, lng: -123.3656, label: 'x' }, here), `0${NB}m away`)
})
check('walkLine', () => {
  assert.strictEqual(walkLine(null), null)
  assert.strictEqual(walkLine(30), 'Right around here')
  assert.strictEqual(walkLine(1200), `About 15${NB}min walk`)
  assert.strictEqual(walkLine(9000), null)
})

console.log('\n--- questPage: directionsUrl ---')
const d = { lat: 48.4, lng: -123.3, label: 'Bean & Co #2, Fan Tan' }
check('ios opens Apple Maps walking directions with an encoded label', () => {
  assert.strictEqual(
    directionsUrl('ios', d),
    'http://maps.apple.com/?daddr=48.4,-123.3&dirflg=w&q=Bean%20%26%20Co%20%232%2C%20Fan%20Tan',
  )
})
check('android opens a geo intent with an encoded label', () => {
  assert.strictEqual(directionsUrl('android', d), 'geo:0,0?q=48.4,-123.3(Bean%20%26%20Co%20%232%2C%20Fan%20Tan)')
})
check('web and anything else opens Google Maps walking directions', () => {
  const web = 'https://www.google.com/maps/dir/?api=1&destination=48.4,-123.3&travelmode=walking'
  assert.strictEqual(directionsUrl('web', d), web)
  assert.strictEqual(directionsUrl('windows', d), web)
})

console.log('\n--- questPage: seeAllLabel ---')
check('only past three photos', () => {
  assert.strictEqual(seeAllLabel(3), null)
  assert.strictEqual(seeAllLabel(23), 'See all 23')
})

console.log('\n--- questPage: heroLayout (title fits under the photo stack) ---')
check('short phone with the photo stack: title drops to 2 lines', () => {
  // iPhone SE: hero 374pt, 20pt inset so the bar sits at 28pt
  assert.strictEqual(heroLayout({ heroHeight: 374, barTop: 28, hasStack: true, chipCount: 1, fontScale: 1 }).titleLines, 2)
})
check('tall phone with the photo stack keeps 3 lines', () => {
  assert.strictEqual(heroLayout({ heroHeight: 455, barTop: 55, hasStack: true, chipCount: 1, fontScale: 1 }).titleLines, 3)
})
check('no photo stack frees the space for 3 lines', () => {
  assert.strictEqual(heroLayout({ heroHeight: 374, barTop: 28, hasStack: false, chipCount: 1, fontScale: 1 }).titleLines, 3)
})
check('larger text and wrapped chips shrink the budget, never below 1 line', () => {
  assert.strictEqual(heroLayout({ heroHeight: 374, barTop: 28, hasStack: true, chipCount: 1, fontScale: 1.2 }).titleLines, 2)
  assert.strictEqual(heroLayout({ heroHeight: 374, barTop: 28, hasStack: true, chipCount: 4, fontScale: 1 }).titleLines, 1)
  assert.strictEqual(heroLayout({ heroHeight: 300, barTop: 55, hasStack: true, chipCount: 4, fontScale: 2 }).titleLines, 1)
})
check('fade covers at least 60% of the photo and always the whole title block', () => {
  assert.strictEqual(heroLayout({ heroHeight: 455, barTop: 55, hasStack: true, chipCount: 1, fontScale: 1 }).fadeHeight, 273)
  const small = heroLayout({ heroHeight: 200, barTop: 20, hasStack: false, chipCount: 4, fontScale: 1.2 })
  assert.strictEqual(small.fadeHeight, 196)
})

console.log('\n--- questPage: whereFacts / edge-aware destination ---')
check('inside the zone: no distance or walk line to contradict it', () => {
  const dest = { lat: 48.43, lng: -123.37, label: 'x' }
  assert.deepStrictEqual(whereFacts(dest, here, true), { away: null, walk: null })
})
check('outside the zone: distance and walk line', () => {
  const dest = { lat: 48.4284, lng: -123.3656, label: 'x' }
  assert.deepStrictEqual(whereFacts(dest, here, false), { away: `0${NB}m away`, walk: 'Right around here' })
  assert.deepStrictEqual(whereFacts(dest, null, false), { away: null, walk: null })
})
check('multi picks the area whose zone edge is nearest, like the zone line', () => {
  const wide = { lat: 48.4311, lng: -123.3656, label: 'Big park', shape: 'circle', radius_meters: 280 }   // ~300 m to centre, ~20 m to edge
  const small = { lat: 48.4293, lng: -123.3656, label: 'Small spot', shape: 'circle', radius_meters: 0 } // ~100 m to centre
  const q = { ...circle, geofence_type: 'multi', quest_geofences: [small, wide] }
  assert.strictEqual(destination(q, here).label, 'Big park')
})

console.log('\n--- CI guard: node-tested libs avoid workspace packages ---')
check('questPage, geo and questList do not require @quest packages', () => {
  for (const file of ['questPage.js', 'geo.js', 'questList.js']) {
    const src = fs.readFileSync(path.join(__dirname, '../lib', file), 'utf8')
    assert.ok(!src.includes("require('@quest/"), `${file} requires a workspace package`)
  }
})

console.log(`\nquestPage: ${passed} passed`)
