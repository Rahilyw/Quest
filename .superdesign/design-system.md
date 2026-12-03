# Quest! design system (Cutouts)

## Product
Quest! turns a mid-size walkable city (pilot: Victoria, BC) into a weekly game board. Players complete real-world quests (run Dallas Road, flat white at Moss Street Market, ferry to Fisherman's Wharf), prove it with a geofenced photo, and earn XP, badges and rank. Users are 20-35, on their phone outdoors, one-handed, in motion. Voice: bold, local, playful; like a friend texting plans. Specific places, plain verbs, sentence case.

Tabs: This week, Quests, City (the Quest feed), Rankings, You. The City feed is the social proof layer: other players' verified proof photos.

## Principles
1. Realness over polish. Proof photos from real players are the product, never stock imagery.
2. Colour means a kind of quest. Each category owns one bright and keeps it everywhere: folders, map pins, feed bubbles.
3. Ink means act. Buttons, the active tab, ticks and status are warm black. Colour is never "press me".
4. The proof photo leads. A player's place photo comes first, their selfie rides in its corner (BeReal-style dual camera).
5. Earned there. Every post was verified at the location; say where.

Anti-references: no AR neon (Pokemon GO), no mascots or confetti (Duolingo), no data-dense athlete stats (Strava), no coupon visuals. No emoji in UI chrome (Ionicons only). No gradients except medal artwork and photo legibility fades. No glassmorphism.

## Colour
- ink #1C1915 (text, primary buttons, active tab), inkSoft #6B665E, inkFaint #8E8A84, inkPressed #34302A
- paper #F6F2EC (screen background), paperDeep #ECE7E0 (wells, inputs), white #FFFDFA (warm white; never pure #fff)
- rule rgba(28,25,21,0.10), scrim rgba(28,25,21,0.45), verified green #34B864
- Category brights (text colour on them in brackets):
  - Fitness #FFCE1F (ink), deep #C7A118
  - Food #F2584A (ink), deep #BD453A
  - Social #C6B2F0 (ink), deep #9A8BBB
  - Community #2F6BF0 (white), deep #2553BB
  - Nature #34B864 (ink), deep #298F4E
  - Sponsored #FF9A1F (ink)

## Type
- UI font: Figtree (400, 600, 700, 800). One family for everything in the UI.
- Wordmark only: Pilowlava (the "Quest" logo font, chunky rounded display). Never for headings or labels.
- Scale: title 40/40 weight 800 letter-spacing -1.6; heading 20/26 800; body 16/24 400; bodyStrong 16/24 700; name 16/22 800; small 13/18 600; micro 11/14 700. Numbers use tabular figures.

## Shape and space
- Spacing 4, 8, 12, 16, 20, 24, 32, 48. Screen gutter 16.
- Radius: control 14, card 22, sheet 28, speech bubble 30, pill 999.
- Shadows: float (ink 14%, blur 10, y 8) for floating controls; stack (ink 10%, blur 8, y 8) for stacked items; lift (warm brown 18%, blur 12, y 10).
- Touch targets at least 44-48pt. Press feedback: scale 0.97.

## Three kinds of picture
- The place: full-bleed rectangle photo of the real location.
- The sticker: a photographed object cut out of its photo, shown as it is (no edge, no shadow), tilted -12 to +12 degrees. Peeks out of bubbles and folders.
- The pillow: a bulged squircle (about 8:9) with a 2px edge. It ONLY ever frames a real player's photo or selfie.

## Signature patterns
- Floating tab bar: warm-white pill at the bottom with four outline icons (sparkles, compass, chatbubbles, trophy); the active one is an ink pill with icon + label; the player's avatar sits beside the pill.
- Speech-bubble feed: each post is a speech bubble filled with its quest's category colour, radius 30, with a small tail; consecutive bubbles overlap slightly like a chat stack, the newer one on top. Avatar with a white ring, name, time.
- Headers: the "Quest" wordmark centred at the top, then a 40pt title left-aligned ("Quest feed!", "Your City!").

## Motion
150-250ms, ease-out. Motion shows state only (a heart landing on double-tap, a tray opening). Respect reduced motion. No page-load choreography.
