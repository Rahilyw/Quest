import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Avatar } from '@/components/Avatar'
import { Pillow, PILLOW_SIZES } from '@/components/Pillow'
import { Sticker, questStickerAlt } from '@/components/Sticker'
import { Body, Micro, Name, Small } from '@/components/ui/Text'
import type { CityNote } from '@/hooks/useThisWeek'
import { formatRelativeTime } from '@/lib/relativeTime'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { durationTail, xpChipLabel } from '@/lib/thisWeekLabels'
import { COLOR, FONT, RADIUS, SPACE, getCategory, withAlpha } from '@/lib/theme'

const PHOTO = PILLOW_SIZES.row

/** One "From the city" completion: proof pillow, name, time, XP chip, phrase, sticker. */
export function CityNoteRow({ note, onPress }: { note: CityNote; onPress: () => void }) {
  const who = note.isYou ? 'You' : note.username
  const when = note.completedAt ? formatRelativeTime(note.completedAt) : ''
  const tail = durationTail(note.durationMin)
  const category = getCategory(note.category)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${who} finished ${note.phrase}${tail ? ` ${tail}` : ''}, ${note.xp} XP${when ? `, ${when}` : ''}. Open City feed.`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.photo}>
        {note.photoUrl ? (
          <Pillow uri={sizedImageUrl(note.photoUrl, { width: 120, height: 136 })} {...PHOTO} />
        ) : (
          <Avatar username={note.username} uri={note.avatarUrl} size={52} />
        )}
        <View style={styles.tick}>
          <Ionicons name="checkmark" size={11} color={COLOR.white} />
        </View>
      </View>
      <View style={styles.copy}>
        <View style={styles.top}>
          <Name numberOfLines={1} style={styles.name}>
            {who}
          </Name>
          {when ? <Small tone="soft">{when}</Small> : null}
          <View style={[styles.xp, { backgroundColor: withAlpha(category.color, 0.22) }]}>
            <Micro tabular>{xpChipLabel(note.xp)}</Micro>
          </View>
        </View>
        <Body tone="soft" numberOfLines={2}>
          {'…'}
          <Body style={styles.phrase}>{note.phrase}</Body>
          {tail ? ` ${tail}` : ''}
        </Body>
      </View>
      <Sticker uri={note.cutoutUrl} size="row" alt={questStickerAlt({ title: note.phrase, cutout_alt: note.cutoutAlt })} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s3,
    paddingVertical: SPACE.s3,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLOR.rule,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  photo: { width: PHOTO.width, height: PHOTO.height, alignItems: 'center', justifyContent: 'center' },
  tick: {
    position: 'absolute',
    right: -5,
    bottom: -3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLOR.verified,
    borderWidth: 2,
    borderColor: COLOR.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s2 },
  name: { flexShrink: 1 },
  xp: {
    marginLeft: 'auto',
    paddingVertical: 3,
    paddingHorizontal: SPACE.s2,
    borderRadius: RADIUS.pill,
  },
  phrase: { fontFamily: FONT.bold, color: COLOR.ink },
})
