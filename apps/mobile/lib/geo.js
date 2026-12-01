'use strict'

/**
 * Distance maths and formatting shared by node-tested libs (questList, questPage).
 * Same formula as @quest/geofence's haversineMeters, kept local because CI runs these
 * node tests without installing workspaces, so package imports do not resolve there.
 */

const NBSP = ' '

function haversineMeters(a, b) {
  const R = 6371000
  const toRad = (d) => (d * Math.PI) / 180
  const sinDLat = Math.sin(toRad(b.lat - a.lat) / 2)
  const sinDLng = Math.sin(toRad(b.lng - a.lng) / 2)
  const h = sinDLat * sinDLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/** "350 m", "1.6 km", "12 km", with a non-breaking space before the unit. */
function formatMeters(meters) {
  if (meters >= 1000) {
    const km = meters / 1000
    const rounded = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10
    return `${rounded}${NBSP}km`
  }
  return `${Math.round(meters)}${NBSP}m`
}

module.exports = { NBSP, haversineMeters, formatMeters }
