# Quest Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the quest page (`app/quest/[id].tsx`) so it shows each quest as a poster: what it is, what it's worth, where to go and how to do it. Every section leads to Start quest.

**Architecture:**
- **Logic:** steps, chips, the destination, walking time and the Directions URL are worked out in a CJS module, `lib/questPage.js`, with node tests. Distance maths moves into a shared `lib/geo.js`, which both this module and `lib/questList.js` use through relative requires, so CI can run the tests without installing anything.
- **Components:** the screen is built from four components in `components/questpage/`.
- **Unchanged:** location reading, the zone check, analytics, the photo viewer and the Start footer logic stay in the screen.

**Tech Stack:** Expo 58, React Native 0.88, expo-router, react-native-svg 15.16.0 (`LinearGradient` for the photo fade), react-native-maps (`ZoneMap`), and `Linking` from react-native.

**Spec:** the design brief the owner confirmed on 2026-12-01, captured in Global Constraints below, plus `docs/design/BRAND.md` §6a, §7 ("The quest page", "The zone") and §9 (voice), and `PRODUCT.md`.

## Global Constraints

- **Branch:** `cursor/quest-page`, cut from `cursor/quests-explore`.
- **Register:** product. Colour strategy is Restrained plus category:
  - The page stays paper and ink.
  - The category colour appears only in the category chip, the step-number discs and the zone ring.
  - Ink is the only "press me" colour.
- **Place photo:**
  - **Size:** full-bleed, height `Math.round(windowHeight * 0.56)`, with no radius at the screen edges.
  - **Fade:** an svg `LinearGradient` over the bottom 45% of the photo, from `COLOR.ink` at opacity 0 to `COLOR.ink` at opacity 0.82.
  - **Top bar:** the existing 48 pt Back button on the left and the category pill on the right.
  - **Corner stack:** the latest proof photos fanned, with the "N this week" ink tag, kept from the current screen. Hidden when there are no photos.
  - **Credit:** "Photo: Quest!" only when `cover_image_url` is set. It sits top-right under the category pill, not at the bottom.
- **Title on the photo:**
  - `Title` in `COLOR.white`, with `numberOfLines={3}` and `maxFontSizeMultiplier={1.2}`, inset 16 pt from the left and from the photo's bottom edge.
  - Under the title, a row of separate chips. Never join facts with a `·` separator (BRAND.md §9 bans it).
- **Chips under the title:**
  - **XP:** always shown, `xpChipLabel(xp)` (for example "+200 XP"), with a star in `CATEGORY.fitness.deep` on `withAlpha(CATEGORY.fitness.color, 0.9)`.
  - **Boost:** "2× today", shown only when the XP boost is on.
  - **Time:** `${duration_min} min` (`timer-outline` icon), shown only when `duration_min` is above 0.
  - **Route length:** the route length (`trail-sign-outline` icon), shown only when `distance_m` is above 0. Use the `formatMeters` rules from `questList.js`.
  - **Style:** the time and route-length chips are white text on `COLOR.onInkFill` with a hairline `COLOR.onInkRule` border.
- **Sticker:**
  - When `cutout_url` is set, a 96 pt sticker tilted −6° overlaps the photo's bottom-right edge, absolutely positioned inside the photo container.
  - It never uses negative margins in the content flow. That rule is the fix for the overlap bug.
  - When the quest has a sticker, give the title row a 104 pt right padding.
- **Order under the photo:**
  1. Credit and timing line
  2. How it works
  3. Where
  4. Sponsor reward
  5. Photos from here

  Sections are spaced 28 pt apart (`SPACE.s6 + SPACE.s1`). Section headings use `Heading`.
- **How it works (3 steps):**
  - Each step has a 28 pt disc with an ink numeral on `withAlpha(cat.color, 0.35)`, a `BodyStrong` title and a `Body` (`tone="soft"`) body.
  - The number is part of each step's accessibility label, for example "Step 1 of 3, Get to the spot."
- **Where section:**
  - On the left, `ZoneMap` at size 112. On the right:
    - the place label
    - the distance from you, using `formatMeters` plus "away"
    - `walkLine` underneath
    - the existing `ZoneLine` status line
  - Below that, a full-width secondary button: "Directions", with a `navigate-outline` icon, an ink 1.5 pt border, 48 pt tall.
  - **Anywhere and city-wide quests:** no map and no Directions. The section is one `Body` line: "Anywhere in Victoria. No need to be anywhere specific." for `none`, or "Anywhere inside Victoria." for `city`.
- **Directions:** `Linking.openURL(directionsUrl(Platform.OS, dest))`. If `openURL` rejects, open the web URL instead.
- **Sponsor reward:** a card with `withAlpha(SPONSORED.color, 0.18)` fill and a 1 pt `SPONSORED.deep` border, `RADIUS.card`.
  - First line: `Micro` "Sponsored by <sponsor_name>".
  - Then `BodyStrong`: `sponsor_reward`.
  - Shown only for sponsored quests.
- **Photos from here:**
  - The heading row has "See all <n>" (an ink `Small` link) when there are more than 3 photos, and it opens the viewer.
  - The row shows up to 3 pillows, then the dashed "You next" slot.
  - With 0 photos, the row is replaced by `Body` "Nobody’s done this one yet. Go be first." plus the "You next" slot.
- **Footer:** keep the current Start quest button and its disabled rules. When it's disabled, show a `Small` line above it with the reason: the zone text, or the drop or ended note.
- **Copy rules:**
  - Sentence case everywhere. BRAND.md beats the Title Case in the Vercel guidelines.
  - Non-breaking space between a number and its unit.
  - "…" in loading text, and curly apostrophes.
  - No em dashes in new copy.
- **Accessibility:**
  - 48 pt touch targets.
  - Every icon-only button has an `accessibilityLabel`, and decorative icons are hidden from screen readers.
  - Images get fixed sizes.
  - No load animation. Press feedback only: scale 0.97.
- **Checks:** `npm run lint:tokens`, `npx tsc --noEmit` and `npm test` pass in `apps/mobile`. Node tests must not `require('@quest/...')` (CI runs `npm test` without installing).
- **Unchanged behaviour:**
  - `quest_viewed` and XP-boost analytics.
  - Location permission behaviour: this page still asks, because the zone check needs it.
  - `PhotoViewer` and `startQuest`.

## Review Focus

1. **A quest with no sticker, no cover photo and a long title:**
   - The title must stay on the photo, capped at 3 lines.
   - The body must start below the photo, with nothing overlapping. This is today's bug.
   - Pinned by the Task 4 visual check on "Write a Journal Entry About Your City" (no sticker) and a 60-character test title.
2. **Location denied or still loading:**
   - The steps and the Where label still render, and Directions still works from the quest's own coordinates.
   - The distance line is omitted, with no "NaN m" or empty line.
   - Pinned by the `destination` and `walkLine` tests in Task 1.
3. **`none` and `city` quests:** no map and no Directions; step 1 says "Anywhere in Victoria". Pinned by the `questSteps` and `destination` tests in Task 1.
4. **Multi-area quests:**
   - The destination is the nearest area to you, or the first area when there's no position.
   - Step 1 says "Get to any of the 3 spots".
   - Pinned by the `destination` and `questSteps` tests in Task 1.
5. **Labels with `&`, `#`, commas or accents in the Directions URL:** they must be URL-encoded, so the maps app opens the right search. Pinned by the `directionsUrl` encoding test in Task 1.

---

### Task 1: Page logic (`lib/geo.js`, `lib/questPage.js`)

**Files:**
- Create: `apps/mobile/lib/geo.js` and `geo.d.ts`; `apps/mobile/lib/questPage.js` and `questPage.d.ts`
- Modify: `apps/mobile/lib/questList.js`. Replace its local `haversineMeters` and `formatMeters` with `require('./geo')`.
- Test: `apps/mobile/__tests__/questPage.test.js`. Append it to the `test` script in `apps/mobile/package.json`.

**Interfaces:**
- **Produces, in `geo.js`:**
  - `haversineMeters(a: {lat,lng}, b: {lat,lng}): number`
  - `formatMeters(m: number): string`, moved unchanged from `questList.js`
- **Produces, in `questPage.js`:**
  - Types:
    - `type Step = { key: 'go' | 'do' | 'prove'; title: string; body: string | null }`
    - `type Dest = { lat: number; lng: number; label: string }`
    - `type Chip = { key: 'xp' | 'boost' | 'time' | 'length'; label: string }`
  - Functions:
    - `questSteps(quest, opts: { boosted: boolean }): Step[]`, always 3 steps
    - `heroChips(quest, opts: { boosted: boolean }): Chip[]`
    - `destination(quest, coords: {lat,lng} | null): Dest | null`, null for `none` and `city`
    - `distanceAway(dest: Dest | null, coords: {lat,lng} | null): string | null`, for example "1.2 km away"
    - `walkLine(meters: number | null): string | null`
    - `directionsUrl(os: string, dest: Dest): string`
    - `seeAllLabel(count: number): string | null`
- **Consumes:** `xpChipLabel` from `./thisWeekLabels` (a relative require; it's CJS).

- [ ] **Step 1: Write the failing tests.** Use the same harness as `questList.test.js` (`check()`, `NB = ' '`, an async tail if needed). Fixtures are plain objects. Cases:

```js
// questSteps: circle quest, no action phrase
const circle = { title: 'Sunrise at Clover Point', description: 'Catch the sunrise.', geofence_type: 'circle', xp_reward: 150, quest_geofences: [] }
deepStrictEqual(questSteps(circle, { boosted: false }), [
  { key: 'go', title: 'Get to the spot', body: 'Use the map below. The zone is where your photo counts.' },
  { key: 'do', title: 'Do the quest', body: 'Catch the sunrise.' },
  { key: 'prove', title: 'Snap it in the zone', body: `Your photo is the proof. +150${NB}XP lands right away.` },
])
// action phrase wins the "do" title; boosted XP doubles in the copy
strictEqual(questSteps({ ...circle, action_phrase: 'Take a photo at the lighthouse.' }, { boosted: true })[1].title, 'Take a photo at the lighthouse')
strictEqual(questSteps(circle, { boosted: true })[2].body, `Your photo is the proof. +300${NB}XP lands right away (2× today).`)
// none / city / multi
deepStrictEqual(questSteps({ ...circle, geofence_type: 'none' }, { boosted: false })[0],
  { key: 'go', title: 'Anywhere in Victoria', body: 'No need to be anywhere specific.' })
strictEqual(questSteps({ ...circle, geofence_type: 'none' }, { boosted: false })[2].title, 'Snap it')
strictEqual(questSteps({ ...circle, geofence_type: 'city' }, { boosted: false })[0].body, 'Anywhere inside the city limits.')
strictEqual(questSteps({ ...circle, geofence_type: 'multi', quest_geofences: [{ lat: 1, lng: 1 }, { lat: 2, lng: 2 }, { lat: 3, lng: 3 }] }, { boosted: false })[0].title,
  'Get to any of the 3 spots')
// empty description → null body, never ''
strictEqual(questSteps({ ...circle, description: '  ' }, { boosted: false })[1].body, null)

// heroChips
deepStrictEqual(heroChips({ xp_reward: 1280 }, { boosted: false }), [{ key: 'xp', label: `+1,280${NB}XP` }])
deepStrictEqual(heroChips({ xp_reward: 200, duration_min: 45, distance_m: 4000 }, { boosted: true }).map((c) => c.label),
  [`+200${NB}XP`, '2× today', `45${NB}min`, `4${NB}km`])
deepStrictEqual(heroChips({ xp_reward: 200, duration_min: 0, distance_m: null }, { boosted: false }).map((c) => c.key), ['xp'])

// destination
strictEqual(destination({ ...circle, geofence_type: 'none' }, null), null)
strictEqual(destination({ ...circle, geofence_type: 'city' }, here), null)
deepStrictEqual(destination({ ...circle, lat: 48.41, lng: -123.32 }, null), { lat: 48.41, lng: -123.32, label: 'Sunrise at Clover Point' })
const multi = { ...circle, geofence_type: 'multi', lat: 0, lng: 0, quest_geofences: [
  { lat: 48.5, lng: -123.4, label: 'North spot' }, { lat: 48.4285, lng: -123.3656, label: null }, { lat: null, lng: null, label: 'x' }] }
deepStrictEqual(destination(multi, here), { lat: 48.4285, lng: -123.3656, label: 'Sunrise at Clover Point' })  // nearest; null label → title
deepStrictEqual(destination(multi, null), { lat: 48.5, lng: -123.4, label: 'North spot' })                     // first usable area
strictEqual(destination({ ...circle, geofence_type: 'multi', quest_geofences: [] }, null), null)

// distanceAway / walkLine
strictEqual(distanceAway(null, here), null)
strictEqual(distanceAway({ lat: 48.4284, lng: -123.3656, label: 'x' }, null), null)
strictEqual(distanceAway({ lat: 48.4284, lng: -123.3656, label: 'x' }, here), `0${NB}m away`)
strictEqual(walkLine(null), null)
strictEqual(walkLine(30), 'Right around here')
strictEqual(walkLine(1200), `About 15${NB}min walk`)   // 80 m per minute, rounded up
strictEqual(walkLine(9000), null)                      // over 90 minutes: not a walk

// directionsUrl: encodes, walking mode, per platform
const d = { lat: 48.4, lng: -123.3, label: 'Bean & Co #2, Fan Tan' }
strictEqual(directionsUrl('ios', d), 'http://maps.apple.com/?daddr=48.4,-123.3&dirflg=w&q=Bean%20%26%20Co%20%232%2C%20Fan%20Tan')
strictEqual(directionsUrl('android', d), 'geo:0,0?q=48.4,-123.3(Bean%20%26%20Co%20%232%2C%20Fan%20Tan)')
strictEqual(directionsUrl('web', d), 'https://www.google.com/maps/dir/?api=1&destination=48.4,-123.3&travelmode=walking')

// seeAllLabel
strictEqual(seeAllLabel(3), null)
strictEqual(seeAllLabel(23), 'See all 23')
```

  Also add a guard test: `__tests__/questPage.test.js` reads `lib/questPage.js`, `lib/geo.js` and `lib/questList.js` as text and asserts none of them contains `require('@quest/`. That stops the CI failure from coming back.

- [ ] **Step 2: Run it and watch it fail.** Run `node __tests__/questPage.test.js` from `apps/mobile`. Expected: `Cannot find module '../lib/questPage.js'`.

- [ ] **Step 3: Implement `geo.js` and `questPage.js`, and point `questList.js` at `./geo`.**
  - The `xp` in step 3 and in the chips is `xp_reward × (boosted ? 2 : 1)`. That matches the current screen's "2x today", which doubles the reward.
  - `walkLine`: under 50 m returns "Right around here"; otherwise `Math.ceil(m / 80)` minutes; over 90 minutes returns null.

- [ ] **Step 4: Run the tests and watch them pass.** Run `node __tests__/questPage.test.js && npm test`. Expected: everything passes, including `questList: 31 passed`.

- [ ] **Step 5: Commit.** Commit with the message `feat(quest-page): steps, chips, destination and directions helpers`.

### Task 2: Hero (fixes the overlap)

**Files:**
- Create: `apps/mobile/components/questpage/QuestHero.tsx`, `apps/mobile/components/questpage/QuestHeroSkeleton.tsx`

**Interfaces:**
- **Consumes:** `heroChips` (Task 1); `Pillow`, `PILLOW_SIZES`, `Sticker`, `questStickerAlt`, `sizedImageUrl`, `getQuestCoverImage`.
- **Produces:**
  - `QuestHero` props:

    ```ts
    {
      quest: Quest; boosted: boolean; height: number; topInset: number
      photos: QuestPhoto[]; weeklyCount: number
      onBack: () => void; onOpenPhotos: () => void
    }
    ```

  - `QuestHeroSkeleton` props: `{ height: number; topInset: number; onBack: () => void }`

- [ ] **Step 1: Build `QuestHero`.**
  - **Structure:** a View at `height`, with the cover `Image` filling it.
  - **Fade:** an svg `LinearGradient` rectangle over the bottom 45%.
  - **Top layer:** the top bar (Back plus category pill), the corner stack (move `FAN`, `fanLayers` and its styles out of the screen unchanged) and the credit.
  - **Bottom block:** absolute, `left 16, right 16 (or 104 with a sticker), bottom 20`. It holds the `Title` and the chip row (`flexWrap: 'wrap'`, gap 8).
  - **Sticker:** absolute at `right: 12, bottom: -28`, `zIndex: 3`. Set `overflow: 'visible'` on the hero so it hangs over the paper.
  - **Accessibility:** the photo's label is `${quest.title}, place photo`; the chips are labelled in a single group.
- [ ] **Step 2: Build `QuestHeroSkeleton`.** A `COLOR.paperDeep` block at `height`, with the Back button, two `COLOR.onInkFill` bars where the title and chips will sit, and `accessibilityRole="progressbar"` with the label "Finding this quest…".
- [ ] **Step 3: Run the checks.** Run `npx tsc --noEmit && npm run lint:tokens`. Expected: both pass.
- [ ] **Step 4: Commit.** Commit with the message `feat(quest-page): poster hero with title on the photo`.

### Task 3: How it works and Where

**Files:**
- Create: `apps/mobile/components/questpage/QuestSteps.tsx`, `apps/mobile/components/questpage/QuestWhere.tsx`
- Modify: `apps/mobile/app/quest/[id].tsx`. Export the existing `ZoneLine` from the screen file, or move it into `components/questpage/ZoneLine.tsx` unchanged. Moving it is preferred.

**Interfaces:**
- **Consumes:** `Step`, `Dest`, `distanceAway`, `walkLine`, `directionsUrl` (Task 1); `ZoneMap`; `ZoneLine`.
- **Produces:**
  - `QuestSteps` props: `{ steps: Step[]; color: string }`
  - `QuestWhere` props:

    ```ts
    {
      quest: Quest; coords: { lat: number; lng: number } | null
      zone: { kind: 'hidden' | 'checking' | 'inside' | 'outside' | 'denied'; text: string }
      onAskLocation: () => void
    }
    ```

- [ ] **Step 1: Build `QuestSteps`.**
  - A `Heading` "How it works", then 3 rows. Each row has the disc, a `BodyStrong` title and the body.
  - A 2 pt `withAlpha(cat.color, 0.35)` connector runs between the discs, centred under each disc. It's not a side stripe on a card.
- [ ] **Step 2: Build `QuestWhere`.**
  - The heading is "Where".
  - `dest = destination(quest, coords)`. When it's null, render the one-line anywhere copy from Global Constraints.
  - Otherwise render the map, the label, `distanceAway`, `walkLine` and `ZoneLine`, then the Directions button.
  - **Directions button:** `accessibilityRole="link"`, with the hint "Opens your maps app". It calls `Linking.openURL(directionsUrl(Platform.OS, dest)).catch(() => Linking.openURL(directionsUrl('web', dest)))`.
- [ ] **Step 3: Run the checks.** Run `npx tsc --noEmit && npm run lint:tokens`. Expected: both pass.
- [ ] **Step 4: Commit.** Commit with the message `feat(quest-page): how it works steps and where section with directions`.

### Task 4: Screen

**Files:**
- Create: `apps/mobile/components/questpage/QuestPhotos.tsx`, by moving the current photo-row JSX and styles out of the screen
- Modify (rewrite the render): `apps/mobile/app/quest/[id].tsx`

**Interfaces:**
- **Consumes:** everything above, plus `seeAllLabel`.
- **Produces:** `QuestPhotos` props:

  ```ts
  { photos: QuestPhoto[]; loading: boolean; onOpen: (index: number) => void; onStart: () => void }
  ```

- [ ] **Step 1: Build `QuestPhotos`.**
  - **Heading row:** "Photos from here", plus the `seeAllLabel` link when it's non-null, which calls `onOpen(0)`.
  - **Row:** up to 3 pillows (keep the name and time or likes), then "You next".
  - **Empty:** with 0 photos and not loading, show "Nobody’s done this one yet. Go be first." above the "You next" slot.
  - **Loading:** "Loading photos…".
- [ ] **Step 2: Rewrite the screen's render.**
  - Inside the ScrollView, in order:
    1. `QuestHero`
    2. a 36 pt spacer when the quest has a sticker, else `SPACE.s5`
    3. the credit and timing line
    4. `QuestSteps` with `questSteps(quest, { boosted })`
    5. `QuestWhere`
    6. the sponsor card
    7. `QuestPhotos`
  - **Footer:** the existing one, plus the disabled-reason `Small` line.
  - **Loading:** uses `QuestHeroSkeleton` plus the existing `SkeletonFolder`.
  - **Keep:** all hooks, location logic, analytics and the viewer, unchanged.
  - **Remove:** the old hero, cutout and copy JSX and their styles.
  - **Credit and timing line:**
    - `Quest by @x`
    - plus `Ends Sunday` when `endsThisSunday(quest, now)`
    - plus the drop or ended note.
    - These are separate `Small` elements in a wrapping row, not joined with `·`.
- [ ] **Step 3: Run all the checks.** Run `npx tsc --noEmit && npm run lint:tokens && npm test`. Expected: all pass.
- [ ] **Step 4: Check it visually on Expo web against local Supabase.**
  - Use the temporary web map stub and `.env.local` as before; never commit them.
  - Open three quests:
    - "Write a Journal Entry About Your City" (`none`; no map or Directions; step 1 "Anywhere in Victoria")
    - "Sunrise at Clover Point" (circle; map, label, Directions)
    - one quest with completions this week (corner stack, "N this week", photos row)
  - Temporarily give one quest a 60-character title through the local DB, and confirm it wraps to 3 lines with no overlap. Restore it afterwards.
  - Confirm the Directions URL with `read_console_messages` or by stubbing `Linking.openURL` through `javascript_tool`. Do not navigate away.
  - Native iOS and Android are the owner's check: the real map, Directions opening Apple or Google Maps, and VoiceOver order.
- [ ] **Step 5: Commit.** Commit with the message `feat(quest-page): poster layout with steps, where and photos`.

## Parked (not in this plan)

- **Quests card meta line:** "350 m · 12 min" in `QuestCard` uses the `·` separator banned in BRAND.md §9. That's a separate follow-up on the Quests branch.
- **Real place names:** a per-quest landmark field (for example "Mount Doug summit lookout") would make step 1 and the Where label read better than the quest title. It needs a migration and admin support.
- **Visual verification of the photo viewer:** it's unchanged here.
