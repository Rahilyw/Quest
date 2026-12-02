# Quests Explore Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Quests tab as "Your City!": a map preview of quest pins and rings, search with Nearby / Popular / New sorting and category chips, and one standard-size card per quest with a Start button.

**Architecture:**
- **Pure logic, tested in node:** sorting, filtering, distance, labels and map region live in a CJS module, `lib/questList.js`, which has its own node tests.
- **Data hooks:** two thin hooks supply the user's position (without prompting) and this week's completion count for each quest.
- **Screen:** a FlatList of fixed-height `QuestCard`s. The header holds the logo, the map preview and the filters.

**Tech Stack:** Expo 58, React Native 0.88, expo-router, react-native-maps 1.29.11 (platform default provider), expo-location, Supabase JS, `@quest/geofence`.

**Spec:**
- The owner's brief and mockup from 2026-11-30, captured in Global Constraints below.
- The Cutouts canvas Quests board (artifact `5VpBZWZLqh9m2wQm848gKK`, `Quests.dc.html`) is the visual target.
- Owner decisions:
  - Map uses the platform default provider.
  - The category folders become filter chips.
  - Finding quests uses search plus Nearby / Popular / New tabs.
  - Start opens quest detail.

## Global Constraints

- **Branch:** `cursor/quests-explore`, cut from `cursor/this-week-cutouts`, which carries `xpChipLabel`, the `onInk*` tokens and the tab pill.
- **Header:**
  - The logo is `BrandText` ("Quest") at the top centre.
  - The title is `Title` "Your City!".
  - A city chip on the right shows a green dot (`COLOR.verified`) and "Victoria, BC" (`CITY.name`).
- **Map:**
  - The map is `react-native-maps` with the default provider (Apple Maps on iOS, Google Maps on Android). No new map library.
  - Each quest location gets a category-colour pin and a perimeter ring.
  - Ring fill is `withAlpha(category.color, 0.18)`, with stroke `category.deep` at width 1.5.
  - City-wide and anywhere quests (`geofence_type` `'city'` or `'none'`) get no pin.
- **Cards:**
  - Every card is exactly `QUEST_CARD_HEIGHT = 188` points tall at any content length.
  - Title is 1 line; description is 2 lines.
  - Photo is `88 × 88`, radius `RADIUS.control`, on the right.
  - The footer band is 48 points tall.
  - Card text uses `maxFontSizeMultiplier={1.3}` so cards stay uniform. The full facts go in `accessibilityLabel`.
- **Card chips:**
  - **Category chip:** background `withAlpha(cat.color, 0.22)`, 8-point dot in `cat.color`, label `cat.label` in ink.
  - **XP chip:** background `withAlpha(CATEGORY.fitness.color, 0.28)`, star icon in `CATEGORY.fitness.deep`, text `xpChipLabel(quest.xp_reward)`, for example "+150 XP".
- **Start button:** an ink pill reading "Start" with an arrow, 36 points tall and a 48-point hit area (hitSlop 6). It opens `/quest/${id}?source=quests`, the same as tapping the card.
- **Copy:** use a non-breaking space between number and unit ("350 m", "12 min"), via `formatDistance` and `NBSP`.
  - Meta line: `"<distance> · <duration>"`.
  - Anywhere quests: "Anywhere in Victoria".
  - Footer:
    - 0 completions: "Be the first this week"
    - 1 completion: "1 completion this week"
    - n completions: "18 completions this week"
- **Sorting:**
  - The default sort is Nearby, which needs a position: distance ascending, quests with no distance last, ties broken by newest first.
  - **Popular:** this week's completions, most first; ties nearest first, then newest.
  - **New:** `created_at`, newest first.
- **No location:**
  - Never prompt on mount. Read the position only if permission is already granted.
  - Without a position, Nearby falls back to New order and shows a "Turn on location for nearby quests" chip, which prompts when tapped.
- **Search:** case-insensitive and accent-insensitive. It matches `title`, `description` and `action_phrase`; the query is trimmed, and an empty query matches everything.
- **Filters:** the category chips are "All" plus the 5 categories, and a single chip is selected at a time. Search, category and sort all apply to both the list and the map pins.
- **Tab bar:** the Quests tab icon becomes `'compass-outline'`.
- **No new analytics events** (N0 analytics contract). Keep the existing `weekly_drop_seen` tracking with `source: 'quests'`.
- **Leave other screens alone:** `QuestRow` and `Folder` stay, because `app/category/[key].tsx` still uses them. The full map tab `app/(tabs)/map.tsx` is not changed beyond what Task 3 says.
- **Checks:** `npm run lint:tokens`, `npx tsc --noEmit` and `npm test` must pass in `apps/mobile`. Use tokens only: no raw hex outside `theme.ts`.

## Review Focus

1. **Long text at 130% Dynamic Type:** a long title or description must truncate, never push the card taller, and every card must be the same height. Pinned by the `cardLines` test in Task 1 and the visual check in Task 5.
2. **Location denied or unavailable:** the screen must not prompt on mount and must not crash. Nearby falls back to New order and the chip appears. Pinned by the `effectiveSort` tests in Task 1.
3. **Quests with no single point** (multi-area, city, anywhere): distance is the nearest area for multi, and `null` for city or none; null-distance quests sort last. Pinned by the `distanceTo` tests in Task 1.
4. **Filters that match nothing:** show "No quests match “<query>”." with a Clear button, and the map count reads "No quests match". Pinned by the `mapCountLabel` and `emptyLine` tests in Task 1.
5. **Weekly counts query fails or is blocked by RLS:** the list must still render, with Popular falling back to nearest order and the footer showing "Be the first this week". Pinned by the `sortQuests` popular tie-break test in Task 1 and the hook's error path in Task 2.

---

### Task 1: List logic (`lib/questList.js`)

**Files:**
- Create: `apps/mobile/lib/questList.js`, `apps/mobile/lib/questList.d.ts`
- Test: `apps/mobile/__tests__/questList.test.js` (append to the `test` script in `apps/mobile/package.json`)

**Interfaces:**
- Consumes:
  - `haversineMeters(a, b)` from `@quest/geofence` (require `../../../packages/geofence/src/haversine.js` in the test, so it runs without bundler aliases; in `lib`, use `require('@quest/geofence')`).
  - `formatDistance` is in `lib/thisWeek.ts`, which is TS, so re-implement it locally as `formatMeters` with the same rules: ≥1000 m → km to one decimal place under 10 km, a whole number at 10 km or more; otherwise whole metres; NBSP before the unit.
- Produces:
  - Types:
    - `type SortMode = 'nearby' | 'popular' | 'new'`
    - `type Coords = { lat: number; lng: number }`
    - `type ListQuest = Quest & { distanceM: number | null; weekCount: number }`
  - Distance and decoration:
    - `distanceTo(quest: Quest, coords: Coords | null): number | null`
    - `decorate(quests: Quest[], coords: Coords | null, counts: Map<string, number>): ListQuest[]`
  - Sorting and filtering:
    - `effectiveSort(mode: SortMode, hasCoords: boolean): SortMode`
    - `sortQuests(rows: ListQuest[], mode: SortMode): ListQuest[]` (returns a new array)
    - `filterQuests(rows: ListQuest[], opts: { category: string | null; query: string }): ListQuest[]`
  - Labels:
    - `metaLine(row: ListQuest): string`
    - `footerLine(weekCount: number): string`
    - `mapCountLabel(total: number, filtered: boolean): string`
    - `emptyLine(query: string): string`
    - `cardLines`, a constant: `{ title: 1, description: 2 }`
  - Map:
    - `mapPoints(quests: Quest[]): Array<{ questId: string; areaId: string; lat: number; lng: number; radius: number | null; category: string }>`
    - `regionFor(points: Array<{ lat: number; lng: number }>, fallback: Coords): { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }`

- [ ] **Step 1: Write the failing tests.** Follow the style of `__tests__/thisWeekLabels.test.js`: a `check(name, fn)` counter, `assert.strictEqual`, and `const NB = ' '`. Fixtures are plain objects with `id`, `title`, `description`, `category`, `geofence_type`, `lat`, `lng`, `created_at`, plus optional `quest_geofences`, `action_phrase` and `duration_min`. Cases:

```js
// distanceTo
strictEqual(distanceTo(circleAt(48.4284, -123.3656), null), null)
strictEqual(Math.round(distanceTo(circleAt(48.4284, -123.3656), { lat: 48.4284, lng: -123.3656 })), 0)
strictEqual(distanceTo({ ...circleAt(48.43, -123.37), geofence_type: 'city' }, here), null)
strictEqual(distanceTo({ ...circleAt(48.43, -123.37), geofence_type: 'none' }, here), null)
// multi uses the nearest area that has lat/lng; the quest's own lat/lng is ignored
const multi = { ...circleAt(0, 0), geofence_type: 'multi', quest_geofences: [
  { id: 'a', lat: 48.50, lng: -123.40 }, { id: 'b', lat: 48.4285, lng: -123.3656 }, { id: 'c', lat: null, lng: null }] }
ok(distanceTo(multi, here) < 20)

// effectiveSort
strictEqual(effectiveSort('nearby', false), 'new')
strictEqual(effectiveSort('nearby', true), 'nearby')
strictEqual(effectiveSort('popular', false), 'popular')

// sortQuests: nearby nulls last, ties newest first
deepStrictEqual(ids(sortQuests([r('far', 900), r('none', null), r('near', 100), r('nearNewer', 100, '2026-11-29')], 'nearby')),
  ['nearNewer', 'near', 'far', 'none'])
// popular: count desc, tie → nearest, then newest; all-zero counts behaves like nearby
deepStrictEqual(ids(sortQuests([r('a', 500, null, 2), r('b', 100, null, 2), r('c', 50, null, 9)], 'popular')), ['c', 'b', 'a'])
deepStrictEqual(ids(sortQuests([r('a', 500), r('b', 100)], 'popular')), ['b', 'a'])
// new
deepStrictEqual(ids(sortQuests([r('old', 1, '2026-11-01'), r('new', 1, '2026-11-28')], 'new')), ['new', 'old'])
// does not mutate its input
const input = [r('x', 2), r('y', 1)]; sortQuests(input, 'nearby'); deepStrictEqual(ids(input), ['x', 'y'])

// filterQuests
deepStrictEqual(ids(filterQuests(rows, { category: null, query: '   ' })), ids(rows))
deepStrictEqual(ids(filterQuests(rows, { category: 'nature', query: '' })), ['peacock'])
deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'CAFÉ' })), ['cafe'])      // description "cafe crawl"
deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'otter' })), ['otter'])    // title
deepStrictEqual(ids(filterQuests(rows, { category: null, query: 'snap' })), ['vinyl'])     // action_phrase
deepStrictEqual(ids(filterQuests(rows, { category: 'food', query: 'otter' })), [])

// labels
strictEqual(metaLine({ distanceM: 350, duration_min: 12 }), `350${NB}m · 12${NB}min`)
strictEqual(metaLine({ distanceM: 1640, duration_min: null }), `1.6${NB}km`)
strictEqual(metaLine({ distanceM: 12400, duration_min: 30 }), `12${NB}km · 30${NB}min`)
strictEqual(metaLine({ distanceM: null, duration_min: 20 }), `Anywhere in Victoria · 20${NB}min`)
strictEqual(metaLine({ distanceM: null, duration_min: null }), 'Anywhere in Victoria')
strictEqual(footerLine(0), 'Be the first this week')
strictEqual(footerLine(1), '1 completion this week')
strictEqual(footerLine(18), '18 completions this week')
strictEqual(mapCountLabel(20, false), '20 quests in Victoria')
strictEqual(mapCountLabel(1, false), '1 quest in Victoria')
strictEqual(mapCountLabel(0, false), 'No quests in Victoria yet')
strictEqual(mapCountLabel(0, true), 'No quests match')
strictEqual(mapCountLabel(3, true), '3 quests match')
strictEqual(emptyLine('otter'), 'No quests match “otter”.')
strictEqual(emptyLine(''), 'No quests in this category yet.')
deepStrictEqual(cardLines, { title: 1, description: 2 })

// mapPoints: circle → 1, polygon → 1 with radius null, multi → one per area with lat/lng, city/none → 0
// regionFor
deepStrictEqual(regionFor([], { lat: 48.4284, lng: -123.3656 }),
  { latitude: 48.4284, longitude: -123.3656, latitudeDelta: 0.05, longitudeDelta: 0.05 })
const reg = regionFor([{ lat: 48.40, lng: -123.40 }, { lat: 48.46, lng: -123.30 }], here)
strictEqual(reg.latitude.toFixed(2), '48.43'); ok(reg.latitudeDelta >= 0.06 * 1.3 - 1e-9)   // 30% padding
ok(regionFor([{ lat: 48.43, lng: -123.36 }], here).latitudeDelta >= 0.02)               // minimum zoom
```

- [ ] **Step 2: Run it and watch it fail.** Run `node __tests__/questList.test.js` from `apps/mobile`. Expected: it fails with `Cannot find module '../lib/questList.js'`.

- [ ] **Step 3: Implement the exports above in `lib/questList.js`** (CJS, `'use strict'`), with the matching `.d.ts`.
  - Accent folding is `s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()`.
  - In `regionFor`, the deltas are the span × 1.3, each with a minimum of 0.02. The centre is the box midpoint.
  - `decorate` reads `counts.get(id) ?? 0`.

- [ ] **Step 4: Run it and watch it pass.** Run `node __tests__/questList.test.js`, then `npm test`. Expected: all pass.

- [ ] **Step 5: Commit.** Run `git add lib/questList.js lib/questList.d.ts __tests__/questList.test.js package.json`, then `git commit -m "feat(quests): list sort, filter, distance and label helpers"`.

### Task 2: Data hooks

**Files:**
- Create: `apps/mobile/hooks/useWeeklyQuestCounts.ts`, `apps/mobile/hooks/usePassiveLocation.ts`

**Interfaces:**
- Consumes:
  - `currentWeekStart(now: Date)` from `@quest/geofence`
  - `supabase`
  - `ensureLocationPermission()` from `lib/permissions`
- Produces:
  - `useWeeklyQuestCounts(): { counts: Map<string, number>; refresh: () => Promise<void> }`
  - `usePassiveLocation(): { coords: Coords | null; status: 'unknown' | 'granted' | 'denied'; request: () => Promise<void>; refresh: () => Promise<void> }`

- [ ] **Step 1: Implement `useWeeklyQuestCounts`.**
  - Query: `supabase.from('completions').select('quest_id').gte('completed_at', currentWeekStart(new Date()).toISOString())`, then count by `quest_id` on the client.
  - On error, keep an empty Map and report it with `Sentry.captureException`, using the same import as the other hooks. Never throw.
  - Counts reflect the rows the user is allowed to see under RLS. That is acceptable.

- [ ] **Step 2: Implement `usePassiveLocation`.**
  - On mount, call `Location.getForegroundPermissionsAsync()`.
  - Only when it returns `granted`, call `Location.getLastKnownPositionAsync()`, falling back to `getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })`.
  - `request()` calls `ensureLocationPermission()` and then reads the position.
  - Wrap every call in try/catch, and set `coords` to null on failure.
  - It must not prompt on mount.

- [ ] **Step 3: Verify the counts query against the local stack.** Run a one-off node fetch:

```
GET {EXPO_PUBLIC_SUPABASE_URL}/rest/v1/completions?select=quest_id&completed_at=gte.<week start ISO>
```

  Send the local anon JWT of the signed-in test user. The script in the scratchpad from the This week work is `local-env.sh`. Expected: HTTP 200 with a JSON array.

- [ ] **Step 4: Typecheck.** Run `npx tsc --noEmit`. Expected: exit code 0.

- [ ] **Step 5: Commit.** Commit with the message `feat(quests): weekly completion counts and passive location hooks`.

### Task 3: Map preview

**Files:**
- Create:
  - `apps/mobile/components/quests/QuestsMapPreview.tsx`
  - `apps/mobile/components/quests/QuestsMapPreview.web.tsx`
  - `apps/mobile/app.config.js`
- Modify: `apps/mobile/app.json` only if it must be imported. Do not change its values.

**Interfaces:**
- Consumes: `mapPoints`, `regionFor`, `mapCountLabel` (Task 1); `CITY`, `getCategory`, `withAlpha`.
- Produces: `QuestsMapPreview` props:

  ```ts
  { quests: Quest[]; filtered: boolean; onOpenQuest: (id: string) => void; onOpenMap: () => void }
  ```

- [ ] **Step 1: Build `QuestsMapPreview.tsx`.**
  - **Map container:** a 180-point, `RADIUS.card` rounded, `overflow: 'hidden'` MapView. Set `scrollEnabled`, `zoomEnabled`, `rotateEnabled` and `pitchEnabled` to false; `liteMode` on Android; `showsUserLocation`. Set `initialRegion` and `region` to `regionFor(points, CITY)`.
  - **Pins:**
    - Each point is a `Marker` whose child is a 22-point teardrop. Build it as a View: a circle in `cat.color` with a 2.5-point white border, `SHADOW.card`, and a small `cat.deep` stem.
    - Set `tracksViewChanges={false}` and an accessibility label of the quest title.
    - Tapping a pin calls `onOpenQuest(questId)`.
  - **Rings:** a `Circle` for each point that has a `radius`, using the fill and stroke from Global Constraints.
  - **Overlays:**
    - Top left: a paper pill showing `mapCountLabel(quests.length, filtered)`.
    - Bottom left: a "See the map" paper pill, a link with `accessibilityRole="link"`, that calls `onOpenMap`.

- [ ] **Step 2: Build `QuestsMapPreview.web.tsx`.** This is the same frame and overlays on a `COLOR.paperDeep` panel with no MapView, because react-native-maps has no web build. It keeps the Expo web preview usable.

- [ ] **Step 3: Create `app.config.js`.**
  - It should read `({ config }) => ({ ...config, android: { ...config.android, config: { ...config.android?.config, googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY } } } })`.
  - If the env var is unset, leave the key undefined so local iOS builds are unaffected.
  - Record the owner step in the ledger: create the key in Google Cloud, restricted to Android and `com.quest.app`, then `eas secret:create GOOGLE_MAPS_ANDROID_API_KEY`.

- [ ] **Step 4: Verify the config.**
  - Run `npx tsc --noEmit` and `npm run lint:tokens`.
  - Run `npx expo config --type public` and confirm the output contains `"package": "com.quest.app"`. The config must still resolve.

- [ ] **Step 5: Commit.** Commit with the message `feat(quests): map preview with category pins and perimeter rings`.

### Task 4: Card and filters

**Files:**
- Create: `apps/mobile/components/quests/QuestCard.tsx`, `apps/mobile/components/quests/QuestFilters.tsx`
- Modify: `apps/mobile/components/QuestTabBar.tsx:14` (icon `'compass-outline'`)

**Interfaces:**
- Consumes: `ListQuest`, `metaLine`, `footerLine`, `cardLines`, `SortMode` (Task 1); `xpChipLabel` (thisWeekLabels); `getQuestCoverImage`, `sizedImageUrl`, `getCategory`.
- Produces:
  - `QUEST_CARD_HEIGHT = 188` (exported)
  - `QuestCard` props: `{ row: ListQuest; onOpen: () => void }`
  - `QuestFilters` props:

    ```ts
    {
      query: string; onQuery: (q: string) => void;
      sort: SortMode; onSort: (s: SortMode) => void;
      category: CategoryKey | null; onCategory: (c: CategoryKey | null) => void;
      locationOff: boolean; onEnableLocation: () => void
    }
    ```

- [ ] **Step 1: Build `QuestCard.tsx`.**
  - **Frame:** a single Pressable, `height: QUEST_CARD_HEIGHT`. Background `COLOR.white`, `RADIUS.card`, hairline `COLOR.rule` border, `overflow: 'hidden'`. Press feedback is scale 0.97.
  - **Top row (padding `SPACE.s4`, height 32):** category chip, then `metaLine` (Small, soft, 1 line, `flex: 1`), then the XP chip.
  - **Body row (`flex: 1`):**
    - On the left, `Name` with `numberOfLines={cardLines.title}` and `Small` with `numberOfLines={cardLines.description}`.
    - On the right, an 88 × 88 cover image from `sizedImageUrl(getQuestCoverImage(q), { width: 176, height: 176 })`, with a 22-point badge in the corner showing the category icon on `cat.color`.
  - **Footer (48 points tall):** background `withAlpha(cat.color, 0.08)`, then:
    - a check-circle icon and `footerLine(row.weekCount)`, 1 line
    - the Start pill, which calls `onOpen`
  - **Accessibility:** `accessibilityLabel` is `${title}. ${cat.label}. ${metaLine}. ${xp}. ${footerLine}.`, with `accessibilityRole="button"`. The Start pill has its own label, "Start ${title}".

- [ ] **Step 2: Build `QuestFilters.tsx`.**
  - **Search field:** a TextInput, 44 points tall, `RADIUS.pill`, background `COLOR.paperDeep`. It has a `search-outline` icon, the placeholder "Search quests", a clear button when the field isn't empty, and `returnKeyType="search"`.
  - **Sort control:** a segmented control with Nearby, Popular and New, 36 points tall. The selected option is an ink pill with white text. Use `accessibilityRole="tab"` and `accessibilityState={{ selected }}`.
  - **Category chips:** a horizontal ScrollView of chips, "All" plus `CATEGORY_KEYS`. A selected chip fills with `withAlpha(cat.color, 0.22)` and a `cat.deep` border; an unselected chip is paper with a `COLOR.rule` border.
  - **Location chip:** when `locationOff` and `sort === 'nearby'`, show a chip under the sort control with `locate-outline` and "Turn on location for nearby quests" that calls `onEnableLocation`.

- [ ] **Step 3: Change the Quests tab icon.** In `QuestTabBar.tsx`, the Quests icon becomes `'compass-outline'`.

- [ ] **Step 4: Run the checks.** Run `npx tsc --noEmit && npm run lint:tokens`. Expected: both pass.

- [ ] **Step 5: Commit.** Commit with the message `feat(quests): standard quest card, search, sort and category chips`.

### Task 5: Screen

**Files:**
- Modify (rewrite): `apps/mobile/app/(tabs)/quests.tsx`

**Interfaces:**
- Consumes: everything above, plus `useQuests()`, `useAuth`, and `track`.

- [ ] **Step 1: Rewrite the screen as a FlatList of `QuestCard`.**
  - **List layout:**
    - Set `getItemLayout`: length `QUEST_CARD_HEIGHT`, offset `(QUEST_CARD_HEIGHT + SPACE.s3) * index`, plus the measured header height.
    - The gap between cards is `ItemSeparatorComponent`, height `SPACE.s3`.
    - Pull to refresh refetches both the quests and the counts.
  - **`ListHeaderComponent`, in order:**
    1. the centred `BrandText`
    2. the title row: "Your City!" and the city chip
    3. `QuestsMapPreview` (filtered rows; `onOpenMap` routes to `/(tabs)/map`)
    4. `QuestFilters`
  - **State:**
    - `query`, `sort` (default `'nearby'`) and `category` are component state.
    - The rows are `sortQuests(filterQuests(decorate(quests, coords, counts), { category, query }), effectiveSort(sort, !!coords))`.
  - **States:**
    - Loading: keep the existing skeleton or "Finding quests…".
    - Error and nothing loaded: keep the existing copy and Try again.
    - No live quests: keep the existing Suggest a quest empty state.
    - Filters match nothing: show `emptyLine(query)` with a "Clear" button that resets the query and category.
  - **`ListFooterComponent`:** the existing "Suggest a quest" card.
  - **Keep:** the `weekly_drop_seen` tracking (new_count, ending_count, source `'quests'`).
  - **Remove:** the "New this week" list, the folders and the breakout sticker from this screen.

- [ ] **Step 2: Run all the checks.** Run `npx tsc --noEmit && npm run lint:tokens && npm test`. Expected: all pass.

- [ ] **Step 3: Check it visually.**
  - Start `mobile-web-local` against local Supabase, signed in as the test user.
  - Confirm:
    - the logo, title and city chip
    - the map stand-in with the count
    - search filtering live
    - Popular reordering
    - category chips filtering both the list and the count
    - every card the same height, including one with a long title and description
  - Native iOS is the owner's check: real pins and rings, and the location prompt appearing only from the chip.

- [ ] **Step 4: Commit.** Commit with the message `feat(quests): Your City explore screen`.

## Parked (not in this plan)

- Full map tab restyle with the new pins.
- A "Requires photo verification" footer variant. There is no verification-type column yet.
- Saved or favourite quests.
- Server-side popularity: an RPC or view, if RLS-limited counts turn out to undercount.
