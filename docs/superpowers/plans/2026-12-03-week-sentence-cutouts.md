# This Week Sentence Cutouts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the This week sentence read like the Cutouts "Today" screen and Apple Music Replay. It becomes big bold text where each quest's real die-cut sticker sits inside the line like a word, sized to the line and aligned to it, and never covering a letter or another sticker.

**Architecture:**
- **Metrics:** a pure, node-tested module (`lib/inlineCutout.js`) works out the slot and image geometry from the font size and line height, and glues each sticker to the last word of its phrase so the two never wrap apart.
- **Component:** a small `InlineCutout` draws the sticker. A short inline slot sits on the text baseline and takes up horizontal space in the text flow. The sticker image is absolutely positioned and centred on the line box, so it is exactly one line tall and can't reach the line above or below.
- **Screen:** `WeekSentence` uses a new `TYPE.weekSentence` token.

**Tech Stack:** Expo 58, React Native 0.88 (inline Views inside Text), react-native-web, the existing `Sticker` component, and the admin `sticker-pipeline.js` (sharp) for the local test cutout.

**Spec:**
- The owner's brief of 2026-12-03, with two references:
  - the Apple Music Replay '26 cards: big bold text, dimmed connectors, inline pictures about one line tall;
  - the Cutouts "Today" screen: real objects sitting in the gaps of the sentence.
- The owner's requirements, verbatim intent: custom cutouts per quest, "like a sticker in the sentence without cutting out other letters or pictures", "they need to align perfectly for each custom cutout-sticker".
- BRAND.md §6 (stickers: source, processing, placement) and §9 (voice).

## Global Constraints

- **Branch:** `cursor/week-cutouts`, cut from `cursor/city-feed`.
- **Type:**
  - New token `TYPE.weekSentence = { fontFamily: FONT.black, fontSize: 30, lineHeight: 44, letterSpacing: -0.8 }`.
  - The 44 pt line height equals BRAND.md's 44 × 44 sentence-sticker slot, so a sticker is exactly one line tall.
  - Connector words use `COLOR.inkFaint` and phrases use `COLOR.white`, as today. `maxFontSizeMultiplier={1.3}`.
- **No overlap, by construction:**
  - The sticker image is at most `lineHeight` × `lineHeight` (44 × 44) and is centred on its own line box, so it can never reach the glyphs of the line above or below.
  - Its slot is `lineHeight` wide plus 6 pt on each side, so it can never cover a neighbouring letter or sticker.
  - The tilt alternates −6° / +6°. Cutouts are transparent at their corners, so the rotated square stays inside the slot.
- **Alignment:**
  - The slot is an inline `View` `capHeight` tall (`round(fontSize × 0.72)` = 22 pt), so it sits on the text baseline the same way on iOS, Android and web.
  - The image is absolutely positioned with `top = (capHeight − lineHeight) / 2` (−11 pt), centring the 44 pt sticker on the cap height. The image does not change the line height.
  - All numbers come from `inlineCutoutMetrics` (Task 1). No component may hard-code them.
- **Wrapping:** each sticker is glued to the last word of its phrase with a non-breaking space, so a sticker never starts a line on its own. The comma or "and" after it follows the existing `sentenceJoiner`.
- **Placement:** after its phrase, per BRAND.md §6 Placement. The phrase stays the tap target. The sticker is decorative: hidden from accessibility, and the phrase's label is unchanged.
- **A quest without a cutout shows no sticker:** no category default, no icon tile, no place photo (BRAND.md §6). Its phrase is just bold words.
- **Unchanged:** loading, error and empty copy, and the `weekly_drop_seen` analytics. Tokens only (`npm run lint:tokens` 0). No emoji.
- **Getting cutouts:** owners upload a real photo per quest through the existing admin uploader (`apps/admin/components/QuestCutoutUploader.tsx`). It removes the plain backdrop, adds the warm-white die-cut edge and shadow, trims, and stores a 600 px WebP in `quest-cutouts`. No admin change in this plan.

## Review Focus

1. **Wrapping:** a long phrase whose sticker would fall at the end of a line must wrap together with its last word. A sticker never sits alone at the start of a line, and a line never ends in a lone space before a sticker. Pinned by the `glueLastWord` tests in Task 1 and the 320 pt visual check in Task 3.
2. **130% text size:** the line height scales with the text, so the slot and image must scale with it too. No overlap at 1.3×. Pinned by the `inlineCutoutMetrics` scale test in Task 1 and the 130% visual check in Task 3.
3. **A cutout that fails to load:** nothing shows, and no broken-image box or gap wider than the normal word space appears. Pinned by the `onError` handling in Task 2 and the visual check with a bad URL in Task 3.
4. **Pale objects on white backdrops** (the matcha cup's milk layer): the pipeline's backdrop removal must keep the cup whole. Pinned by the Task 3 pipeline run, with the output inspected visually.
5. **Mixed picks** (some quests with cutouts, some without): spacing and joiners read naturally, with no double spaces. Pinned by the Task 3 visual check.

---

### Task 1: Inline cutout metrics (`lib/inlineCutout.js`)

**Files:**
- Create: `apps/mobile/lib/inlineCutout.js`, `apps/mobile/lib/inlineCutout.d.ts`
- Test: `apps/mobile/__tests__/inlineCutout.test.js`, appended to the `test` script.

**Interfaces:**
- **Produces:**
  - `inlineCutoutMetrics({ fontSize, lineHeight, scale = 1 }): { slotWidth: number; slotHeight: number; image: number; top: number; gap: number }`
  - `glueLastWord(phrase: string): { lead: string; last: string }`, where `lead` ends with a normal space (or is empty) and `last` is the final word. The component renders `lead`, then `last` plus a non-breaking space plus the sticker, inside one non-wrapping run.
  - `STICKER_TILTS = [-6, 6]`

- [ ] **Step 1: Write the failing tests** (the CJS `check()` style of `feed.test.js`):

```js
const NB = ' '
deepStrictEqual(inlineCutoutMetrics({ fontSize: 30, lineHeight: 44 }),
  { slotWidth: 56, slotHeight: 22, image: 44, top: -11, gap: 6 })
deepStrictEqual(inlineCutoutMetrics({ fontSize: 30, lineHeight: 44, scale: 1.3 }),
  { slotWidth: 73, slotHeight: 29, image: 57, top: -14, gap: 8 })   // rounded, scales with text
const m = inlineCutoutMetrics({ fontSize: 30, lineHeight: 44 })
ok(m.image <= 44)                                  // never taller than the line
strictEqual(m.slotWidth, m.image + 2 * m.gap)      // never covers a neighbour
deepStrictEqual(glueLastWord('grab a matcha at Habit Coffee'), { lead: 'grab a matcha at Habit ', last: 'Coffee' })
deepStrictEqual(glueLastWord('picnic'), { lead: '', last: 'picnic' })
deepStrictEqual(glueLastWord('  run  Dallas   Road '), { lead: 'run Dallas ', last: 'Road' })
deepStrictEqual(glueLastWord(''), { lead: '', last: '' })
deepStrictEqual(STICKER_TILTS, [-6, 6])
ok(!require('fs').readFileSync(require.resolve('../lib/inlineCutout.js'), 'utf8').includes("require('@quest/"))
```

- [ ] **Step 2: Run it and watch it fail.** Run `node __tests__/inlineCutout.test.js`. Expected: cannot find module.
- [ ] **Step 3: Implement the module.** All values are rounded to whole points.
  - `image = round(lineHeight × scale)`
  - `gap = round(6 × scale)`
  - `slotWidth = image + 2 × gap`
  - `slotHeight = round(fontSize × scale × 0.72)`
  - `top = round((slotHeight − image) / 2)`
- [ ] **Step 4: Run the tests and watch them pass.** Run `node __tests__/inlineCutout.test.js && npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit with the message `feat(this-week): inline cutout metrics and word gluing`.

### Task 2: `InlineCutout` and the sentence

**Files:**
- Create: `apps/mobile/components/thisweek/InlineCutout.tsx`
- Modify:
  - `apps/mobile/lib/theme.ts`: add `TYPE.weekSentence`.
  - `apps/mobile/components/thisweek/WeekSentence.tsx`.

**Interfaces:**
- **Consumes:** `inlineCutoutMetrics`, `glueLastWord`, `STICKER_TILTS` (Task 1); `Sticker`; `useWindowDimensions().fontScale`, clamped to 1.3.
- **Produces:** `InlineCutout` props: `{ uri: string; tilt: number; metrics: ReturnType<typeof inlineCutoutMetrics> }`

- [ ] **Step 1: Build `InlineCutout`.**
  - The outer `View` is `{ width: slotWidth, height: slotHeight }` with `overflow: 'visible'` and `pointerEvents="none"`, hidden from accessibility.
  - Inside, the `Sticker` (size = `image`, `tilt`) is absolutely positioned at `{ left: gap, top }`.
  - If the image fails to load, render nothing for the slot. `Sticker` gains an optional `onError`; on error, `InlineCutout` returns `null`.
- [ ] **Step 2: Rewrite the phrase run in `WeekSentence`.**
  - Each phrase renders as `{joiner}{lead}` followed by one nested `Text` containing `last`, plus, when `cutout_url` is set, a non-breaking space and `<InlineCutout>`.
  - The nested `Text` keeps the phrase's `onPress`, `accessibilityRole="link"` and `accessibilityLabel={phrase}`.
  - The outer `Sentence` uses `style={TYPE.weekSentence}`, through the `Text` primitive or by passing the style, whichever the primitives allow. Do not add a raw `fontSize` (`lint:tokens`).
  - Metrics come from `inlineCutoutMetrics({ ...TYPE.weekSentence, scale: min(fontScale, 1.3) })`.
- [ ] **Step 3: Run the checks.** Run `npx tsc --noEmit && npm run lint:tokens && npm test`. Expected: all pass.
- [ ] **Step 4: Commit.** Commit with the message `feat(this-week): cutouts sit inside the sentence, line-tall and aligned`.

### Task 3: Real cutout and visual check

**Files:** none committed. This task uses the local database and storage only.

- [ ] **Step 1: Run the matcha photo through the pipeline.** Run the owner's matcha photo (`images/11.webp` in the session's image folder) through `apps/admin/lib/sticker-pipeline.js` `processSticker` with a node script in the plan workspace.
  - Inspect the output PNG or WebP visually: the cup must be whole, including the pale milk at the bottom, with a white die-cut edge and a soft shadow.
  - If the pale part is eaten away, record a finding and process a version with the backdrop already transparent. Do not change the pipeline in this plan.
- [ ] **Step 2: Upload it locally.** Upload the result to the local `quest-cutouts` bucket, using the service key from the local env script, never printed. Set `cutout_url` on the local "Habit Coffee Pitstop" quest (`7b618781-32b5-445b-9c07-40763f273fb4`).
  - So the sentence shows mixed picks, temporarily give one or two other locally picked quests a cutout too: re-use the matcha file, or process a second owner-supplied photo if one exists.
  - Record what was changed locally, so it can be undone.
- [ ] **Step 3: Check it visually on Expo web, as before** (temporary maps stub and `.env.local`, never committed):
  - **Sizes:** 390 × 844 and 320 × 568.
  - **Alignment:** every sticker sits centred on its line and covers no letters on its own line or the lines above and below.
  - **Wrapping:** no sticker starts a line on its own.
  - **130% text size:** simulate it with the browser zoom or a temporary `fontScale` override, and confirm there is still no overlap.
  - **Broken image:** a deliberately bad `cutout_url` shows no box and no gap.
  - **Mixed picks:** a quest with no cutout reads as bold words only.
- [ ] **Step 4: Report.** Record the result, with screenshots sent to the owner. Native iOS and Android baseline alignment is the owner's device check: inline Views inside Text align to the baseline on both platforms, but this is not verified on hardware.

## Parked

- An admin preview of how a cutout looks inside the sentence before saving.
- Showing the sticker before the phrase, or between words, as in the reference ("buy the new [jumper] jumper"). BRAND.md places it after the phrase.
- Per-quest sticker scale for very wide or very tall objects. The 600 px trim currently fits each object to its square.
