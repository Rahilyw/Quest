'use strict'

/**
 * Feed logic: captions, reactions, stories, bubble copy. Run: node apps/mobile/__tests__/feed.test.js
 */

const { strictEqual, deepStrictEqual, ok } = require('assert')
const path = require('path')
const {
  REACTIONS,
  CAPTION_MAX,
  normalizeCaption,
  captionLength,
  captionCounter,
  bubbleCopy,
  reactionState,
  applyReaction,
  topReactions,
  reactionLabel,
  groupStories,
  defaultFeedMode,
  POST_SELECT,
  POST_SELECT_PRE_054,
  STORIES_SELECT,
  attachOwnSelfies,
  capCaptionInput,
} = require(path.join(__dirname, '../lib/feed.js'))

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

check('constants', () => {
  strictEqual(CAPTION_MAX, 140)
  deepStrictEqual(
    REACTIONS.map((r) => [r.kind, r.label, r.icon]),
    [
      ['heart', 'Love', 'heart'],
      ['fire', 'Fire', 'flame'],
      ['clap', 'Clap', 'hand-left'],
      ['go', 'I want to go', 'footsteps'],
    ],
  )
})

check('captions', () => {
  strictEqual(normalizeCaption('  Felt   unreal\n in the fog  '), 'Felt unreal in the fog')
  strictEqual(normalizeCaption('   '), null)
  strictEqual(normalizeCaption(null), null)
  strictEqual(normalizeCaption(undefined), null)
  strictEqual(captionLength('🔥'.repeat(140)), 140)
  strictEqual(normalizeCaption('🔥'.repeat(141)), '🔥'.repeat(140))
  strictEqual(captionCounter('a'.repeat(119)), null)
  strictEqual(captionCounter('a'.repeat(128)), '12 left')
  strictEqual(captionCounter('a'.repeat(140)), '0 left')
})

check('bubble copy', () => {
  strictEqual(bubbleCopy({ caption: 'Felt unreal', quest: { title: 'Run Dallas Road', action_phrase: null } }), 'Felt unreal')
  strictEqual(
    bubbleCopy({ caption: null, quest: { title: 'Run Dallas Road', action_phrase: 'ran the waterfront loop.' } }),
    'Ran the waterfront loop',
  )
  strictEqual(bubbleCopy({ caption: null, quest: { title: 'Run Dallas Road', action_phrase: null } }), 'Run Dallas Road')
})

const s = reactionState({
  like_count: 3,
  reactions: [{ kind: 'fire' }, { kind: 'fire' }, { kind: 'go' }, { kind: 'bogus' }],
  viewer_liked: true,
  viewer_reactions: ['go'],
})

check('reaction state ignores unknown kinds', () => {
  deepStrictEqual(s.counts, { heart: 3, fire: 2, clap: 0, go: 1 })
  deepStrictEqual([...s.mine].sort(), ['go', 'heart'])
})

check('applyReaction is pure, idempotent, never negative', () => {
  const on = applyReaction(s, 'fire', true)
  strictEqual(on.counts.fire, 3)
  ok(on.mine.has('fire'))
  strictEqual(s.counts.fire, 2)
  ok(!s.mine.has('fire'))
  strictEqual(applyReaction(on, 'fire', true).counts.fire, 3)
  strictEqual(applyReaction(applyReaction(s, 'clap', false), 'clap', false).counts.clap, 0)
  strictEqual(applyReaction(s, 'heart', false).counts.heart, 2)
})

check('top reactions', () => {
  deepStrictEqual(topReactions(s), [{ kind: 'fire', count: 2 }, { kind: 'go', count: 1 }])
  deepStrictEqual(topReactions(reactionState({ like_count: 0, reactions: [], viewer_liked: false, viewer_reactions: [] })), [])
})

check('reaction labels', () => {
  strictEqual(reactionLabel('heart', 12, false), 'Love, 12')
  strictEqual(reactionLabel('go', 1, true), 'I want to go, 1, you reacted')
})

check('stories', () => {
  const now = new Date('2026-12-01T20:00:00Z')
  const row = (id, q, at, extra = {}) => ({
    id, quest_id: q, completed_at: at, user_id: 'u' + id, photo_url: 'p' + id, selfie_url: null,
    profile: { username: 'n' + id, avatar_url: null },
    quest: { title: 'T' + q, category: 'food', cutout_url: null, cover_image_url: null },
    ...extra,
  })
  const g = groupStories(
    [
      row('1', 'A', '2026-12-01T19:00:00Z'),
      row('2', 'B', '2026-12-01T18:00:00Z'),
      row('3', 'B', '2026-12-01T10:00:00Z'),
      row('4', 'C', '2026-11-30T19:59:59Z'),
      row('5', 'D', '2026-12-01T12:00:00Z', { quest: null }),
      row('6', 'E', '2026-12-01T12:00:00Z', { profile: null }),
    ],
    now,
  )
  deepStrictEqual(g.map((x) => [x.questId, x.count]), [['B', 2], ['A', 1]])
  deepStrictEqual(g[0].photos.map((p) => p.id), ['2', '3'])
  strictEqual(g[0].latestAt, '2026-12-01T18:00:00Z')
  strictEqual(g[0].title, 'TB')
  deepStrictEqual(g[0].photos[0], {
    id: '2', user_id: 'u2', username: 'n2', avatar_url: null, photo_url: 'p2', selfie_url: null,
    completed_at: '2026-12-01T18:00:00Z', like_count: 0,
  })
})

check('stories drop invalid dates', () => {
  const now = new Date('2026-12-01T20:00:00Z')
  const row = (id, q, at) => ({
    id, quest_id: q, completed_at: at, user_id: 'u' + id, photo_url: 'p' + id, selfie_url: null,
    profile: { username: 'n' + id, avatar_url: null },
    quest: { title: 'T' + q, category: 'food', cutout_url: null, cover_image_url: null },
  })
  const g = groupStories(
    [row('1', 'A', 'garbage'), row('2', 'B', null), row('3', 'C', '2026-12-01T19:00:00Z'), row('4', 'C', 'nope')],
    now,
  )
  deepStrictEqual(g.map((x) => [x.questId, x.count]), [['C', 1]])
  deepStrictEqual(g[0].photos.map((p) => p.id), ['3'])
})

check('selfies stay owner only: no feed or story select reads selfie_url (DZ-1)', () => {
  for (const sel of [POST_SELECT, POST_SELECT_PRE_054, STORIES_SELECT]) {
    strictEqual(typeof sel, 'string')
    ok(!sel.includes('selfie_url'), sel)
  }
})

check('a story never carries a selfie path, even if a row has one', () => {
  const now = new Date('2026-12-01T20:00:00Z')
  const g = groupStories(
    [
      {
        id: '1', quest_id: 'A', completed_at: '2026-12-01T19:00:00Z', user_id: 'u1', photo_url: 'p1',
        selfie_url: 'u1/A-x.jpg',
        profile: { username: 'n1', avatar_url: null },
        quest: { title: 'TA', category: 'food', cutout_url: null, cover_image_url: null },
      },
    ],
    now,
  )
  strictEqual(g[0].photos[0].selfie_url, null)
})

check('own selfies attach to the viewer\'s own posts only', () => {
  const posts = [
    { id: 'a', user_id: 'me', selfie_url: null },
    { id: 'b', user_id: 'them', selfie_url: null },
    { id: 'c', user_id: 'me', selfie_url: null },
  ]
  const out = attachOwnSelfies(posts, 'me', [
    { id: 'a', selfie_url: 'me/q-1.jpg' },
    { id: 'b', selfie_url: 'them/q-2.jpg' },
  ])
  deepStrictEqual(out.map((p) => p.selfie_url), ['me/q-1.jpg', null, null])
  deepStrictEqual(attachOwnSelfies(posts, undefined, [{ id: 'a', selfie_url: 'x' }]).map((p) => p.selfie_url), [null, null, null])
  deepStrictEqual(attachOwnSelfies(posts, 'me', null).map((p) => p.selfie_url), [null, null, null])
})

check('pre-054 feed select drops captions and reactions, keeps the rest', () => {
  ok(POST_SELECT.includes('caption'))
  ok(POST_SELECT.includes('completion_reactions'))
  ok(!POST_SELECT_PRE_054.includes('caption'))
  ok(!POST_SELECT_PRE_054.includes('completion_reactions'))
  for (const part of ['id', 'user_id', 'quest_id', 'photo_url', 'completed_at', 'completion_likes(count)', 'completion_comments(count)', 'action_phrase']) {
    ok(POST_SELECT_PRE_054.includes(part), part)
  }
})

check('caption input caps at 140 code points, not UTF-16 units', () => {
  const emoji = '\u{1F600}'
  strictEqual(capCaptionInput('hi'), 'hi')
  strictEqual(capCaptionInput(emoji.repeat(100)), emoji.repeat(100))
  strictEqual(capCaptionInput(emoji.repeat(141)), emoji.repeat(140))
  strictEqual(captionLength(capCaptionInput('a'.repeat(200))), CAPTION_MAX)
  strictEqual(capCaptionInput(''), '')
})

check('default tab', () => {
  strictEqual(defaultFeedMode(0), 'city')
  strictEqual(defaultFeedMode(3), 'following')
})

console.log(`\n${passed} feed checks passed`)
