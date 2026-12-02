# Extractable components

## QuestTabBar
- Source: apps/mobile/components/QuestTabBar.tsx
- Category: layout
- Description: Floating warm-white pill tab bar; active tab is an ink pill with icon + label; the You avatar sits outside the pill
- Extractable props: activeItem (string, default: "feed"; one of index, quests, feed, leaderboard, profile)
- Hardcoded: icons sparkles-outline (This week), compass-outline (Quests), chatbubbles-outline (City), trophy-outline (Rankings); labels; avatar

## ScreenHeader
- Source: apps/mobile/app/(tabs)/quests.tsx header block, apps/mobile/components/BrandText.tsx
- Category: layout
- Description: Centred "Quest" wordmark, then a 40pt black title left-aligned with an action on the right
- Extractable props: title (string, default: "Quest feed!"), showBell (boolean, default: true), unreadCount (number, default: 0)
- Hardcoded: wordmark font, sizes, colours

## Avatar
- Source: apps/mobile/components/Avatar.tsx
- Category: basic
- Description: Round avatar with initials fallback
- Extractable props: none
- Hardcoded: shape, ring

## Pillow
- Source: apps/mobile/components/Pillow.tsx
- Category: basic
- Description: Bulged squircle frame for players' proof photos and selfies, 8:9
- Extractable props: none
- Hardcoded: clip path, 2px edge
