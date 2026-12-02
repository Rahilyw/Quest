# Components

Framework: React Native 0.88 + Expo 58 (expo-router), rendered on iOS/Android and on web via react-native-web. Styling: React Native StyleSheet with tokens from apps/mobile/lib/theme.ts (no Tailwind, no CSS files). Icons: Ionicons (@expo/vector-icons). Component library: custom.

## Text
Typography primitives: Title, Sentence, Heading, Body, BodyStrong, Name, Small, Micro (tone, color, tabular props)

### apps/mobile/components/ui/Text.tsx

```tsx
import { Text as RNText, type TextProps, type TextStyle, type StyleProp } from 'react-native'
import { COLOR, TYPE, type TypeRole } from '@/lib/theme'

/**
 * Text primitives, one per type role in docs/design/BRAND.md §4.
 * Components use these instead of setting fontFamily / fontSize themselves.
 *
 *   <Title>Quests</Title>
 *   <Body tone="soft">4 km, about 40 minutes</Body>
 */

type Tone = 'ink' | 'soft' | 'faint' | 'inverse'

const TONE: Record<Tone, string> = {
  ink: COLOR.ink,
  soft: COLOR.inkSoft,
  faint: COLOR.inkFaint,
  inverse: COLOR.white,
}

/**
 * Large roles stop growing past this system text-size multiplier so layouts hold
 * at ~130% Dynamic Type. Body roles allow a little more before clipping.
 */
const MAX_SCALE: Partial<Record<TypeRole, number>> = {
  title: 1.3,
  sentence: 1.3,
  heading: 1.4,
  body: 1.35,
  bodyStrong: 1.35,
  name: 1.35,
  small: 1.35,
  micro: 1.35,
}

export interface QuestTextProps extends TextProps {
  tone?: Tone
  /** Overrides tone with any token colour, e.g. a category's onColor. */
  color?: string
  /** Tabular figures for numbers that change (XP, counts, ranks). */
  tabular?: boolean
  style?: StyleProp<TextStyle>
}

function make(role: TypeRole, accessibilityRole?: TextProps['accessibilityRole']) {
  function QuestText({ tone = 'ink', color, tabular, style, ...rest }: QuestTextProps) {
    return (
      <RNText
        accessibilityRole={accessibilityRole}
        maxFontSizeMultiplier={MAX_SCALE[role]}
        {...rest}
        style={[
          TYPE[role],
          { color: color ?? TONE[tone] },
          tabular ? { fontVariant: ['tabular-nums'] } : null,
          style,
        ]}
      />
    )
  }
  QuestText.displayName = `Text.${role}`
  return QuestText
}

export const Title = make('title', 'header')
export const Sentence = make('sentence')
export const Heading = make('heading', 'header')
export const Body = make('body')
export const BodyStrong = make('bodyStrong')
export const Name = make('name')
export const Small = make('small')
export const Micro = make('micro')
```

## BrandText
The "Quest" wordmark in the brand display font

### apps/mobile/components/BrandText.tsx

```tsx
import { Text, type TextProps, type TextStyle } from 'react-native'
import { APP_NAME, COLORS, FONT_BRAND } from '@/lib/constants'

type BrandSize = 'display' | 'header' | 'logo' | 'inline' | 'compact'

/** Pilowlava wordmark face — logo / brand name only. */
const SIZE_MAP: Record<BrandSize, number> = {
  display: 36,
  header: 30,
  logo: 48,
  inline: 20,
  compact: 22,
}

const LETTER_SPACING: Record<BrandSize, number> = {
  display: 0,
  header: 0,
  logo: 0,
  inline: 0,
  compact: 0,
}

export interface BrandTextProps extends TextProps {
  size?: BrandSize
  uppercase?: boolean
  color?: string
}

export function BrandText({
  size = 'header',
  uppercase = false,
  color = COLORS.primary,
  style,
  children,
  ...rest
}: BrandTextProps) {
  const label = children ?? APP_NAME
  const display = uppercase ? String(label).toUpperCase() : label

  return (
    <Text
      style={[
        {
          fontFamily: FONT_BRAND,
          fontSize: SIZE_MAP[size],
          color,
          letterSpacing: LETTER_SPACING[size],
          lineHeight: SIZE_MAP[size] * 1.15,
        } as TextStyle,
        style,
      ]}
      {...rest}
    >
      {display}
    </Text>
  )
}

/** Inline "Quest!" inside body copy — nest inside a parent Text. */
export function BrandInline({ color }: { color?: string }) {
  return (
    <Text
      style={{
        fontFamily: FONT_BRAND,
        fontSize: SIZE_MAP.inline,
        color: color ?? COLORS.textPrimary,
        lineHeight: SIZE_MAP.inline * 1.2,
      }}
    >
      {APP_NAME}
    </Text>
  )
}
```

## Avatar
Round avatar image with initials fallback

### apps/mobile/components/Avatar.tsx

```tsx
import { Image, StyleSheet, Text, View } from 'react-native'
import { COLOR, FONT } from '@/lib/theme'

interface Props {
  username: string
  uri?: string | null
  size?: number
}

/**
 * A player's photo, or their initial in ink on paper. The brights belong to quest
 * categories (BRAND.md §3), so the fallback stays neutral.
 */
export function Avatar({ username, uri, size = 48 }: Props) {
  const initial = (username[0] ?? '?').toUpperCase()
  const radius = size / 2

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.image, { width: size, height: size, borderRadius: radius }]}
        accessibilityLabel={`${username}’s photo`}
      />
    )
  }

  const glyph = Math.round(size * 0.4)
  return (
    <View
      style={[styles.initials, { width: size, height: size, borderRadius: radius }]}
      accessible
      accessibilityLabel={`${username}’s photo`}
    >
      <Text
        allowFontScaling={false}
        style={[styles.initial, { fontSize: glyph, lineHeight: Math.round(glyph * 1.2) }]}
      >
        {initial}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  image: { overflow: 'hidden', backgroundColor: COLOR.paperDeep },
  initials: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: COLOR.desk,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLOR.inkFaint,
  },
  initial: {
    fontFamily: FONT.black,
    color: COLOR.ink,
    textAlign: 'center',
  },
})
```

## Pillow
Bulged-squircle proof photo shape (react-native-svg clip path); means a real person took it

### apps/mobile/components/Pillow.tsx

```tsx
/**
 * Pillow — the bulged-squircle clip shape used for ALL proof photos and selfies.
 *
 * Shape: a custom bezier path (BRAND.md §6a) that is not perfectly round and not
 * a standard rounded rectangle — it has exaggerated curvature on the long sides
 * and tighter corners, giving the "bulge" that reads as an Instax-style frame.
 *
 * Usage:
 *   <Pillow uri={completion.photo_url} width={PILLOW_SIZES.row.width} height={PILLOW_SIZES.row.height} />
 *   <Pillow uri={completion.photo_url} {...PILLOW_SIZES.viewer} edge="white" />
 */

import React, { useId } from 'react'
import { View, type ViewStyle } from 'react-native'
import Svg, {
  Defs,
  ClipPath,
  Path,
  Image as SvgImage,
} from 'react-native-svg'
import { COLOR } from '@/lib/theme'

// ---------------------------------------------------------------------------
// Standard sizes (BRAND.md §6a)
// ---------------------------------------------------------------------------

export const PILLOW_SIZES = {
  /** Used in list rows and corner stacks on the quest page. */
  row: { width: 62, height: 70 },
  /** Used in feed speech bubbles. */
  bubble: { width: 66, height: 74 },
  /** Full-screen viewer. */
  viewer: { width: 236, height: 268 },
} as const

export type PillowSize = keyof typeof PILLOW_SIZES

// ---------------------------------------------------------------------------
// Path builder
// ---------------------------------------------------------------------------

/**
 * Build the pillow bezier in absolute pixel coordinates for a given W×H.
 *
 * The normalized path (from BRAND.md §6a, `clipPathUnits="objectBoundingBox"`) is:
 *   M.5 0 C.83 0 .96.03 .985.18  1 .3 1 .7  .985.82 .96.97 .83 1  .5 1
 *         .17 1 .04.97 .015.82    0 .7 0 .3  .015.18 .04.03 .17 0  .5 0 Z
 *
 * Each (x, y) normalised coordinate maps to (x*W, y*H).
 */
function pillowPath(W: number, H: number): string {
  const x = (n: number) => n * W
  const y = (n: number) => n * H
  // prettier-ignore
  return [
    `M${x(0.5)} ${y(0)}`,
    `C${x(0.83)} ${y(0)} ${x(0.96)} ${y(0.03)} ${x(0.985)} ${y(0.18)}`,
    `${x(1)} ${y(0.3)} ${x(1)} ${y(0.7)}`,
    `${x(0.985)} ${y(0.82)} ${x(0.96)} ${y(0.97)} ${x(0.83)} ${y(1)}`,
    `${x(0.5)} ${y(1)}`,
    `${x(0.17)} ${y(1)} ${x(0.04)} ${y(0.97)} ${x(0.015)} ${y(0.82)}`,
    `${x(0)} ${y(0.7)} ${x(0)} ${y(0.3)}`,
    `${x(0.015)} ${y(0.18)} ${x(0.04)} ${y(0.03)} ${x(0.17)} ${y(0)}`,
    `${x(0.5)} ${y(0)} Z`,
  ].join(' ')
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface PillowProps {
  /** The image URI to display (remote URL or local file URI). */
  uri: string
  width: number
  height: number
  /**
   * Edge/outline colour:
   * - `'ink'`  — 2 px warm-black stroke (default; use on light backgrounds)
   * - `'white'` — 2 px warm-white stroke (use on dark or colour-filled backgrounds)
   */
  edge?: 'ink' | 'white'
  style?: ViewStyle
  accessibilityLabel?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function Pillow({
  uri,
  width,
  height,
  edge = 'ink',
  style,
  accessibilityLabel,
}: PillowProps) {
  // Each Pillow instance needs its own unique clip-path ID so multiple pillows
  // on the same screen don't share the same clip region.
  const uid = useId()
  const clipId = `pillow-clip-${uid.replace(/:/g, '')}`

  const path = pillowPath(width, height)
  const edgeColor = edge === 'white' ? COLOR.white : COLOR.ink

  return (
    <View
      style={[{ width, height }, style]}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="image"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <ClipPath id={clipId}>
            <Path d={path} />
          </ClipPath>
        </Defs>

        {/* The photo, clipped to the pillow shape */}
        <SvgImage
          href={uri}
          x={0}
          y={0}
          width={width}
          height={height}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />

        {/* 2 px outline rendered as a stroked path on top of the clip */}
        <Path
          d={path}
          fill="none"
          stroke={edgeColor}
          strokeWidth={2}
          // The stroke sits on the path centre-line, so half of it bleeds
          // outside the clip region (giving the clean edge look from the spec).
        />
      </Svg>
    </View>
  )
}

export default Pillow
```

## Sticker
Die-cut quest sticker image with tilt and baked shadow

### apps/mobile/components/Sticker.tsx

```tsx
/**
 * Sticker — a real photographed object with a white die-cut edge and a baked
 * shadow (BRAND.md §6). The admin uploads the photo; the server bakes the edge
 * and shadow into a 600px WebP, so this component only places the image.
 *
 * A quest without a sticker shows no sticker: this renders nothing when `uri`
 * is empty. There is no category default and no icon tile.
 *
 *   <Sticker uri={quest.cutout_url} size="inline" />                     decorative, beside its action phrase
 *   <Sticker uri={quest.cutout_url} size="row" alt="Soft-serve cone" />
 *   <Sticker uri={s.image_url} size="drawer" alt={s.alt_text} locked />  greyed at 28%
 */

import { Image, type ImageStyle, type StyleProp } from 'react-native'
import { COLOR } from '@/lib/theme'
import { STICKER_SIZE, clampTilt } from '@/lib/stickerBoard'

export type StickerSize = keyof typeof STICKER_SIZE

export interface StickerProps {
  uri?: string | null
  /** Named slot from BRAND.md §6 Placement, or an exact point size. */
  size: StickerSize | number
  /**
   * What the object is ("Soft-serve cone, Beacon Drive-In quest"). Without it
   * the sticker is decorative and hidden from screen readers, which suits a
   * sticker sitting beside words that already name the quest.
   */
  alt?: string | null
  /** Degrees, clamped to -12..12. */
  tilt?: number
  /** Not yet earned: a grey silhouette at 28%. */
  locked?: boolean
  style?: StyleProp<ImageStyle>
}

export function Sticker({ uri, size, alt, tilt = 0, locked = false, style }: StickerProps) {
  if (!uri) return null
  const points = typeof size === 'number' ? size : STICKER_SIZE[size]
  const t = clampTilt(tilt)
  const decorative = !alt
  return (
    <Image
      source={{ uri }}
      resizeMode="contain"
      style={[
        { width: points, height: points },
        t !== 0 ? { transform: [{ rotate: `${t}deg` }] } : null,
        locked ? { opacity: 0.28, tintColor: COLOR.inkSoft } : null,
        style,
      ]}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : locked ? `${alt}, not earned yet` : alt ?? undefined}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
    />
  )
}

/** Accessible name for a quest's sticker when the quest has no stored alt text. */
export function questStickerAlt(quest: { title?: string | null; cutout_alt?: string | null }): string {
  return quest.cutout_alt?.trim() || (quest.title ? `${quest.title} sticker` : 'Quest sticker')
}

export default Sticker
```

## SkeletonBubble
Loading placeholder for feed bubbles

### apps/mobile/components/ui/SkeletonBubble.tsx

```tsx
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { Skeleton } from '@/components/ui/Skeleton'
import { RADIUS, SPACE } from '@/lib/theme'

/** Feed-shaped bubble placeholder (City / Following stacks). */
export function SkeletonBubble({
  overlap,
  style,
}: {
  overlap?: boolean
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ marginHorizontal: SPACE.s4 }, overlap && { marginBottom: -12 }, style]}>
      <Skeleton height={108} radius={RADIUS.bubble} />
    </View>
  )
}

export function SkeletonBubbleStack({ count = 3 }: { count?: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading posts"
      style={{ paddingTop: SPACE.s2 }}
    >
      {Array.from({ length: count }, (_, i) => (
        <SkeletonBubble key={i} overlap={i < count - 1} />
      ))}
    </View>
  )
}
```

## Skeleton
Base shimmer block

### apps/mobile/components/ui/Skeleton.tsx

```tsx
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { COLOR, RADIUS } from '@/lib/theme'

/**
 * Static skeleton block (BRAND rule 9 / card E2).
 * No shimmer loops. Reduce-motion and default both render the same static fill —
 * shape carries the loading affordance, not motion.
 */
export type SkeletonProps = {
  width?: number | `${number}%`
  height?: number
  radius?: number
  style?: StyleProp<ViewStyle>
}

export function Skeleton({
  width = '100%',
  height = 14,
  radius = RADIUS.pill,
  style,
}: SkeletonProps) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: COLOR.paperDeep,
        },
        style,
      ]}
    />
  )
}
```
