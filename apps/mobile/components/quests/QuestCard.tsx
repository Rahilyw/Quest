/**
 * One quest on the Quests list. Every card is exactly QUEST_CARD_HEIGHT tall whatever
 * the copy: the title holds 1 line, the description 2, the photo is a fixed square,
 * and text scales to at most 130% so long copy truncates instead of growing the card.
 * The full facts live in the accessibility label.
 */
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Micro, Name, Small } from '@/components/ui/Text'
import { getQuestCoverImage } from '@/lib/constants'
import { cardLines, footerLine, metaLine, type ListQuest } from '@/lib/questList'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { CATEGORY, COLOR, getCategory, RADIUS, SPACE, withAlpha } from '@/lib/theme'
import { xpChipLabel } from '@/lib/thisWeekLabels'

export const QUEST_CARD_HEIGHT = 188
const TOP_ROW = 44
const FOOTER = 48
const PHOTO = 88
const BADGE = 22
const MAX_SCALE = 1.3

export function QuestCard({ row, onOpen }: { row: ListQuest; onOpen: () => void }) {
  const cat = getCategory(row.category)
  const meta = metaLine(row)
  const xp = xpChipLabel(row.xp_reward)
  const footer = footerLine(row.weekCount)
  const cover = sizedImageUrl(getQuestCoverImage(row), { width: PHOTO * 2, height: PHOTO * 2 })

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${row.title}. ${cat.label}. ${meta}. ${xp}. ${footer}.`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <View style={[styles.chip, { backgroundColor: withAlpha(cat.color, 0.22) }]}>
          <View style={[styles.dot, { backgroundColor: cat.color }]} />
          <Small maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
            {cat.label}
          </Small>
        </View>
        <Small tone="soft" maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={styles.meta}>
          {meta}
        </Small>
        <View style={[styles.chip, styles.xpChip]}>
          <Ionicons name="star" size={12} color={CATEGORY.fitness.deep} />
          <Small tabular maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
            {xp}
          </Small>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.copy}>
          <Name maxFontSizeMultiplier={MAX_SCALE} numberOfLines={cardLines.title}>
            {row.title}
          </Name>
          <Small tone="soft" maxFontSizeMultiplier={MAX_SCALE} numberOfLines={cardLines.description}>
            {row.description}
          </Small>
        </View>
        <View style={styles.photoWrap}>
          <Image source={{ uri: cover }} style={styles.photo} accessibilityElementsHidden importantForAccessibility="no" />
          <View style={[styles.badge, { backgroundColor: cat.color }]}>
            <Ionicons name={cat.icon as keyof typeof Ionicons.glyphMap} size={12} color={cat.onColor} />
          </View>
        </View>
      </View>

      <View style={[styles.footer, { backgroundColor: withAlpha(cat.color, 0.08) }]}>
        <View style={styles.footerLine}>
          <Ionicons name="checkmark-circle-outline" size={16} color={COLOR.inkSoft} />
          <Small tone="soft" maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={styles.footerText}>
            {footer}
          </Small>
        </View>
        <Pressable
          onPress={onOpen}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Start ${row.title}`}
          style={({ pressed }) => [styles.start, pressed && styles.startPressed]}
        >
          <Micro color={COLOR.white} maxFontSizeMultiplier={MAX_SCALE} style={styles.startLabel}>
            Start
          </Micro>
          <Ionicons name="arrow-forward" size={14} color={COLOR.white} />
        </Pressable>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    height: QUEST_CARD_HEIGHT,
    borderRadius: RADIUS.card,
    backgroundColor: COLOR.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLOR.rule,
    overflow: 'hidden',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  top: {
    height: TOP_ROW,
    paddingTop: SPACE.s3,
    paddingHorizontal: SPACE.s4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1,
    height: 28,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  xpChip: { backgroundColor: withAlpha(CATEGORY.fitness.color, 0.28) },
  meta: { flex: 1 },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s3,
    paddingHorizontal: SPACE.s4,
  },
  copy: { flex: 1, gap: SPACE.s1 },
  photoWrap: { width: PHOTO, height: PHOTO },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: RADIUS.control,
    backgroundColor: COLOR.paperDeep,
  },
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 2,
    borderColor: COLOR.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    height: FOOTER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.s3,
    paddingHorizontal: SPACE.s4,
  },
  footerLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.s2 },
  footerText: { flex: 1 },
  start: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1,
    paddingHorizontal: SPACE.s4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.ink,
  },
  startPressed: { backgroundColor: COLOR.inkPressed, transform: [{ scale: 0.97 }] },
  startLabel: { letterSpacing: 0.2 },
})
