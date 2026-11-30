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
      // Onboarding's finish() stores the flag and navigates in the same tick, so this
      // state can still be stale. Re-read storage before bouncing back to /onboarding.
      hasCompletedOnboarding().then((complete) => {
        if (complete) setHasOnboarded(true)
        else router.replace('/onboarding')
      })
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
