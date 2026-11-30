# This week (Cutouts canvas) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `apps/mobile/app/(tabs)/index.tsx` (This week) to match the Cutouts canvas board `Main.dc.html` and Rahil's mockup, using `lib/theme.ts` tokens and existing components.

**Architecture:** Pure copy and format helpers go in a CommonJS module with a `.d.ts`, because the repo's node tests can only `require` `.js` files. Screen sections become small components under `components/thisweek/`. `useThisWeek` gains the extra fields the city rows need. The screen file only composes these pieces. The tab bar change is a separate final task, because it affects every tab.

**Tech Stack:** Expo 58, React Native 0.88, expo-router, Reanimated 4, `@expo/vector-icons` Ionicons, react-native-svg, Supabase JS, node `assert` tests.

**Spec:**
- Canvas `https://claude.ai/artifact/5VpBZWZLqh9m2wQm848gKK`, board `project/Main.dc.html` ("This week").
- Design system `https://claude.ai/code/artifact/0b5d4d12-729b-4940-b0b3-a9c835b33760`, `project/README.md` and `project/tokens.json`.
- Rahil's mockup screenshot (This week phone), shared in chat on 2026-11-30.
- **Precedence (decided by Rahil, 2026-11-30):** the mockup look wins over the README where they differ. The README still governs everything the mockup doesn't show (motion, a11y, tap targets, no emoji, sentence case).

## Global Constraints

- Every colour, radius, space and font comes from `lib/theme.ts`. New values are added there first. `npm run lint:tokens` must report no new findings in touched files.
- Text uses the `components/ui/Text.tsx` primitives (`Title`, `Sentence`, `Heading`, `Body`, `Small`, `Micro`), never raw `fontSize`.
- Tap targets are at least 48pt. Use `hitSlop` where the visual is smaller (for example the 36pt "Picked from" pill).
- Numbers that change (XP, rank, counts) use `tabular`.
- Put a non-breaking space (`NBSP` from `lib/copy`) between a number and its unit: `150 XP`, `24 min`.
- No emoji. Use the Ionicons glyphs named in each task.
- Stickers use `<Sticker>`: no added borders or radius, and a quest without `cutout_url` shows nothing.
- Proof photos use `<Pillow>` with `sizedImageUrl(photo_url, { width: 120, height: 136 })`.
- Press feedback is scale 0.97 over 120ms (`MOTION.press`). No entrance animations on lists.
- Mockup-specific choices (these override the README): green verified tick and green "today" dot (`COLOR.verified`), pastel XP chips (the category bright at 22% alpha with ink text, `+150 XP`), `640 XP` in sun on ink, the title `This week!`, and the sentence `Hi Rahil! Today you could …`.

## Parked (removed from This week, kept in the codebase for post-launch)

These stop rendering on This week, but their hooks and components stay untouched:
- **Notifications bell:** still reachable from the City feed bell (`app/(tabs)/feed.tsx:77`) and push taps.
- **Starter quest card:** `week.starterQuest` is still computed.
- **XP boost banner:** `useXpBoosts` stays and is just not called here.

Note these in `docs/design/QUEST-FABLE-CAMPAIGN-LEDGER.md` under a "Parked for post-launch" line during Task 4's commit.

## File structure

| File | Responsibility |
|---|---|
| `apps/mobile/lib/thisWeekLabels.js` + `.d.ts` | Pure copy and format helpers for this screen (create) |
| `apps/mobile/__tests__/thisWeekLabels.test.js` | Node tests for the above (create; add to `npm test`) |
| `apps/mobile/lib/theme.ts` | Add the on-ink tokens, `verified` and `grabber` (modify) |
| `apps/mobile/hooks/useThisWeek.ts` | `CityNote` gains `completedAt`, `xp`, `photoUrl`, `durationMin`; `phrase` no longer includes the duration (modify) |
| `apps/mobile/components/thisweek/WeekHeader.tsx` | Wordmark, `This week!` title and date chip |
| `apps/mobile/components/thisweek/WeekSentence.tsx` | Greeting sentence with tappable phrases and inline stickers |
| `apps/mobile/components/thisweek/PickedFromPill.tsx` | Friend avatars, `Picked from …` pill, `N new` link |
| `apps/mobile/components/thisweek/StandingCard.tsx` | Rank, XP, pass and streak card that links to Rankings |
| `apps/mobile/components/thisweek/CitySheet.tsx` | Paper sheet: grabber, header, rows and footer |
| `apps/mobile/components/thisweek/CityNoteRow.tsx` | One completion row |
| `apps/mobile/app/(tabs)/index.tsx` | Compose the sections; keep loading, error and analytics behaviour (rewrite) |
| `apps/mobile/components/QuestTabBar.tsx` | Labelled active pill and the `sparkles-outline` icon (modify, Task 5) |

## Review Focus

1. **No standing yet** (rank `null`, 0 XP): the card must still render a useful line, `Finish a quest and you’ll show up this week.`, and still link to Rankings.
2. **Empty city** (0 notes, 0 today): the sheet shows `Nobody’s posted today. Go be first.` with an `Open City feed` action, and the count chip reads `No completions yet today`.
3. **Picked quests without stickers or `action_phrase`:** the sentence closes the gap with no stray spaces or double commas. The joiners stay `, ` and `, and `.
4. **130% text size:** the date chip, title and standing card must wrap, not clip. The title and sentence stop growing at 1.3× (already in `Text.tsx`).
5. **Days left at the Victoria week boundary:** the device timezone must not shift the count. Compute it in `America/Vancouver`.

---

### Task 1: Copy helpers and theme tokens

**Files:**
- Create: `apps/mobile/lib/thisWeekLabels.js`, `apps/mobile/lib/thisWeekLabels.d.ts`
- Create: `apps/mobile/__tests__/thisWeekLabels.test.js`
- Modify: `apps/mobile/package.json` (append `&& node __tests__/thisWeekLabels.test.js` to `test`)
- Modify: `apps/mobile/lib/theme.ts` (`COLOR`)

**Interfaces:**
- Produces (in `thisWeekLabels`):
  - `chipDate(now: Date): string`: `Mon 30 Nov` in America/Vancouver.
  - `daysLeftInVictoria(now: Date): number`: Sunday is 0, Monday is 6, using the Victoria calendar day.
  - `chipDaysLeft(n: number): string`: `6 days left`, `1 day left`, or `Last day` when n ≤ 0.
  - `pickedFromLabel(poolSize: number, usedLocation: boolean): string`
  - `todayCountLabel(n: number): string`
  - `xpChipLabel(xp: number): string`: `+150 XP` with NBSP, thousands as `en-CA`.
  - `durationTail(min: number | null): string`: `in 24 min` with NBSP, or `''`.
  - `greetingLine(name: string): string`: `Hi ${name}! Today you could `
- Produces (in `theme.ts` `COLOR`): `onInkFill: 'rgba(255,253,250,0.08)'`, `onInkCard: 'rgba(255,253,250,0.04)'`, `onInkRule: 'rgba(255,253,250,0.14)'`, `grabber: 'rgba(28,25,21,0.16)'`, `verified: '#34B864'` (with the comment `Mockup override 2026-11-30: verified tick and live dot. README reserves green for Nature.`).

- [ ] **Step 1: Write the failing tests** in the existing `test()` style of `relativeTime.test.js`:

```js
const NOW = new Date('2026-11-30T18:00:00.000Z') // Mon 30 Nov, 10:00 Vancouver
assert.strictEqual(chipDate(NOW), 'Mon 30 Nov')
assert.strictEqual(daysLeftInVictoria(NOW), 6)
assert.strictEqual(daysLeftInVictoria(new Date('2026-12-07T06:30:00.000Z')), 0) // Sun 6 Dec 22:30 Vancouver, already Mon in UTC
assert.strictEqual(chipDaysLeft(6), '6 days left')
assert.strictEqual(chipDaysLeft(1), '1 day left')
assert.strictEqual(chipDaysLeft(0), 'Last day')
assert.strictEqual(pickedFromLabel(4, true), 'Picked from 4 quests near you in Victoria')
assert.strictEqual(pickedFromLabel(1, false), 'Picked from 1 quest in Victoria')
assert.strictEqual(todayCountLabel(12), '12 completions today')
assert.strictEqual(todayCountLabel(1), '1 completion today')
assert.strictEqual(todayCountLabel(0), 'No completions yet today')
assert.strictEqual(xpChipLabel(1280), '+1,280 XP')
assert.strictEqual(durationTail(24), 'in 24 min')
assert.strictEqual(durationTail(null), '')
assert.strictEqual(greetingLine('Rahil'), 'Hi Rahil! Today you could ')
```

- [ ] **Step 2: Run** `node apps/mobile/__tests__/thisWeekLabels.test.js`. Expected: FAIL, `Cannot find module '../lib/thisWeekLabels.js'`.
- [ ] **Step 3: Implement** `thisWeekLabels.js` (reuse `plural` and `NBSP` from `./copy.js`; use `Intl.DateTimeFormat('en-GB', { timeZone: 'America/Vancouver', weekday: 'short', day: 'numeric', month: 'short' })` with the parts reordered to weekday, day, month), the `.d.ts`, and the `COLOR` additions.
- [ ] **Step 4: Run** `cd apps/mobile && npm test && npx tsc --noEmit`. Expected: every suite prints `ok …` lines with no failures, and tsc exits 0.
- [ ] **Step 5: Commit** with the message `feat(this-week): copy helpers and on-ink tokens`.

### Task 2: City note data

**Files:**
- Modify: `apps/mobile/hooks/useThisWeek.ts` (`CityNote` and `loadCity`)

**Interfaces:**
- Produces `CityNote`: `{ id, userId, username, avatarUrl, phrase /* action phrase only */, category, cutoutUrl, isYou, completedAt: string, xp: number, photoUrl: string | null, durationMin: number | null }`.

- [ ] **Step 1:** Extend the `completions` select to `id, user_id, completed_at, photo_url, profile:profiles(username, avatar_url), quest:quests(title, action_phrase, category, cutout_url, duration_min, xp_reward)`. Set `phrase` to `phraseFor(quest)` from `lib/thisWeek` (lowercased, no duration). Fill the new fields, with `xp` from `quest.xp_reward ?? 0`.
- [ ] **Step 2: Run** `npx tsc --noEmit`. Expected: the only errors are in `app/(tabs)/index.tsx` at the old `note.phrase` usage, or none. Task 4 replaces that usage.
- [ ] **Step 3: Commit** with the message `feat(this-week): city notes carry time, XP and proof photo`.

### Task 3: Section components

**Files:** create the six `components/thisweek/*.tsx` files listed in File structure.

**Interfaces (props, consumed by Task 4):**
- `WeekHeader({ now: Date })`. Centred `BrandText` `Quest!` (size `header`) in `CATEGORY.fitness.color` with a sun `textShadow` (radius 16, opacity 0.35). Below it, a row: `<Title color={COLOR.white}>This week!</Title>` and a date chip (`RADIUS.control`, `COLOR.onInkFill`, padding `s1`/`s3`). The chip's first line is a 6pt `CATEGORY.food.color` dot plus `chipDate(now)` in white `Small`. The second line is `chipDaysLeft(daysLeftInVictoria(now))` in `inkFaint` `Small`.
- `WeekSentence({ name, picked: PickedQuest[], onOpen(id: string) })`. The `Sentence` is in `inkFaint`. Each phrase is a nested white `Sentence` with `onPress`, `accessibilityRole="button"` and `accessibilityLabel={phrase}`. Each phrase is followed by a decorative `<Sticker size="inline" tilt={±6} />`. Joiners are `''`, `, `, and `, and ` before the last phrase. The sentence ends with `.`. Its states are `Finding this week…`, `Couldn’t load this week. Pull to try again.` and `Hi ${name}! Nothing new near you this week.`
- `PickedFromPill({ poolSize, usedLocation, friends: WeekFriend[], newCount, onOpenQuests() })`. A centred pill (`RADIUS.pill`, `COLOR.onInkFill`, min height 36, `hitSlop` up to 48) holds: overlapping friend avatars (size 20, `-6` overlap, white ring), `pickedFromLabel` in `inkFaint` `Small`, and an Ionicons `compass-outline` icon (14). When `newCount > 0`, a white `Small` link `${newCount} new this week` with a `chevron-forward` icon sits under it, centred, and also calls `onOpenQuests`.
- `StandingCard({ standing: Standing | null, onPress() })`. A `Pressable` card with `RADIUS.card`, a 1pt `COLOR.onInkRule` border and `COLOR.onInkCard` fill. One white `Body` paragraph: `You’re `, then `ordinal(rank)` inside `PenRing` (`CATEGORY.food.color`), then ` with `, then `xpLabel(weeklyXp)` bold in `CATEGORY.fitness.color`, then `. `, the `passLine`, and the `streakLine` with `N weeks` bold, followed by an Ionicons `flame` icon (16, `CATEGORY.sponsored.color`) and `.`. With no rank, it shows `Finish a quest and you’ll show up this week.`
- `CitySheet({ notes: CityNote[], todayCount: number, onOpenFeed() })`. Fill `COLOR.paper`. Top radius `RADIUS.sheet` only, and it runs to the bottom of the screen. It has a 40×4 `COLOR.grabber` bar. The header row has a `Heading` `From the city:` with Ionicons `navigate-outline` (20, `CATEGORY.community.color`, as in the mockup), and a chip (`secondaryFill`, `RADIUS.pill`) holding a 7pt `COLOR.verified` dot and `todayCountLabel`. A `COLOR.rule` hairline follows. Then the `CityNoteRow`s, or the empty state `Nobody’s posted today. Go be first.` The footer has `shield-checkmark-outline` with `All verified by GPS geofence` in soft `Small`, and a right-aligned `Open City feed` link with an `arrow-forward` icon (bodyStrong, min height 48).
- `CityNoteRow({ note: CityNote, onPress() })`. A row with min height 72, a `COLOR.rule` bottom hairline and gap `s3`. Left: a `Pillow` (`PILLOW_SIZES.row`, ink edge) from `note.photoUrl`, falling back to `Avatar size={52}` when the photo is null. A 20pt `COLOR.verified` circle with a white `checkmark` icon (11) sits bottom-right with a 2pt paper ring and `accessibilityLabel="Verified"`. Middle line 1: a `Name` (`You` if `isYou`), `formatRelativeTime(completedAt)` in soft `Small`, and on the right a pill with `withAlpha(getCategory(category).color, 0.22)` fill and `Micro` ink `xpChipLabel(xp)`. Middle line 2: soft `Body` with `…`, the bold ink `phrase` and ` ${durationTail(durationMin)}`, limited to 2 lines. Right: `<Sticker size="row" alt={…} />`. The whole row is one `Pressable` with the label `${name} finished ${phrase}, ${xp} XP`.

- [ ] **Step 1:** Implement the six components.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint:tokens`. Expected: tsc exits 0 apart from the known `index.tsx` usage, and there are no lint findings in `components/thisweek/`.
- [ ] **Step 3: Commit** with the message `feat(this-week): Cutouts section components`.

### Task 4: Compose the screen

**Files:**
- Rewrite: `apps/mobile/app/(tabs)/index.tsx`
- Modify: `docs/design/QUEST-FABLE-CAMPAIGN-LEDGER.md` (Parked line)

**Interfaces:** consumes everything from Tasks 1–3.

- [ ] **Step 1:** The screen is an ink `View`. Inside, a `ScrollView` with the `RefreshControl` (white tint) holds the top block and then `CitySheet`. The top block has `paddingTop: insets.top + SPACE.s4`, gutter `s4` and gap `s3`, and contains `WeekHeader`, `WeekSentence`, `PickedFromPill` and `StandingCard`. `CitySheet` sits 16pt below the top block, with bottom padding `insets.bottom + TAB_BAR_CLEARANCE`. Navigation targets: phrase → `/quest/${id}?source=this-week`; pill and new link → `/(tabs)/quests`; standing → `/(tabs)/leaderboard`; rows and footer → `/(tabs)/feed`. Keep the `weekly_drop_seen` tracking effect unchanged. Remove the bell, starter card, XP banner and the `useXpBoosts` / `useUnreadNotificationCount` imports.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint:tokens && npm test`. Expected: all pass, with no lint findings in `index.tsx`.
- [ ] **Step 3: Visual check.** Run `npx expo start --web`, open the browser pane at a 390×844 viewport, and compare against the mockup: section order, the sheet running to the bottom, ring around the rank, pastel XP chips and green ticks. Then repeat at 130% text size (iOS simulator, Larger Text). Expected: nothing clips, and the title and sentence stop growing.
- [ ] **Step 4: Commit** with the message `feat(this-week): rebuild screen to Cutouts canvas` (include the ledger Parked line).

### Task 5: Tab bar active pill

**Files:**
- Modify: `apps/mobile/components/QuestTabBar.tsx`

**Interfaces:** `PILL_TABS[0].icon` becomes `'sparkles-outline'`. `TabButton`, when `focused` and not You, renders an ink pill (height 48, padding `s4`, gap 6) with a 20pt icon and a white `Small` bold label. Inactive tabs stay 48×48 icon-only in ink. Width changes are instant: no layout animation, since tab changes are instant.

- [ ] **Step 1:** Implement the change.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint:tokens`, then visually check all five tabs on web at 390pt width. Expected: the bar fits without wrapping with "Rankings" active (the longest label) and the You avatar stays round.
- [ ] **Step 3: Commit** with the message `feat(tabs): labelled active tab pill`.
