# Routes (expo-router, file-based)

Tabs: / This week, /quests Quests, /feed City (Quest feed), /leaderboard Rankings, /profile You. Stack screens: /quest/[id], /submit/[questId], /completion/[id], /user/[id], /notifications.

- /(auth)/forgot-password -> apps/mobile/app/(auth)/forgot-password.tsx
- /(auth)/reset-password -> apps/mobile/app/(auth)/reset-password.tsx
- /(auth)/sign-in -> apps/mobile/app/(auth)/sign-in.tsx
- /(auth)/sign-up -> apps/mobile/app/(auth)/sign-up.tsx
- /(auth)/_layout -> apps/mobile/app/(auth)/_layout.tsx
- /(tabs)/badges -> apps/mobile/app/(tabs)/badges.tsx
- /(tabs)/feed -> apps/mobile/app/(tabs)/feed.tsx
- /(tabs)/index -> apps/mobile/app/(tabs)/index.tsx
- /(tabs)/leaderboard -> apps/mobile/app/(tabs)/leaderboard.tsx
- /(tabs)/map -> apps/mobile/app/(tabs)/map.tsx
- /(tabs)/profile -> apps/mobile/app/(tabs)/profile.tsx
- /(tabs)/quests -> apps/mobile/app/(tabs)/quests.tsx
- /(tabs)/_layout -> apps/mobile/app/(tabs)/_layout.tsx
- /blocked-users -> apps/mobile/app/blocked-users.tsx
- /category/[key] -> apps/mobile/app/category/[key].tsx
- /completion/[id] -> apps/mobile/app/completion/[id].tsx
- /edit-profile -> apps/mobile/app/edit-profile.tsx
- /legal/privacy -> apps/mobile/app/legal/privacy.tsx
- /legal/terms -> apps/mobile/app/legal/terms.tsx
- /notifications -> apps/mobile/app/notifications.tsx
- /onboarding -> apps/mobile/app/onboarding.tsx
- /quest/[id] -> apps/mobile/app/quest/[id].tsx
- /recap -> apps/mobile/app/recap.tsx
- /settings -> apps/mobile/app/settings.tsx
- /submit/[questId] -> apps/mobile/app/submit/[questId].tsx
- /suggest-quest -> apps/mobile/app/suggest-quest.tsx
- /user/[id]/followers -> apps/mobile/app/user/[id]/followers.tsx
- /user/[id]/following -> apps/mobile/app/user/[id]/following.tsx
- /user/[id]/index -> apps/mobile/app/user/[id]/index.tsx
- /_layout -> apps/mobile/app/_layout.tsx

Key pages:
- /feed (City): title, notifications bell, map card, City/Following pills, overlapping category-coloured speech bubbles (FeedBubble) with avatar, name, time, action phrase, sticker.
- /quest/[id]: poster hero (photo, title, XP), how it works, where, photos from here, Start quest.
- /quests: Your City map preview, search/sort/category chips, standard quest cards.
