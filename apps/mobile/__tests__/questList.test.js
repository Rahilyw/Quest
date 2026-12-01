'use strict'

/**
 * Quests explore list helpers. Run: node apps/mobile/__tests__/questList.test.js
 */

const assert = require('assert')
const path = require('path')
const {
  distanceTo,
  decorate,
  effectiveSort,
  sortQuests,
  filterQuests,
  metaLine,
  footerLine,
  mapCountLabel,
  emptyLine,
  cardLines,
  mapPoints,
  regionFor,
  mapPillLabel,
  withTimeout,
} = require(path.join(__dirname, '../lib/questList.js'))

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

function circleAt(lat, lng, extra = {}) {
  return {
    id: 'q',
    title: 'Quest',
    description: '',
    category: 'fitness',
    geofence_type: 'circle',
    lat,
    lng,
    radius_meters: 50,
    created_at: '2026-11-01T00:00:00Z',
    ...extra,
  }
}

/** A decorated row: id, distance, created date, weekly count. */
function r(id, distanceM, created = '2026-11-10', weekCount = 0) {
  return { id, distanceM, weekCount, created_at: `${created}T00:00:00Z`, duration_min: null }
}
const ids = (rows) => rows.map((row) => row.id)

console.log('\n--- questList: distanceTo ---')
check('no coords gives null', () => {
  assert.strictEqual(distanceTo(circleAt(48.4284, -123.3656), null), null)
})
check('same point is 0 m', () => {
  assert.strictEqual(Math.round(distanceTo(circleAt(48.4284, -123.3656), here)), 0)
})
check('city and anywhere quests have no distance', () => {
  assert.strictEqual(distanceTo(circleAt(48.43, -123.37, { geofence_type: 'city' }), here), null)
  assert.strictEqual(distanceTo(circleAt(48.43, -123.37, { geofence_type: 'none' }), here), null)
})
check('multi uses the nearest area with lat/lng', () => {
  const multi = circleAt(0, 0, {
    geofence_type: 'multi',
    quest_geofences: [
      { id: 'a', lat: 48.5, lng: -123.4 },
      { id: 'b', lat: 48.4285, lng: -123.3656 },
      { id: 'c', lat: null, lng: null },
    ],
  })
  assert.ok(distanceTo(multi, here) < 20)
})
check('multi with no usable areas is null', () => {
  const multi = circleAt(48.43, -123.37, { geofence_type: 'multi', quest_geofences: [{ id: 'c', lat: null, lng: null }] })
  assert.strictEqual(distanceTo(multi, here), null)
})

console.log('\n--- questList: decorate ---')
check('adds distance and weekly count, default 0', () => {
  const rows = decorate([circleAt(48.4284, -123.3656, { id: 'x' }), circleAt(48.43, -123.37, { id: 'y' })], here, new Map([['x', 4]]))
  assert.strictEqual(rows[0].weekCount, 4)
  assert.strictEqual(rows[1].weekCount, 0)
  assert.strictEqual(Math.round(rows[0].distanceM), 0)
})

console.log('\n--- questList: effectiveSort ---')
check('nearby without coords falls back to new', () => {
  assert.strictEqual(effectiveSort('nearby', false), 'new')
  assert.strictEqual(effectiveSort('nearby', true), 'nearby')
  assert.strictEqual(effectiveSort('popular', false), 'popular')
  assert.strictEqual(effectiveSort('new', false), 'new')
})

console.log('\n--- questList: sortQuests ---')
check('nearby: nulls last, ties newest first', () => {
  const rows = [r('far', 900), r('none', null), r('near', 100), r('nearNewer', 100, '2026-11-29')]
  assert.deepStrictEqual(ids(sortQuests(rows, 'nearby')), ['nearNewer', 'near', 'far', 'none'])
})
check('popular: count desc, then nearest', () => {
  const rows = [r('a', 500, undefined, 2), r('b', 100, undefined, 2), r('c', 50, undefined, 9)]
  assert.deepStrictEqual(ids(sortQuests(rows, 'popular')), ['c', 'b', 'a'])
})
check('popular with all-zero counts behaves like nearby', () => {
  assert.deepStrictEqual(ids(sortQuests([r('a', 500), r('b', 100)], 'popular')), ['b', 'a'])
})
check('new: newest first', () => {
  assert.deepStrictEqual(ids(sortQuests([r('old', 1, '2026-11-01'), r('new', 1, '2026-11-28')], 'new')), ['new', 'old'])
})
check('does not mutate its input', () => {
  const input = [r('x', 2), r('y', 1)]
  sortQuests(input, 'nearby')
  assert.deepStrictEqual(ids(input), ['x', 'y'])
})

console.log('\n--- questList: filterQuests ---')
const rows = [
  { id: 'otter', title: 'Find the Secret Brass Otter', description: 'Spot the bronze sculpture', category: 'social', action_phrase: null },
  { id: 'peacock', title: 'Beacon Hill Peacock Walk', description: 'Locate the peacocks', category: 'nature', action_phrase: null },
  { id: 'cafe', title: 'Morning run', description: 'Ends with a cafe crawl', category: 'food', action_phrase: null },
  { id: 'vinyl', title: 'Fan Tan Alley Hidden Vinyl', description: 'Dig for records', category: 'community', action_phrase: 'Snap a record sleeve' },
]
check('blank query and no category keeps everything', () => {
  assert.deepStrictEqual(ids(filterQuests(rows, { category: null, query: '   ' })), ids(rows))
})
check('category filters', () => {
  assert.deepStrictEqual(ids(filterQuests(rows, { category: 'nature', query: '' })), ['peacock'])
})
check('query ignores case and accents', () => {
  assert.deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'CAFÉ' })), ['cafe'])
})
check('query matches title and action phrase', () => {
  assert.deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'otter' })), ['otter'])
  assert.deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'snap' })), ['vinyl'])
})
check('category and query combine', () => {
  assert.deepStrictEqual(ids(filterQuests(rows, { category: 'food', query: 'otter' })), [])
})

console.log('\n--- questList: labels ---')
check('metaLine', () => {
  assert.strictEqual(metaLine({ distanceM: 350, duration_min: 12 }), `350${NB}m · 12${NB}min`)
  assert.strictEqual(metaLine({ distanceM: 1640, duration_min: null }), `1.6${NB}km`)
  assert.strictEqual(metaLine({ distanceM: 12400, duration_min: 30 }), `12${NB}km · 30${NB}min`)
  assert.strictEqual(metaLine({ distanceM: null, duration_min: 20, geofence_type: 'city' }), `Anywhere in Victoria · 20${NB}min`)
  assert.strictEqual(metaLine({ distanceM: null, duration_min: null, geofence_type: 'none' }), 'Anywhere in Victoria')
})
check('metaLine without location never says Anywhere for a placed quest', () => {
  assert.strictEqual(metaLine({ distanceM: null, duration_min: 20, geofence_type: 'circle' }), `20${NB}min`)
  assert.strictEqual(metaLine({ distanceM: null, duration_min: null, geofence_type: 'multi' }), '')
})
check('footerLine', () => {
  assert.strictEqual(footerLine(0), 'Be the first this week')
  assert.strictEqual(footerLine(1), '1 completion this week')
  assert.strictEqual(footerLine(18), '18 completions this week')
})
check('mapCountLabel', () => {
  assert.strictEqual(mapCountLabel(20, false), '20 quests in Victoria')
  assert.strictEqual(mapCountLabel(1, false), '1 quest in Victoria')
  assert.strictEqual(mapCountLabel(0, false), 'No quests in Victoria yet')
  assert.strictEqual(mapCountLabel(0, true), 'No quests match')
  assert.strictEqual(mapCountLabel(3, true), '3 quests match')
})
check('emptyLine', () => {
  assert.strictEqual(emptyLine('otter'), 'No quests match “otter”.')
  assert.strictEqual(emptyLine(''), 'No quests in this category yet.')
})
check('cardLines', () => {
  assert.deepStrictEqual(cardLines, { title: 1, description: 2 })
})

console.log('\n--- questList: map ---')
check('mapPoints per geofence type', () => {
  const pts = mapPoints([
    circleAt(48.42, -123.36, { id: 'c1', radius_meters: 75 }),
    circleAt(48.41, -123.35, { id: 'p1', geofence_type: 'polygon' }),
    circleAt(0, 0, {
      id: 'm1',
      geofence_type: 'multi',
      category: 'nature',
      quest_geofences: [
        { id: 'a1', shape: 'circle', lat: 48.4, lng: -123.3, radius_meters: 40 },
        { id: 'a2', shape: 'polygon', lat: 48.45, lng: -123.31, radius_meters: null },
        { id: 'a3', shape: 'circle', lat: null, lng: null, radius_meters: 40 },
      ],
    }),
    circleAt(48.43, -123.37, { id: 'city', geofence_type: 'city' }),
    circleAt(48.43, -123.37, { id: 'none', geofence_type: 'none' }),
  ])
  assert.deepStrictEqual(pts, [
    { questId: 'c1', areaId: 'c1', lat: 48.42, lng: -123.36, radius: 75, category: 'fitness' },
    { questId: 'p1', areaId: 'p1', lat: 48.41, lng: -123.35, radius: null, category: 'fitness' },
    { questId: 'm1', areaId: 'a1', lat: 48.4, lng: -123.3, radius: 40, category: 'nature' },
    { questId: 'm1', areaId: 'a2', lat: 48.45, lng: -123.31, radius: null, category: 'nature' },
  ])
})
check('regionFor with no points uses fallback at 0.05', () => {
  assert.deepStrictEqual(regionFor([], here), {
    latitude: 48.4284,
    longitude: -123.3656,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  })
})
check('regionFor pads 30% around the box', () => {
  const reg = regionFor([{ lat: 48.4, lng: -123.4 }, { lat: 48.46, lng: -123.3 }], here)
  assert.strictEqual(reg.latitude.toFixed(2), '48.43')
  assert.ok(reg.latitudeDelta >= 0.06 * 1.3 - 1e-9)
  assert.ok(reg.longitudeDelta >= 0.1 * 1.3 - 1e-9)
})
check('regionFor keeps a minimum zoom', () => {
  const reg = regionFor([{ lat: 48.43, lng: -123.36 }], here)
  assert.ok(reg.latitudeDelta >= 0.02)
  assert.ok(reg.longitudeDelta >= 0.02)
})

console.log('\n--- questList: map pill state ---')
check('mapPillLabel hides the empty-city line while loading or after an error', () => {
  assert.strictEqual(mapPillLabel(0, false, 'loading'), 'Finding quests…')
  assert.strictEqual(mapPillLabel(0, false, 'error'), null)
  assert.strictEqual(mapPillLabel(0, false, 'ready'), 'No quests in Victoria yet')
  assert.strictEqual(mapPillLabel(12, false, 'loading'), '12 quests in Victoria')
  assert.strictEqual(mapPillLabel(0, true, 'ready'), 'No quests match')
})

async function asyncChecks() {
  console.log('\n--- questList: withTimeout ---')
  const slow = new Promise((resolve) => setTimeout(() => resolve('late'), 200))
  assert.strictEqual(await withTimeout(slow, 20, 'fallback'), 'fallback')
  passed += 1
  console.log('  ok  withTimeout returns the fallback when the promise is slow')
  assert.strictEqual(await withTimeout(Promise.resolve('fast'), 50, 'fallback'), 'fast')
  passed += 1
  console.log('  ok  withTimeout returns the value when the promise is fast')
  assert.strictEqual(await withTimeout(Promise.reject(new Error('gps')), 50, 'fallback'), 'fallback')
  passed += 1
  console.log('  ok  withTimeout returns the fallback when the promise rejects')
}

asyncChecks()
  .then(() => console.log(`\nquestList: ${passed} passed`))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
