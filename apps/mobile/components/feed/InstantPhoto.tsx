/**
 * InstantPhoto: the proof photo as a dual-camera instant (BRAND.md §7).
 * The place shot fills a 4:3 frame; the player's selfie rides top-left as a
 * Pillow. One tap opens the viewer, two taps inside 250 ms love the post.
 */

import { useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Pillow } from '@/components/Pillow'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { useSignedSelfie } from '@/lib/selfieUrl'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'

const DOUBLE_TAP_MS = 250
const HEART_IN_MS = 180
const HEART_HOLD_MS = 320
const HEART_OUT_MS = 220
const HEART_SIZE = 84
const SELFIE_SHARE = 0.26
const NATIVE_DRIVER = Platform.OS !== 'web'

export interface InstantPhotoProps {
  photoUrl: string
  /** Storage path in the private selfie bucket, or null. */
  selfiePath: string | null
  /** Display width in points; height follows at 4:3. */
  width: number
  onDoubleTap: () => void
  onPress: () => void
  label: string
}

export function InstantPhoto({ photoUrl, selfiePath, width, onDoubleTap, onPress, label }: InstantPhotoProps) {
  const height = Math.round((width * 3) / 4)
  const selfieWidth = Math.round(width * SELFIE_SHARE)
  const selfieHeight = Math.round((selfieWidth * 9) / 8)
  const selfie = useSignedSelfie(selfiePath)
  const reduceMotion = useReduceMotion()

  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const scale = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(
    () => () => {
      if (tapTimer.current) clearTimeout(tapTimer.current)
    },
    []
  )

  function popHeart() {
    if (reduceMotion) return
    scale.stopAnimation()
    opacity.stopAnimation()
    scale.setValue(0.4)
    opacity.setValue(1)
    Animated.sequence([
      Animated.timing(scale, { toValue: 1, duration: HEART_IN_MS, useNativeDriver: NATIVE_DRIVER }),
      Animated.delay(HEART_HOLD_MS),
      Animated.timing(opacity, { toValue: 0, duration: HEART_OUT_MS, useNativeDriver: NATIVE_DRIVER }),
    ]).start()
  }

  function handlePress() {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current)
      tapTimer.current = null
      onDoubleTap()
      popHeart()
      return
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null
      onPress()
    }, DOUBLE_TAP_MS)
  }

  function handleAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'like') onDoubleTap()
    else if (event.nativeEvent.actionName === 'activate') onPress()
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="imagebutton"
      accessibilityLabel={label}
      accessibilityHint="Opens the photo"
      accessibilityActions={[{ name: 'activate' }, { name: 'like', label: 'Love' }]}
      onAccessibilityAction={handleAction}
      style={[styles.frame, { width, height }]}
    >
      <Image
        source={{ uri: sizedImageUrl(photoUrl, { width: width * 2, height: height * 2 }) }}
        style={styles.photo}
        resizeMode="cover"
      />
      {selfie ? (
        <View style={styles.selfie} pointerEvents="none">
          <Pillow uri={selfie} width={selfieWidth} height={selfieHeight} edge="white" />
        </View>
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[styles.heartLayer, { opacity, transform: [{ scale }] }]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Ionicons name="heart" size={HEART_SIZE} color={COLOR.white} />
      </Animated.View>
    </Pressable>
  )
}

/** Tracks the system reduce-motion setting, including changes while mounted. */
function useReduceMotion(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (alive) setOn(value)
      })
      .catch(() => {})
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])
  return on
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: RADIUS.control + 4,
    borderWidth: 2,
    borderColor: COLOR.white,
    overflow: 'hidden',
    backgroundColor: COLOR.secondaryFill,
  },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  selfie: { position: 'absolute', top: SPACE.s2, left: SPACE.s2 },
  heartLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
