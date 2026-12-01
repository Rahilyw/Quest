/**
 * The quest page's poster: the place photo full-bleed, an ink fade at the bottom with the
 * title and the facts as chips, the latest players' proof photos fanned in the corner, and
 * the quest's sticker hanging over the bottom edge. Everything is positioned inside the
 * photo, so nothing in the page below ever slides up over it.
 */
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { Pillow, PILLOW_SIZES } from '@/components/Pillow'
import { Sticker, questStickerAlt } from '@/components/Sticker'
import { Micro, Small, Title } from '@/components/ui/Text'
import type { QuestPhoto } from '@/hooks/useQuestPhotos'
import { getQuestCoverImage } from '@/lib/constants'
import { heroChips, heroLayout, type Chip } from '@/lib/questPage'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { CATEGORY, COLOR, getCategory, RADIUS, SHADOW, SPACE, withAlpha } from '@/lib/theme'
import type { Quest } from '@/lib/types'

const BACK = 48
const STICKER = 96

const FAN = [
  { rotate: '-9deg', left: 0, top: 6 },
  { rotate: '6deg', left: 12, top: 0 },
  { rotate: '0deg', left: 18, top: 3 },
] as const

function fanLayers(photos: QuestPhoto[]) {
  const trio = photos.slice(0, 3)
  if (trio.length <= 1) {
    return trio.map((photo) => ({ photo, rotate: '0deg', left: 0, top: 0, z: 1 }))
  }
  const oldestFirst = [...trio].reverse()
  const start = FAN.length - oldestFirst.length
  return oldestFirst.map((photo, i) => ({
    photo,
    rotate: FAN[start + i].rotate,
    left: FAN[start + i].left,
    top: FAN[start + i].top,
    z: i + 1,
  }))
}

const CHIP_ICON: Record<Chip['key'], keyof typeof Ionicons.glyphMap> = {
  xp: 'star',
  boost: 'flash',
  time: 'timer-outline',
  length: 'trail-sign-outline',
}

export interface QuestHeroProps {
  quest: Quest
  boosted: boolean
  height: number
  topInset: number
  photos: QuestPhoto[]
  weeklyCount: number
  onBack: () => void
  onOpenPhotos: () => void
}

export function QuestHero({ quest, boosted, height, topInset, photos, weeklyCount, onBack, onOpenPhotos }: QuestHeroProps) {
  const category = getCategory(quest.category)
  const coverUri = sizedImageUrl(getQuestCoverImage(quest), { width: 1200, height: 900 })
  const chips = heroChips(quest, { boosted })
  const layers = fanLayers(photos)
  const hasSticker = !!quest.cutout_url
  const barTop = topInset + SPACE.s2
  const { fontScale } = useWindowDimensions()
  // Fit the title between the corner photo stack and the chips, and keep the fade under all of it.
  const { titleLines, fadeHeight } = heroLayout({
    heroHeight: height,
    barTop,
    hasStack: layers.length > 0,
    chipCount: chips.length,
    fontScale,
  })

  return (
    <View style={[styles.hero, { height }]}>
      <View style={styles.photoClip}>
        <Image
          source={{ uri: coverUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityLabel={`${quest.title}, place photo`}
        />
        <Svg
          width="100%"
          height={fadeHeight}
          style={[styles.fade, { height: fadeHeight }]}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id="questHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={COLOR.ink} stopOpacity={0} />
              <Stop offset="0.4" stopColor={COLOR.ink} stopOpacity={0.55} />
              <Stop offset="1" stopColor={COLOR.ink} stopOpacity={0.82} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#questHeroFade)" />
        </Svg>
      </View>

      <View style={[styles.topBar, { top: barTop }]}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLOR.ink} />
        </Pressable>
        <View style={styles.rightColumn}>
          <View style={styles.catPill} accessible accessibilityLabel={category.label}>
            <View style={[styles.catDot, { backgroundColor: category.color }]} />
            <Small>{category.label}</Small>
          </View>
          {quest.cover_image_url ? (
            <View style={styles.credit}>
              <Micro color={COLOR.white}>Photo: Quest!</Micro>
            </View>
          ) : null}
        </View>
      </View>

      {layers.length > 0 ? (
        <Pressable
          onPress={onOpenPhotos}
          accessibilityRole="button"
          accessibilityLabel={
            weeklyCount > 0 ? `${weeklyCount} this week. Opens photos from here.` : 'Opens photos from here.'
          }
          style={[styles.stack, { top: barTop + BACK + SPACE.s3 }]}
        >
          <View style={styles.stackStage}>
            {layers.map((layer) => (
              <Pillow
                key={layer.photo.id}
                uri={sizedImageUrl(layer.photo.photo_url, { width: 186, height: 210 })}
                {...PILLOW_SIZES.row}
                style={{
                  position: 'absolute',
                  left: layer.left,
                  top: layer.top,
                  zIndex: layer.z,
                  transform: [{ rotate: layer.rotate }],
                  ...SHADOW.stack,
                }}
              />
            ))}
          </View>
          {weeklyCount > 0 ? (
            <View style={styles.tag}>
              <Micro color={COLOR.white} tabular>
                {weeklyCount} this week
              </Micro>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      <View style={[styles.titleBlock, hasSticker && styles.titleBlockSticker]}>
        <Title color={COLOR.white} numberOfLines={titleLines} maxFontSizeMultiplier={1.2} style={styles.title}>
          {quest.title}
        </Title>
        <View style={styles.chips} accessible accessibilityLabel={chips.map((c) => c.label).join(', ')}>
          {chips.map((chip) => {
            const xp = chip.key === 'xp'
            return (
              <View key={chip.key} style={[styles.chip, xp ? styles.xpChip : styles.inkChip]}>
                <Ionicons
                  name={CHIP_ICON[chip.key]}
                  size={13}
                  color={xp ? CATEGORY.fitness.deep : chip.key === 'boost' ? CATEGORY.fitness.color : COLOR.white}
                />
                <Small tabular color={xp ? COLOR.ink : COLOR.white} maxFontSizeMultiplier={1.3}>
                  {chip.label}
                </Small>
              </View>
            )
          })}
        </View>
      </View>

      {hasSticker ? (
        <View style={styles.sticker} pointerEvents="none">
          <Sticker uri={quest.cutout_url} size={STICKER} tilt={-6} alt={questStickerAlt(quest)} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { overflow: 'visible', zIndex: 2 },
  photoClip: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', backgroundColor: COLOR.ink },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  topBar: {
    position: 'absolute',
    left: SPACE.s4,
    right: SPACE.s4,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  rightColumn: { alignItems: 'flex-end', gap: SPACE.s2 },
  back: {
    width: BACK,
    height: BACK,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.float,
  },
  catPill: {
    minHeight: 36,
    backgroundColor: COLOR.white,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.s3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    ...SHADOW.float,
  },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  credit: {
    backgroundColor: COLOR.scrim,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.s2,
    paddingVertical: SPACE.s1,
  },
  stack: { position: 'absolute', left: SPACE.s4, zIndex: 3 },
  stackStage: { width: 96, height: 80 },
  tag: {
    alignSelf: 'flex-start',
    marginTop: SPACE.s2,
    backgroundColor: COLOR.ink,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.s2,
    paddingVertical: SPACE.s1,
  },
  titleBlock: {
    position: 'absolute',
    left: SPACE.s4,
    right: SPACE.s4,
    bottom: SPACE.s5,
    gap: SPACE.s3,
    zIndex: 2,
  },
  titleBlockSticker: { right: STICKER + SPACE.s2 },
  // Keeps white type readable where the fade is thin and the photo is bright.
  title: { textShadowColor: COLOR.scrim, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.s2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1,
    minHeight: 30,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
  },
  xpChip: { backgroundColor: withAlpha(CATEGORY.fitness.color, 0.9) },
  inkChip: { backgroundColor: COLOR.onInkFill, borderWidth: StyleSheet.hairlineWidth, borderColor: COLOR.onInkRule },
  sticker: { position: 'absolute', right: SPACE.s3, bottom: -28, zIndex: 3 },
  pressed: { transform: [{ scale: 0.97 }] },
})
