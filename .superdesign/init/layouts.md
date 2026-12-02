# Layouts

Every tab screen is full-bleed on paper (#F6F2EC) with the floating QuestTabBar at the bottom; content pads by safe-area top + 20 and bottom by TAB_BAR_CLEARANCE.

## app/_layout.tsx
Root stack: fonts, auth gate, providers

### apps/mobile/app/_layout.tsx

```tsx
import { useEffect, useState } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AnalyticsProvider } from '@/components/AnalyticsProvider'
import { FontProvider } from '@/components/FontProvider'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import { SubmissionQueueProvider } from '@/hooks/useSubmissionQueue'
import { SubmissionQueueBanner } from '@/components/SubmissionQueueBanner'
import { registerForPushNotifications } from '@/lib/notifications'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { subscribeToAuthDeepLinks } from '@/lib/auth-linking'
import { mountPushListeners } from '@/lib/push-navigation'
import { initSentry } from '@/lib/sentry'
import { supabase } from '@/lib/supabase'

initSentry()

function RootLayoutNav() {
  const { session, loading } = useAuth()
  const router = useRouter()
  const segments = useSegments()
  const [onboardingChecked, setOnboardingChecked] = useState(false)
  const [hasOnboarded, setHasOnboarded] = useState(false)

  const authScreen = segments.at(1)
  const isPasswordRecoveryScreen =
    authScreen === 'reset-password' || authScreen === 'forgot-password'

  useEffect(() => {
    return subscribeToAuthDeepLinks(() => {
      router.push('/(auth)/reset-password')
    })
  }, [router])

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        router.push('/(auth)/reset-password')
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [router])

  useEffect(() => {
    hasCompletedOnboarding().then((complete) => {
      setHasOnboarded(complete)
      setOnboardingChecked(true)
    })
  }, [])

  useEffect(() => {
    const inOnboarding = segments[0] === 'onboarding'
    if (!inOnboarding && onboardingChecked) {
      hasCompletedOnboarding().then(setHasOnboarded)
    }
  }, [segments[0], onboardingChecked])

  useEffect(() => {
    if (!session?.user.id) return
    registerForPushNotifications(session.user.id)
  }, [session?.user.id])

  useEffect(() => mountPushListeners(router), [router])

  useEffect(() => {
    if (loading || !onboardingChecked) return

    const inAuthGroup = segments[0] === '(auth)'
    const inOnboarding = segments[0] === 'onboarding'

    if (!hasOnboarded && !inOnboarding) {
      router.replace('/onboarding')
      return
    }

    if (hasOnboarded && !session && !inAuthGroup && !inOnboarding) {
      router.replace('/(auth)/sign-in')
    } else if (session && inAuthGroup && !isPasswordRecoveryScreen) {
      router.replace('/(tabs)')
    }
  }, [session, loading, onboardingChecked, hasOnboarded, segments])

  return (
    <ErrorBoundary>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="quest/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="category/[key]" options={{ presentation: 'card' }} />
        <Stack.Screen name="submit/[questId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card', headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ presentation: 'card', headerShown: false }} />
        <Stack.Screen name="blocked-users" options={{ presentation: 'card', headerShown: false }} />
        <Stack.Screen name="notifications" options={{ presentation: 'card', headerShown: false }} />
        <Stack.Screen name="suggest-quest" options={{ presentation: 'card', headerShown: false }} />
        <Stack.Screen name="recap" options={{ presentation: 'card', headerShown: false }} />
      </Stack>
      <SubmissionQueueBanner />
    </ErrorBoundary>
  )
}

export default function RootLayout() {
  return (
    <FontProvider>
      <SafeAreaProvider>
        <AnalyticsProvider>
          <AuthProvider>
            <SubmissionQueueProvider>
              <RootLayoutNav />
            </SubmissionQueueProvider>
          </AuthProvider>
        </AnalyticsProvider>
      </SafeAreaProvider>
    </FontProvider>
  )
}
```

## app/(tabs)/_layout.tsx
Tab navigator using the custom floating QuestTabBar

### apps/mobile/app/(tabs)/_layout.tsx

```tsx
import { Tabs } from 'expo-router'
import { QuestTabBar } from '@/components/QuestTabBar'

/**
 * Four icons in the pill (This week, Quests, City, Rankings) and the avatar
 * for You. Badges stay reachable as a screen, but they are not a tab.
 */
export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <QuestTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'This week' }} />
      <Tabs.Screen name="quests" options={{ title: 'Quests' }} />
      <Tabs.Screen name="feed" options={{ title: 'City' }} />
      <Tabs.Screen name="leaderboard" options={{ title: 'Rankings' }} />
      <Tabs.Screen name="profile" options={{ title: 'You' }} />
      <Tabs.Screen name="badges" options={{ href: null, title: 'Badges' }} />
      <Tabs.Screen name="map" options={{ href: null }} />
    </Tabs>
  )
}
```

## components/QuestTabBar.tsx
Floating pill tab bar: four icons (This week, Quests, City, Rankings) with a labelled ink pill on the active tab, plus the You avatar

### apps/mobile/components/QuestTabBar.tsx

```tsx
import { useCallback } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import type { BottomTabBarProps } from 'expo-router/tabs'
import { Avatar } from '@/components/Avatar'
import { useAuth } from '@/hooks/useAuth'
import { useSubmissionQueue } from '@/hooks/useSubmissionQueue'
import { COLOR, FONT, RADIUS, SHADOW, SPACE, TYPE } from '@/lib/theme'

const PILL_TABS: { name: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'index', label: 'This week', icon: 'sparkles-outline' },
  { name: 'quests', label: 'Quests', icon: 'compass-outline' },
  { name: 'feed', label: 'City', icon: 'chatbubbles-outline' },
  { name: 'leaderboard', label: 'Rankings', icon: 'trophy-outline' },
]

const YOU_ROUTE = 'profile'

/**
 * White pill with four icon buttons, plus an avatar circle for You.
 * The active icon is an ink pill. No blur.
 */
export function QuestTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const { profile } = useAuth()
  const { items: queued } = useSubmissionQueue()
  const focusedName = state.routes[state.index]?.name
  const waiting = queued.length
  const youLabel =
    waiting === 0 ? 'You' : `You, ${waiting} ${waiting === 1 ? 'proof' : 'proofs'} waiting to send`

  const go = useCallback(
    (name: string) => {
      const route = state.routes.find((item) => item.name === name)
      if (!route) return
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      })
      if (route.name !== focusedName && !event.defaultPrevented) {
        navigateToTab(route.key)
      }
    },
    [emitter, focusedName, navigateToTab, state.routes],
  )

  return (
    <View style={[styles.dock, { paddingBottom: insets.bottom + 18 }]} pointerEvents="box-none">
      <View style={styles.pill}>
        {PILL_TABS.map((tab) => (
          <TabButton
            key={tab.name}
            label={tab.label}
            icon={tab.icon}
            focused={focusedName === tab.name}
            onPress={() => go(tab.name)}
          />
        ))}
      </View>
      <TabButton
        label={youLabel}
        focused={focusedName === YOU_ROUTE}
        onPress={() => go(YOU_ROUTE)}
        avatar={{
          username: profile?.username ?? 'You',
          uri: profile?.avatar_url,
        }}
        queueCount={waiting}
      />
    </View>
  )
}

function TabButton({
  label,
  icon,
  focused,
  onPress,
  avatar,
  queueCount = 0,
}: {
  label: string
  icon?: keyof typeof Ionicons.glyphMap
  focused: boolean
  onPress: () => void
  avatar?: { username: string; uri?: string | null }
  /** Count on the You badge; label also announces the queue. */
  queueCount?: number
}) {
  const reduceMotion = useReducedMotion()
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!reduceMotion) scale.value = withTiming(0.97, { duration: 120 })
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.value = withTiming(1, { duration: 150 })
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      hitSlop={4}
    >
      <Animated.View style={animated}>
        {avatar ? (
          <View style={[styles.avatarRing, focused && styles.avatarRingOn]}>
            <Avatar username={avatar.username} uri={avatar.uri} size={44} />
            {queueCount > 0 ? (
              <View style={styles.badge} pointerEvents="none" accessibilityElementsHidden>
                <Text style={styles.badgeText} allowFontScaling={false}>
                  {queueCount > 9 ? '9+' : String(queueCount)}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[styles.iconBtn, focused && styles.iconBtnOn]}>
            <Ionicons name={icon!} size={focused ? 20 : 22} color={focused ? COLOR.white : COLOR.ink} />
            {focused ? (
              <Text style={styles.activeLabel} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
          </View>
        )}
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLOR.white,
    borderRadius: RADIUS.pill,
    padding: 4,
    ...SHADOW.float,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnOn: {
    width: 'auto',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: SPACE.s4,
    backgroundColor: COLOR.ink,
  },
  activeLabel: {
    ...TYPE.small,
    fontFamily: FONT.bold,
    color: COLOR.white,
  },
  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLOR.white,
    borderWidth: 3,
    borderColor: COLOR.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.float,
  },
  avatarRingOn: {
    borderColor: COLOR.ink,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
    borderWidth: 2,
    borderColor: COLOR.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    ...TYPE.micro,
    color: COLOR.white,
    lineHeight: 12,
  },
})
```
