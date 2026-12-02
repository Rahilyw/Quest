/**
 * "Photos from here": up to three players' proof photos as pillows, a "See all" link past
 * three, and the dashed "You next" slot. With nobody yet, one line invites you to go first.
 */
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Pillow, PILLOW_SIZES } from '@/components/Pillow'
import { Body, Heading, Micro, Small } from '@/components/ui/Text'
import type { QuestPhoto } from '@/hooks/useQuestPhotos'
import { plural } from '@/lib/copy'
import { seeAllLabel } from '@/lib/questPage'
import { formatRelativeTime } from '@/lib/relativeTime'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { COLOR, RADIUS, SPACE } from '@/lib/theme'

export interface QuestPhotosProps {
  photos: QuestPhoto[]
  loading: boolean
  onOpen: (index: number) => void
  onStart: () => void
}

export function QuestPhotos({ photos, loading, onOpen, onStart }: QuestPhotosProps) {
  const seeAll = seeAllLabel(photos.length)
  const preview = photos.slice(0, 3)
  const empty = !loading && photos.length === 0

  return (
    <View style={styles.section}>
      <View style={styles.headRow}>
        <Heading>Photos from here</Heading>
        {seeAll ? (
          <Pressable onPress={() => onOpen(0)} accessibilityRole="button" hitSlop={12}>
            <Small>{seeAll}</Small>
          </Pressable>
        ) : null}
      </View>

      {loading && photos.length === 0 ? (
        <Small tone="soft">Loading photos…</Small>
      ) : (
        <>
          {empty ? <Body tone="soft">Nobody’s done this one yet. Go be first.</Body> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {preview.map((photo, index) => {
              const when = formatRelativeTime(photo.completed_at)
              return (
                <Pressable
                  key={photo.id}
                  onPress={() => onOpen(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`${photo.username}, ${when || plural(photo.like_count, 'like')}`}
                  style={({ pressed }) => [styles.col, pressed && styles.pressed]}
                >
                  <Pillow uri={sizedImageUrl(photo.photo_url, { width: 186, height: 210 })} {...PILLOW_SIZES.row} />
                  <Small numberOfLines={1} style={styles.center}>
                    {photo.username}
                  </Small>
                  {when ? (
                    <Micro tone="soft" tabular style={styles.center}>
                      {when}
                    </Micro>
                  ) : (
                    <View style={styles.likes}>
                      <Ionicons name="heart-outline" size={12} color={COLOR.inkSoft} accessibilityElementsHidden importantForAccessibility="no" />
                      <Micro tone="soft" tabular>
                        {photo.like_count}
                      </Micro>
                    </View>
                  )}
                </Pressable>
              )
            })}
            <Pressable
              onPress={onStart}
              accessibilityRole="button"
              accessibilityLabel="You next"
              accessibilityHint="Start this quest and take the photo"
              style={({ pressed }) => [styles.col, pressed && styles.pressed]}
            >
              <View style={styles.youSlot}>
                <Ionicons name="camera-outline" size={20} color={COLOR.inkSoft} accessibilityElementsHidden importantForAccessibility="no" />
              </View>
              <Micro tone="soft">You next</Micro>
            </Pressable>
          </ScrollView>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { gap: SPACE.s3 },
  headRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: SPACE.s3 },
  row: { gap: SPACE.s3, paddingRight: SPACE.s2 },
  col: { width: 84, alignItems: 'center', gap: SPACE.s1 },
  center: { alignSelf: 'stretch', textAlign: 'center' },
  likes: { flexDirection: 'row', alignItems: 'center', gap: SPACE.s1 },
  youSlot: {
    width: PILLOW_SIZES.row.width,
    height: PILLOW_SIZES.row.height,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLOR.inkFaint,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.97 }] },
})
