# N0 Analytics Contract Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the typed, privacy-checked Wave 2 analytics events (flash, save, streak freeze) to the mobile wrapper, and write the PostHog dashboard spec the owner builds in O17. Feature cards N1–N4 then call these helpers and never edit `analytics.ts`.

**Architecture:** A plain-JS contract module (`lib/analyticsContract.js` plus a `.d.ts`, the same pattern as `sentryScrub.js`) holds the allowlist of properties for each Wave 2 event and a `sanitizeEventProps` filter. That makes the privacy rule testable with the repo's `node __tests__/*.test.js` harness. `lib/analytics.ts` gets the six new event names and one typed helper per event, and each helper sends only what the filter returns. Spec 04 records the events and the dashboards.

**Tech Stack:** TypeScript (Expo app), `posthog-react-native`, plain Node `assert` tests (no framework), Markdown specs.

**Spec:** `docs/design/BUILD-3-PLAN-2026-11-25.md`: card N0 in §5 "Card specs", the §5 row, §8 gates and §9 O17. Also read `docs/specs/04-analytics-instrumentation.md`, which this card updates.

## Global Constraints

- Base: `cursor/build-3` **after** `cursor/d-duo` and M5 have merged into it (§4 Wave 2 "Starts when"). The card branch is `claude/b3-n0-analytics`.
- The new events, verbatim from the spec: `flash_quest_seen`, `flash_quest_started`, `quest_saved`, `quest_unsaved`, `streak_freeze_earned`, `streak_freeze_used`. `party_*` already exist from D: `party_created`, `party_joined`, `party_expired`, plus `duo_completed`.
- "None of them may carry coordinates, photos, usernames or free text."
- "Feature cards only call these events; they never edit `analytics.ts`."
- No migrations (N0 is not in §6). No hosted-service calls: no PostHog API, no Supabase or Vercel MCP.
- §8 gates: `npm test --workspace mobile --ignore-scripts` and `cd apps/mobile && npx tsc --noEmit && npm run lint:tokens -- --strict`. The mobile test count never goes down.
- §8 stop condition 2: a file outside the §5 row stops the card. N0's row lists only `lib/analytics.ts` and Spec 04. Task 1 amends the row first, because N0 is coordinator-owned and the coordinator is the one who re-splits.
- No new test frameworks (DB3-8).

## Review Focus

1. **Bad `quest_id`:** a route param arrives as `string[]`, `undefined` or a non-UUID such as `'starter'`. Expected: no event is sent, nothing throws. *(Task 1 test "rejects missing or non-uuid quest_id")*
2. **Spread of a whole quest row:** a caller writes `trackQuestSaved({ ...quest, source })`, so `title`, `lat`, `lng` and `cover_url` ride along. Expected: only allowlisted keys go out. *(Task 1 test "drops keys not on the allowlist")*
3. **`minutes_left` at the edge:** the countdown hits a negative number, `NaN` or a fraction after expiry or clock skew. Expected: a fraction is floored, and a negative or non-finite value drops that one property while the event still goes. *(Task 1 test "minutes_left: floors fractions, drops negative and non-finite")*
4. **Unknown enum value:** `source` gets a string outside `QuestSource` (for example `'saved-folder'` from a new N2 screen). Expected: the property is dropped. It never passes through as free text. *(Task 1 test "drops enum values outside the list")*
5. **Opted out or no client:** the helpers are called before `setAnalyticsClient` or after `optOutAnalytics`. Expected: a no-op. *(Covered by routing every helper through `track()`. Task 2's text check asserts each helper calls `track(`.)*

---

### Task 1: Contract module and its privacy tests

**Files:**
- Create: `apps/mobile/lib/analyticsContract.js`
- Create: `apps/mobile/lib/analyticsContract.d.ts`
- Create: `apps/mobile/__tests__/analyticsContract.test.js`
- Modify: `apps/mobile/package.json`: append `&& node __tests__/analyticsContract.test.js` to the `test` script
- Modify: `docs/design/BUILD-3-PLAN-2026-11-25.md`: the §5 N0 row's "Owns these files" cell

**Interfaces:**
- Produces (CommonJS `module.exports`, typed in the `.d.ts`):
  - `type PropKind = 'uuid' | 'int' | 'bool' | readonly string[]` (an array means an enum)
  - `CONTRACT: Readonly<Record<ContractEvent, Readonly<Record<string, PropKind>>>>`
  - `REQUIRED: Readonly<Partial<Record<ContractEvent, readonly string[]>>>`
  - `FORBIDDEN_PROP_NAMES: readonly string[]`
  - `QUEST_SOURCES: readonly string[]`: the same values as `QuestSource` in `analytics.ts`, including `'unknown'`
  - `sanitizeEventProps(event: ContractEvent, props: unknown): Record<string, string | number | boolean> | null`
  - `type ContractEvent`: the six new names plus `party_created`, `party_joined`, `party_expired` and `duo_completed`

The contract (exact values):

| Event | Properties | Required |
|---|---|---|
| `flash_quest_seen` | `quest_id: uuid`, `minutes_left: int` | `quest_id` |
| `flash_quest_started` | `quest_id: uuid`, `minutes_left: int` | `quest_id` |
| `quest_saved` | `quest_id: uuid`, `source: QUEST_SOURCES` | `quest_id` |
| `quest_unsaved` | `quest_id: uuid`, `source: QUEST_SOURCES` | `quest_id` |
| `streak_freeze_earned` | `banked: int` | (none) |
| `streak_freeze_used` | `streak: int` | (none) |
| `party_created`, `party_joined`, `party_expired` | `quest_id: uuid` | `quest_id` |
| `duo_completed` | `quest_id: uuid`, `referral: bool` | `quest_id` |

`FORBIDDEN_PROP_NAMES`: `lat`, `lng`, `latitude`, `longitude`, `coords`, `location`, `photo`, `photo_url`, `image`, `url`, `selfie`, `username`, `display_name`, `email`, `text`, `body`, `caption`, `comment`, `title`, `name`.

Filter rules: `uuid` matches `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`. `int` is a finite number ≥ 0, floored. `bool` is `typeof === 'boolean'`. An enum value must be in the list. A value that fails its kind drops that key. A missing or failed required key returns `null`. Non-object `props` counts as `{}`. The function never throws.

- [ ] **Step 0: Check the precondition**

Run: `git fetch origin && git checkout cursor/build-3 && git grep -n "'duo_completed'" -- apps/mobile/lib/analytics.ts`
Expected: one match. If there's none, duo hasn't merged: **stop and report**, and don't build on `cursor/build-3` without it. Then run `git checkout -b claude/b3-n0-analytics`.

- [ ] **Step 1: Amend the §5 row**

In the N0 row of `BUILD-3-PLAN-2026-11-25.md`, change the "Owns these files" cell to: `lib/analytics.ts`, `lib/analyticsContract.js` and `.d.ts` (new), `__tests__/analyticsContract.test.js` (new), the mobile `test` script line, `docs/specs/04-analytics-instrumentation.md`.

- [ ] **Step 2: Write the failing test**

Use the harness style of `xpEvents.test.js` (`test(name, fn)`, `passed` counter, `ok N name` lines). Require `../lib/analyticsContract.js`. Define `const Q = '6f1c2a9e-1b2c-4d3e-8f00-0123456789ab'`.

```js
test('every Wave 2 and party event is in the contract', () => {
  for (const e of ['flash_quest_seen','flash_quest_started','quest_saved','quest_unsaved',
    'streak_freeze_earned','streak_freeze_used','party_created','party_joined','party_expired','duo_completed'])
    assert.ok(CONTRACT[e], e)
})
test('no contract property name is forbidden', () => {
  for (const [e, props] of Object.entries(CONTRACT))
    for (const k of Object.keys(props)) assert.ok(!FORBIDDEN_PROP_NAMES.includes(k), `${e}.${k}`)
})
test('no contract property is a free string', () => {
  for (const props of Object.values(CONTRACT))
    for (const kind of Object.values(props)) assert.ok(['uuid','int','bool'].includes(kind) || Array.isArray(kind))
})
test('rejects missing or non-uuid quest_id', () => {
  assert.strictEqual(sanitizeEventProps('quest_saved', {}), null)
  assert.strictEqual(sanitizeEventProps('quest_saved', { quest_id: 'starter' }), null)
  assert.strictEqual(sanitizeEventProps('quest_saved', { quest_id: [Q] }), null)
  assert.strictEqual(sanitizeEventProps('flash_quest_seen', undefined), null)
})
test('drops keys not on the allowlist', () => {
  assert.deepStrictEqual(
    sanitizeEventProps('quest_saved', { quest_id: Q, source: 'quests', title: 'Fan Tan Alley', lat: 48.4, lng: -123.3, cover_url: 'x' }),
    { quest_id: Q, source: 'quests' })
})
test('minutes_left: floors fractions, drops negative and non-finite', () => {
  assert.deepStrictEqual(sanitizeEventProps('flash_quest_seen', { quest_id: Q, minutes_left: 119.7 }), { quest_id: Q, minutes_left: 119 })
  assert.deepStrictEqual(sanitizeEventProps('flash_quest_seen', { quest_id: Q, minutes_left: -3 }), { quest_id: Q })
  assert.deepStrictEqual(sanitizeEventProps('flash_quest_seen', { quest_id: Q, minutes_left: NaN }), { quest_id: Q })
  assert.deepStrictEqual(sanitizeEventProps('flash_quest_seen', { quest_id: Q, minutes_left: '5' }), { quest_id: Q })
})
test('drops enum values outside the list', () => {
  assert.deepStrictEqual(sanitizeEventProps('quest_unsaved', { quest_id: Q, source: 'saved-folder' }), { quest_id: Q })
})
test('events with no required key send an empty object, not null', () => {
  assert.deepStrictEqual(sanitizeEventProps('streak_freeze_used', { streak: 4, username: 'x' }), { streak: 4 })
  assert.deepStrictEqual(sanitizeEventProps('streak_freeze_earned', null), {})
})
test('bool must be a real boolean', () => {
  assert.deepStrictEqual(sanitizeEventProps('duo_completed', { quest_id: Q, referral: 'true' }), { quest_id: Q })
})
test('QUEST_SOURCES matches the QuestSource union in analytics.ts', () => {
  const src = read('apps/mobile/lib/analytics.ts')
  const block = src.slice(src.indexOf('export type QuestSource'), src.indexOf('const QUEST_SOURCES'))
  const union = [...block.matchAll(/'([a-z_-]+)'/g)].map((m) => m[1])
  assert.deepStrictEqual([...QUEST_SOURCES].sort(), union.sort())
})
```

- [ ] **Step 3: Run it to watch it fail**

Run: `node apps/mobile/__tests__/analyticsContract.test.js`
Expected: FAIL, `Cannot find module '../lib/analyticsContract.js'`.

- [ ] **Step 4: Implement `analyticsContract.js` and `.d.ts`**

Follow the `sentryScrub.js` file shape (`'use strict'`, a doc comment naming card N0 and the privacy rule, `module.exports`). Freeze `CONTRACT` and its inner objects. Write the `.d.ts` to the Interfaces block above.

- [ ] **Step 5: Run the test to watch it pass, then add it to the suite**

Run: `node apps/mobile/__tests__/analyticsContract.test.js`
Expected: `ok 1` … `ok 10` and exit 0. Append the file to the `test` script in `apps/mobile/package.json`, then run `npm test --workspace mobile --ignore-scripts`. Expected: every file passes, and the total is the old count plus 10.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/lib/analyticsContract.js apps/mobile/lib/analyticsContract.d.ts apps/mobile/__tests__/analyticsContract.test.js apps/mobile/package.json docs/design/BUILD-3-PLAN-2026-11-25.md
git commit -m "feat(analytics): N0 Wave 2 event contract and privacy filter"
```

---

### Task 2: Typed helpers in `analytics.ts`

**Files:**
- Modify: `apps/mobile/lib/analytics.ts`: the `AnalyticsEvent` union, plus the new helpers after `trackXpBoostSeen`
- Test: `apps/mobile/__tests__/analyticsContract.test.js` (add Part 2 text checks)

**Interfaces:**
- Consumes: `sanitizeEventProps`, `CONTRACT` and `ContractEvent` from Task 1 (`import { sanitizeEventProps } from './analyticsContract'`)
- Produces (N1–N4 call exactly these):
  - `trackFlashQuestSeen(props: { quest_id: string; minutes_left: number }): void` (N1)
  - `trackFlashQuestStarted(props: { quest_id: string; minutes_left: number }): void` (N1)
  - `trackQuestSaved(props: { quest_id: string; source: QuestSource }): void` (N2)
  - `trackQuestUnsaved(props: { quest_id: string; source: QuestSource }): void` (N2)
  - `trackStreakFreezeEarned(props: { banked: number }): void` (N3)
  - `trackStreakFreezeUsed(props: { streak: number }): void` (N3)

- [ ] **Step 1: Write the failing text checks** (Part 2 of the same file, in the `profilePrivacy.test.js` text-check style)

```js
const analyticsSrc = read('apps/mobile/lib/analytics.ts')
const HELPERS = {
  trackFlashQuestSeen: 'flash_quest_seen', trackFlashQuestStarted: 'flash_quest_started',
  trackQuestSaved: 'quest_saved', trackQuestUnsaved: 'quest_unsaved',
  trackStreakFreezeEarned: 'streak_freeze_earned', trackStreakFreezeUsed: 'streak_freeze_used',
}
test('AnalyticsEvent union lists every contract event', () => {
  for (const e of Object.keys(CONTRACT)) assert.ok(analyticsSrc.includes(`| '${e}'`), e)
})
test('each Wave 2 helper exists, sanitizes, and goes through track()', () => {
  for (const [fn, event] of Object.entries(HELPERS)) {
    const start = analyticsSrc.indexOf(`export function ${fn}(`)
    assert.ok(start >= 0, fn)
    const body = analyticsSrc.slice(start, analyticsSrc.indexOf('\n}\n', start))
    assert.ok(body.includes(`sanitizeEventProps('${event}'`), `${fn} sanitizes`)
    assert.ok(body.includes(`track('${event}'`), `${fn} uses track`)
  }
})
```

- [ ] **Step 2: Run it to watch it fail**

Run: `node apps/mobile/__tests__/analyticsContract.test.js`
Expected: FAIL at `AnalyticsEvent union lists every contract event` with message `flash_quest_seen`.

- [ ] **Step 3: Implement**

Add the six names to `AnalyticsEvent` after `'duo_completed'`. Each helper is: `const p = sanitizeEventProps('<event>', props); if (p) track('<event>', p)`. Each gets a one-line doc comment that says who fires it (N1/N2/N3) and when. Leave the existing `party_*` call sites and `trackDuoCompleted` as they are. They are already privacy-safe, and the contract documents them.

- [ ] **Step 4: Run the gates**

Run: `npm test --workspace mobile --ignore-scripts`, then `cd apps/mobile && npx tsc --noEmit && npm run lint:tokens -- --strict`
Expected: all tests pass (old count + 12), `tsc` exits 0, and the token lint reports 0 raw tokens.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/lib/analytics.ts apps/mobile/__tests__/analyticsContract.test.js
git commit -m "feat(analytics): N0 typed helpers for flash, save and streak-freeze events"
```

---

### Task 3: Spec 04 events and the O17 dashboard spec

**Files:**
- Modify: `docs/specs/04-analytics-instrumentation.md`
- Test: `apps/mobile/__tests__/analyticsContract.test.js` (one text check)

**Interfaces:**
- Consumes: the contract table and helper names from Tasks 1–2.
- Produces: the dashboard list the owner builds in O17 and that Wave 3 gate readings use.

- [ ] **Step 1: Write the failing check**

```js
test('Spec 04 documents every contract event', () => {
  const spec = read('docs/specs/04-analytics-instrumentation.md')
  for (const e of Object.keys(CONTRACT)) assert.ok(spec.includes(`\`${e}\``), e)
  assert.ok(!/currently includes \d+ event names/.test(spec), 'stale event count removed')
})
```

Run: `node apps/mobile/__tests__/analyticsContract.test.js`. Expected: FAIL with message `flash_quest_seen`.

- [ ] **Step 2: Edit Spec 04**

- In §2, replace "currently includes 31 event names" with wording that has no number. The count goes stale with every card.
- Add **§2a "Wave 2 events (build 3, card N0)"**: the Task 1 contract table, plus columns for "Fired by" and "When". The values:
  - `flash_quest_seen`: N1, the first render of `FlashQuestCard` per session per quest.
  - `flash_quest_started`: N1, opening submit from a flash card.
  - `quest_saved` / `quest_unsaved`: N2, after the optimistic toggle. Not sent again on rollback.
  - `streak_freeze_earned`: N3, when the client first sees `streak_freezes` rise.
  - `streak_freeze_used`: N3, when the client first sees a freeze consumed. `streak` is the length it kept.
  - `party_*` and `duo_completed`: D, unchanged.
  - Then state the rule: helpers in `analytics.ts` only, properties filtered by `analyticsContract.js`, and feature cards never edit either file.
- Add **§3a "Wave 2 dashboards (owner step O17)"**, one numbered line each with its PostHog insight type:
  1. Flash conversion: funnel `flash_quest_seen` → `flash_quest_started` → `completion_verified`, matched on `quest_id`, within 24 h.
  2. Save-to-start: funnel `quest_saved` → `quest_started`, matched on `quest_id`, within 14 days, with the unsave rate beside it.
  3. Streak-freeze health: weekly trends of `streak_freeze_earned` and `streak_freeze_used`, plus the median `streak` on `streak_freeze_used`.
  4. Duo pull: funnel `party_created` → `party_joined` → `duo_completed`, broken down by `referral`.
  5. WAU: weekly unique users with any event, a line chart. This is the G2 gate reading (WAU > 100 for 2 weeks). G1's 35-live-quests gate is read from `/pilot`, not PostHog.

- [ ] **Step 3: Run the gates**

Run: `npm test --workspace mobile --ignore-scripts`
Expected: all pass (old count + 13).

- [ ] **Step 4: Commit**

```bash
git add docs/specs/04-analytics-instrumentation.md apps/mobile/__tests__/analyticsContract.test.js
git commit -m "docs(analytics): N0 Wave 2 events and O17 dashboard spec in Spec 04"
```

After the commit, the coordinator does the merge step: merge `claude/b3-n0-analytics` into `cursor/build-3`, re-run the §8 gates there, and add an N0 line to the build 3 log. N1–N4 start only after that.
