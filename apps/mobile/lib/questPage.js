'use strict'

/**
 * Quest page: the three steps, the chips on the photo, where Directions points,
 * distance and walking time, and the maps URL. Plain CJS so node tests can require it;
 * it must not require workspace packages (CI runs node tests without installing).
 */

const { NBSP, haversineMeters, formatMeters } = require('./geo')
const { xpChipLabel } = require('./thisWeekLabels')

const CITY = 'Victoria'
const WALK_M_PER_MIN = 80
const HERE_M = 50
const MAX_WALK_MIN = 90

function finite(n) {
  return typeof n === 'number' && Number.isFinite(n)
}

function typeOf(quest) {
  return quest.geofence_type || 'circle'
}

function usableAreas(quest) {
  return (quest.quest_geofences || []).filter((area) => finite(area.lat) && finite(area.lng))
}

function earnedXp(quest, boosted) {
  return (quest.xp_reward || 0) * (boosted ? 2 : 1)
}

function trimmed(text) {
  const t = String(text || '').trim()
  return t ? t : null
}

function questSteps(quest, opts) {
  const type = typeOf(quest)
  const anywhere = type === 'none' || type === 'city'

  let go
  if (type === 'none') go = { key: 'go', title: `Anywhere in ${CITY}`, body: 'No need to be anywhere specific.' }
  else if (type === 'city') go = { key: 'go', title: `Anywhere in ${CITY}`, body: 'Anywhere inside the city limits.' }
  else if (type === 'multi' && usableAreas(quest).length > 1) {
    go = {
      key: 'go',
      title: `Get to any of the ${usableAreas(quest).length} spots`,
      body: 'Use the map below. Any zone counts.',
    }
  } else {
    go = { key: 'go', title: 'Get to the spot', body: 'Use the map below. The zone is where your photo counts.' }
  }

  const phrase = trimmed(quest.action_phrase)
  const doStep = {
    key: 'do',
    title: phrase ? phrase.replace(/\.+$/, '') : 'Do the quest',
    body: trimmed(quest.description),
  }

  const xp = xpChipLabel(earnedXp(quest, opts.boosted))
  const prove = {
    key: 'prove',
    title: anywhere && type === 'none' ? 'Snap it' : 'Snap it in the zone',
    body: `Your photo is the proof. ${xp} lands right away${opts.boosted ? ' (2× today)' : ''}.`,
  }

  return [go, doStep, prove]
}

function heroChips(quest, opts) {
  const chips = [{ key: 'xp', label: xpChipLabel(quest.xp_reward || 0) }]
  if (opts.boosted) chips.push({ key: 'boost', label: '2× today' })
  if (finite(quest.duration_min) && quest.duration_min > 0) {
    chips.push({ key: 'time', label: `${quest.duration_min}${NBSP}min` })
  }
  if (finite(quest.distance_m) && quest.distance_m > 0) {
    chips.push({ key: 'length', label: formatMeters(quest.distance_m) })
  }
  return chips
}

/** Where Directions points: nearest area for multi, the quest's point otherwise; none for anywhere quests. */
function destination(quest, coords) {
  const type = typeOf(quest)
  if (type === 'none' || type === 'city') return null
  if (type === 'multi') {
    const areas = usableAreas(quest)
    if (!areas.length) return null
    let pick = areas[0]
    if (coords) {
      // Nearest zone edge, not centre, so it agrees with the zone line's "toward" spot.
      let best = Infinity
      for (const area of areas) {
        const radius = area.shape === 'circle' && finite(area.radius_meters) ? area.radius_meters : 0
        const d = Math.max(0, haversineMeters(coords, { lat: area.lat, lng: area.lng }) - radius)
        if (d < best) {
          best = d
          pick = area
        }
      }
    }
    return { lat: pick.lat, lng: pick.lng, label: trimmed(pick.label) || quest.title }
  }
  if (!finite(quest.lat) || !finite(quest.lng)) return null
  return { lat: quest.lat, lng: quest.lng, label: quest.title }
}

function distanceAway(dest, coords) {
  if (!dest || !coords) return null
  return `${formatMeters(haversineMeters(coords, dest))} away`
}

function walkLine(meters) {
  if (!finite(meters)) return null
  if (meters < HERE_M) return 'Right around here'
  const minutes = Math.ceil(meters / WALK_M_PER_MIN)
  if (minutes > MAX_WALK_MIN) return null
  return `About ${minutes}${NBSP}min walk`
}

function directionsUrl(os, dest) {
  const at = `${dest.lat},${dest.lng}`
  const label = encodeURIComponent(dest.label)
  if (os === 'ios') return `http://maps.apple.com/?daddr=${at}&dirflg=w&q=${label}`
  if (os === 'android') return `geo:0,0?q=${at}(${label})`
  return `https://www.google.com/maps/dir/?api=1&destination=${at}&travelmode=walking`
}

/** Distance and walk lines for Where; none when you're already in the zone, so they never contradict it. */
function whereFacts(dest, coords, inside) {
  if (inside || !dest || !coords) return { away: null, walk: null }
  return { away: distanceAway(dest, coords), walk: walkLine(haversineMeters(coords, dest)) }
}

const TITLE_LINE = 40
const TITLE_MAX_SCALE = 1.2
const BACK = 48
const BAR_GAP = 12
const STACK_STAGE = 80
const STACK_TAG = 8 + 22
const STACK_CLEAR = 8
const CHIP_ROW = 30
const CHIP_GAP = 8
const BLOCK_BOTTOM = 20
const BLOCK_GAP = 12
const FADE_MIN_SHARE = 0.6
const FADE_HEADROOM = 48

/**
 * How many title lines fit on the photo between the corner photo stack and the bottom,
 * and how tall the ink fade must be to sit under the whole title block.
 */
function heroLayout(opts) {
  const scale = Math.min(Math.max(opts.fontScale || 1, 1), TITLE_MAX_SCALE)
  const lineHeight = TITLE_LINE * scale
  const reservedTop = opts.hasStack
    ? opts.barTop + BACK + BAR_GAP + STACK_STAGE + STACK_TAG + STACK_CLEAR
    : opts.barTop + BACK + BAR_GAP
  const rows = opts.chipCount > 2 ? 2 : 1
  const chips = rows * CHIP_ROW + (rows - 1) * CHIP_GAP
  const reservedBottom = BLOCK_BOTTOM + chips + BLOCK_GAP
  const fit = Math.floor((opts.heroHeight - reservedTop - reservedBottom) / lineHeight)
  const titleLines = Math.max(1, Math.min(3, fit))
  const block = reservedBottom + titleLines * lineHeight + FADE_HEADROOM
  const fadeHeight = Math.min(opts.heroHeight, Math.max(Math.round(opts.heroHeight * FADE_MIN_SHARE), Math.round(block)))
  return { titleLines, fadeHeight }
}

function seeAllLabel(count) {
  return count > 3 ? `See all ${count}` : null
}

module.exports = {
  questSteps,
  heroChips,
  destination,
  distanceAway,
  walkLine,
  whereFacts,
  heroLayout,
  directionsUrl,
  seeAllLabel,
}
