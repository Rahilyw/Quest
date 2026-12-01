'use strict'

/**
 * Quests explore list: distance, sorting, filtering, labels and the map region.
 * Plain CJS so node tests can require it (see __tests__/questList.test.js).
 */

/**
 * Same formula as @quest/geofence's haversineMeters. Kept local because CI runs these node
 * tests without installing workspaces, so package imports do not resolve there.
 */
function haversineMeters(a, b) {
  const R = 6371000
  const toRad = (d) => (d * Math.PI) / 180
  const sinDLat = Math.sin(toRad(b.lat - a.lat) / 2)
  const sinDLng = Math.sin(toRad(b.lng - a.lng) / 2)
  const h = sinDLat * sinDLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

const NBSP = ' '
const CITY_LABEL = 'Victoria'
const MIN_DELTA = 0.02
const EMPTY_DELTA = 0.05
const REGION_PADDING = 1.3

const cardLines = Object.freeze({ title: 1, description: 2 })

function finite(n) {
  return typeof n === 'number' && Number.isFinite(n)
}

function areasWithPoints(quest) {
  return (quest.quest_geofences || []).filter((area) => finite(area.lat) && finite(area.lng))
}

/** Metres from the user to the quest, nearest area for multi; null for city-wide and anywhere quests. */
function distanceTo(quest, coords) {
  if (!coords) return null
  const type = quest.geofence_type || 'circle'
  if (type === 'city' || type === 'none') return null
  if (type === 'multi') {
    let best = null
    for (const area of areasWithPoints(quest)) {
      const d = haversineMeters(coords, { lat: area.lat, lng: area.lng })
      if (best === null || d < best) best = d
    }
    return best
  }
  if (!finite(quest.lat) || !finite(quest.lng)) return null
  return haversineMeters(coords, { lat: quest.lat, lng: quest.lng })
}

function decorate(quests, coords, counts) {
  return quests.map((quest) => ({
    ...quest,
    distanceM: distanceTo(quest, coords),
    weekCount: (counts && counts.get(quest.id)) || 0,
  }))
}

function effectiveSort(mode, hasCoords) {
  return mode === 'nearby' && !hasCoords ? 'new' : mode
}

function byNewest(a, b) {
  return String(b.created_at).localeCompare(String(a.created_at))
}

function byNearest(a, b) {
  const da = a.distanceM
  const db = b.distanceM
  if (da == null && db == null) return 0
  if (da == null) return 1
  if (db == null) return -1
  return da - db
}

function sortQuests(rows, mode) {
  const out = [...rows]
  if (mode === 'new') return out.sort(byNewest)
  if (mode === 'popular') {
    return out.sort((a, b) => (b.weekCount || 0) - (a.weekCount || 0) || byNearest(a, b) || byNewest(a, b))
  }
  return out.sort((a, b) => byNearest(a, b) || byNewest(a, b))
}

function fold(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

function filterQuests(rows, opts) {
  const category = opts.category || null
  const query = fold(opts.query).trim()
  return rows.filter((row) => {
    if (category && row.category !== category) return false
    if (!query) return true
    return [row.title, row.description, row.action_phrase].some((field) => fold(field).includes(query))
  })
}

function formatMeters(meters) {
  if (meters >= 1000) {
    const km = meters / 1000
    const rounded = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10
    return `${rounded}${NBSP}km`
  }
  return `${Math.round(meters)}${NBSP}m`
}

/**
 * "350 m · 12 min". "Anywhere in Victoria" only for city-wide and anywhere quests;
 * a placed quest with no distance (location off) shows just its duration, or nothing.
 */
function metaLine(row) {
  const type = row.geofence_type || 'circle'
  const parts = []
  if (type === 'city' || type === 'none') parts.push(`Anywhere in ${CITY_LABEL}`)
  else if (row.distanceM != null) parts.push(formatMeters(row.distanceM))
  if (finite(row.duration_min) && row.duration_min > 0) parts.push(`${row.duration_min}${NBSP}min`)
  return parts.join(' · ')
}

function footerLine(weekCount) {
  if (!weekCount) return 'Be the first this week'
  return weekCount === 1 ? '1 completion this week' : `${weekCount} completions this week`
}

function mapCountLabel(total, filtered) {
  const noun = total === 1 ? 'quest' : 'quests'
  if (filtered) return total === 0 ? 'No quests match' : `${total} ${noun} match`
  return total === 0 ? `No quests in ${CITY_LABEL} yet` : `${total} ${noun} in ${CITY_LABEL}`
}

/** The map pill: never claim the city is empty while quests are still loading or failed to load. */
function mapPillLabel(total, filtered, state) {
  if (total === 0 && state === 'loading') return 'Finding quests…'
  if (total === 0 && state === 'error') return null
  return mapCountLabel(total, filtered)
}

/** Resolve with the promise's value, or `fallback` if it rejects or takes longer than `ms`. */
function withTimeout(promise, ms, fallback) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(fallback)
      },
    )
  })
}

function emptyLine(query) {
  const q = String(query || '').trim()
  return q ? `No quests match “${q}”.` : 'No quests in this category yet.'
}

function mapPoints(quests) {
  const points = []
  for (const quest of quests) {
    const type = quest.geofence_type || 'circle'
    if (type === 'city' || type === 'none') continue
    if (type === 'multi') {
      for (const area of areasWithPoints(quest)) {
        points.push({
          questId: quest.id,
          areaId: area.id,
          lat: area.lat,
          lng: area.lng,
          radius: area.shape === 'circle' && finite(area.radius_meters) && area.radius_meters > 0 ? area.radius_meters : null,
          category: quest.category,
        })
      }
      continue
    }
    if (!finite(quest.lat) || !finite(quest.lng)) continue
    points.push({
      questId: quest.id,
      areaId: quest.id,
      lat: quest.lat,
      lng: quest.lng,
      radius: type === 'circle' && finite(quest.radius_meters) && quest.radius_meters > 0 ? quest.radius_meters : null,
      category: quest.category,
    })
  }
  return points
}

function regionFor(points, fallback) {
  if (!points.length) {
    return { latitude: fallback.lat, longitude: fallback.lng, latitudeDelta: EMPTY_DELTA, longitudeDelta: EMPTY_DELTA }
  }
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * REGION_PADDING, MIN_DELTA),
    longitudeDelta: Math.max((maxLng - minLng) * REGION_PADDING, MIN_DELTA),
  }
}

module.exports = {
  distanceTo,
  decorate,
  effectiveSort,
  sortQuests,
  filterQuests,
  metaLine,
  footerLine,
  mapCountLabel,
  mapPillLabel,
  withTimeout,
  emptyLine,
  cardLines,
  mapPoints,
  regionFor,
}
