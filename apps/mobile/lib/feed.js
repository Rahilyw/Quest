'use strict'

/**
 * City feed logic: captions, reactions, story grouping, bubble copy.
 * Pure CJS so node tests can run it without the workspace.
 */

const CAPTION_MAX = 140
const COUNTER_FROM = 120
const STORY_WINDOW_MS = 24 * 60 * 60 * 1000

const REACTIONS = [
  { kind: 'heart', label: 'Love', icon: 'heart' },
  { kind: 'fire', label: 'Fire', icon: 'flame' },
  { kind: 'clap', label: 'Clap', icon: 'hand-left' },
  { kind: 'go', label: 'I want to go', icon: 'footsteps' },
]
const KINDS = REACTIONS.map((r) => r.kind)

/*
 * Feed and story selects. None reads selfie_url: selfies are owner only
 * (DZ-1 / C-1), so the feed loads the viewer's own selfie paths separately
 * (attachOwnSelfies). POST_SELECT_PRE_054 is the fallback for a database
 * without migration 054 (no caption column, no completion_reactions table).
 */
const POST_BASE_FIELDS = 'id, user_id, quest_id, photo_url, completed_at'
const POST_EMBEDS =
  'profile:profiles!completions_user_id_fkey(username, level, avatar_url), quest:quests(title, xp_reward, category, cutout_url, action_phrase, cover_image_url), likes:completion_likes(count), comments:completion_comments(count)'
const POST_SELECT = `${POST_BASE_FIELDS}, caption, ${POST_EMBEDS}, reactions:completion_reactions(kind)`
const POST_SELECT_PRE_054 = `${POST_BASE_FIELDS}, ${POST_EMBEDS}`
const STORIES_SELECT =
  'id, user_id, quest_id, photo_url, completed_at, profile:profiles!completions_user_id_fkey(username, avatar_url), quest:quests(title, category, cutout_url, cover_image_url)'

function captionLength(s) {
  return [...s].length
}

function normalizeCaption(raw) {
  if (raw == null) return null
  const collapsed = String(raw).replace(/\s+/g, ' ').trim()
  if (!collapsed) return null
  return [...collapsed].slice(0, CAPTION_MAX).join('').trim()
}

/** Live cap for the caption field: 140 code points, so emoji count as one each. */
function capCaptionInput(text) {
  const chars = [...text]
  return chars.length > CAPTION_MAX ? chars.slice(0, CAPTION_MAX).join('') : text
}

function captionCounter(s) {
  const len = captionLength(s)
  return len < COUNTER_FROM ? null : `${Math.max(0, CAPTION_MAX - len)} left`
}

function phraseFor(quest) {
  const base = (quest.action_phrase || quest.title || '').trim().replace(/\.+$/, '')
  return base.charAt(0).toUpperCase() + base.slice(1)
}

function bubbleCopy(post) {
  return post.caption || phraseFor(post.quest)
}

function reactionState(row) {
  const counts = { heart: Math.max(0, row.like_count || 0), fire: 0, clap: 0, go: 0 }
  const mine = new Set()
  for (const r of row.reactions || []) {
    if (r.kind !== 'heart' && KINDS.includes(r.kind)) counts[r.kind] += 1
  }
  if (row.viewer_liked) mine.add('heart')
  for (const k of row.viewer_reactions || []) {
    if (KINDS.includes(k)) mine.add(k)
  }
  return { counts, mine }
}

function applyReaction(state, kind, on) {
  const counts = { ...state.counts }
  const mine = new Set(state.mine)
  if (on && !mine.has(kind)) {
    mine.add(kind)
    counts[kind] += 1
  } else if (!on && mine.has(kind)) {
    mine.delete(kind)
    counts[kind] = Math.max(0, counts[kind] - 1)
  }
  return { counts, mine }
}

function topReactions(state, n = 2) {
  return REACTIONS.filter((r) => r.kind !== 'heart' && state.counts[r.kind] > 0)
    .map((r, i) => ({ kind: r.kind, count: state.counts[r.kind], i }))
    .sort((a, b) => b.count - a.count || a.i - b.i)
    .slice(0, n)
    .map(({ kind, count }) => ({ kind, count }))
}

function reactionLabel(kind, count, mine) {
  const label = REACTIONS.find((r) => r.kind === kind).label
  return `${label}, ${count}${mine ? ', you reacted' : ''}`
}

function groupStories(rows, now) {
  const cutoff = now.getTime() - STORY_WINDOW_MS
  const byQuest = new Map()
  for (const r of rows) {
    if (!r.quest || !r.profile) continue
    if (!(new Date(r.completed_at).getTime() >= cutoff)) continue
    let g = byQuest.get(r.quest_id)
    if (!g) {
      g = {
        questId: r.quest_id,
        title: r.quest.title,
        category: r.quest.category,
        cutoutUrl: r.quest.cutout_url || null,
        coverUrl: r.quest.cover_image_url || null,
        count: 0,
        latestAt: r.completed_at,
        photos: [],
      }
      byQuest.set(r.quest_id, g)
    }
    g.photos.push({
      id: r.id,
      user_id: r.user_id,
      username: r.profile.username,
      avatar_url: r.profile.avatar_url,
      photo_url: r.photo_url,
      // Owner-only selfies never ride along with stories (DZ-1).
      selfie_url: null,
      completed_at: r.completed_at,
      like_count: 0,
    })
  }
  const time = (p) => new Date(p.completed_at).getTime()
  const groups = [...byQuest.values()]
  for (const g of groups) {
    g.photos.sort((a, b) => time(b) - time(a))
    g.count = g.photos.length
    g.latestAt = g.photos[0].completed_at
  }
  return groups.sort((a, b) => b.count - a.count || new Date(b.latestAt) - new Date(a.latestAt))
}

/**
 * Give the viewer's own posts their selfie path from `ownRows` (rows the viewer
 * read with `.eq('user_id', viewerId)`). Everyone else's posts get null.
 */
function attachOwnSelfies(posts, viewerId, ownRows) {
  const byId = new Map((ownRows || []).map((r) => [r.id, r.selfie_url]))
  return posts.map((p) => ({
    ...p,
    selfie_url: viewerId != null && p.user_id === viewerId ? byId.get(p.id) || null : null,
  }))
}

function defaultFeedMode(followingCount) {
  return followingCount > 0 ? 'following' : 'city'
}

module.exports = {
  REACTIONS,
  CAPTION_MAX,
  POST_SELECT,
  POST_SELECT_PRE_054,
  STORIES_SELECT,
  normalizeCaption,
  capCaptionInput,
  captionLength,
  captionCounter,
  bubbleCopy,
  reactionState,
  applyReaction,
  topReactions,
  reactionLabel,
  groupStories,
  attachOwnSelfies,
  defaultFeedMode,
}
