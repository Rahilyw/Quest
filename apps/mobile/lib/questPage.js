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
      let best = Infinity
      for (const area of areas) {
        const d = haversineMeters(coords, { lat: area.lat, lng: area.lng })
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

function seeAllLabel(count) {
  return count > 3 ? `See all ${count}` : null
}

module.exports = { questSteps, heroChips, destination, distanceAway, walkLine, directionsUrl, seeAllLabel }
