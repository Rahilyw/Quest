/**
 * StoryRail: one ring per quest with completions from the last 24 hours, most
 * completions first. The ring is the quest's category colour around its sticker
 * (on a soft category tint), or its cover photo when it has no sticker. Tapping a
 * ring asks the screen to open that quest's photos in the viewer.
 */

import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native'
import { Sticker } from '@/components/Sticker'
import { Micro, Small } from '@/components/ui/Text'
import type { StoryGroup } from '@/lib/feed'
import { sizedImageUrl } from '@/lib/sizedImageUrl'
import { COLOR, getCategory, SPACE, withAlpha } from '@/lib/theme'

const RING = 64
const RING_WIDTH = 3
/** Paper gap between the ring and the image inside it. */
const RING_GAP = 2
const INNER = RING - RING_WIDTH * 2 - RING_GAP * 2
const STICKER = 40
const LABEL_WIDTH = 72

export interface StoryRailProps {
  stories: StoryGroup[]
  onOpen: (index: number) => void
}

export function StoryRail({ stories, onOpen }: StoryRailProps) {
  if (stories.length === 0) return null
  return (
    <FlatList
      horizontal
      data={stories}
      keyExtractor={(story) => story.questId}
      renderItem={({ item, index }) => <StoryRing story={item} onPress={() => onOpen(index)} />}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.rail}
      style={styles.list}
    />
  )
}

function StoryRing({ story, onPress }: { story: StoryGroup; onPress: () => void }) {
  const cat = getCategory(story.category)
  const today = `${story.count} today`
  const cover = story.coverUrl ?? story.photos[0]?.photo_url ?? null
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${story.title}, ${today}. Opens photos.`}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <View style={[styles.ring, { borderColor: cat.color }]}>
        <View style={[styles.inner, { backgroundColor: withAlpha(cat.color, 0.25) }]}>
          {story.cutoutUrl ? (
            <Sticker uri={story.cutoutUrl} size={STICKER} />
          ) : cover ? (
            <Image
              source={{ uri: sizedImageUrl(cover, { width: INNER * 2, height: INNER * 2 }) }}
              style={styles.cover}
              resizeMode="cover"
              accessible={false}
            />
          ) : null}
        </View>
      </View>
      <Small numberOfLines={1} style={styles.title}>
        {story.title}
      </Small>
      <Micro tone="soft" tabular>
        {today}
      </Micro>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  rail: { paddingHorizontal: SPACE.s4, gap: SPACE.s3 },
  item: { width: LABEL_WIDTH, minHeight: 48, alignItems: 'center', gap: 2 },
  pressed: { transform: [{ scale: 0.97 }] },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: RING_WIDTH,
    padding: RING_GAP,
    marginBottom: SPACE.s1,
  },
  inner: {
    width: INNER,
    height: INNER,
    borderRadius: INNER / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLOR.paperDeep,
  },
  cover: { width: INNER, height: INNER },
  title: { width: LABEL_WIDTH, textAlign: 'center' },
})
