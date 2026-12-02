/**
 * Find quests: a search field, Nearby / Popular / New, and one category chip at a time.
 * When sorting by Nearby without location, a chip offers to turn location on (the only
 * place the Quests tab asks for it).
 */
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Small } from '@/components/ui/Text'
import type { SortMode } from '@/lib/questList'
import { CATEGORY, CATEGORY_KEYS, COLOR, RADIUS, SPACE, TYPE, withAlpha, type CategoryKey } from '@/lib/theme'

const SORTS: { key: SortMode; label: string }[] = [
  { key: 'nearby', label: 'Nearby' },
  { key: 'popular', label: 'Popular' },
  { key: 'new', label: 'New' },
]
const MAX_SCALE = 1.3

export interface QuestFiltersProps {
  query: string
  onQuery: (q: string) => void
  sort: SortMode
  onSort: (s: SortMode) => void
  category: CategoryKey | null
  onCategory: (c: CategoryKey | null) => void
  locationOff: boolean
  onEnableLocation: () => void
}

export function QuestFilters({
  query,
  onQuery,
  sort,
  onSort,
  category,
  onCategory,
  locationOff,
  onEnableLocation,
}: QuestFiltersProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={COLOR.inkSoft} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          placeholder="Search quests"
          placeholderTextColor={COLOR.inkSoft}
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={MAX_SCALE}
          accessibilityLabel="Search quests"
          style={styles.input}
        />
        {query ? (
          <Pressable onPress={() => onQuery('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={COLOR.inkSoft} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.sorts} accessibilityRole="tablist">
        {SORTS.map((option) => {
          const selected = option.key === sort
          return (
            <Pressable
              key={option.key}
              onPress={() => onSort(option.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={[styles.sort, selected && styles.sortOn]}
            >
              <Small color={selected ? COLOR.white : COLOR.ink} maxFontSizeMultiplier={MAX_SCALE}>
                {option.label}
              </Small>
            </Pressable>
          )
        })}
      </View>

      {locationOff && sort === 'nearby' ? (
        <Pressable
          onPress={onEnableLocation}
          accessibilityRole="button"
          style={({ pressed }) => [styles.locate, pressed && styles.pressed]}
        >
          <Ionicons name="locate-outline" size={16} color={COLOR.ink} />
          <Small maxFontSizeMultiplier={MAX_SCALE}>Turn on location for nearby quests</Small>
        </Pressable>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All" selected={category === null} onPress={() => onCategory(null)} />
        {CATEGORY_KEYS.map((key) => (
          <Chip
            key={key}
            label={CATEGORY[key].label}
            dot={CATEGORY[key].color}
            fill={withAlpha(CATEGORY[key].color, 0.22)}
            border={CATEGORY[key].deep}
            selected={category === key}
            onPress={() => onCategory(category === key ? null : key)}
          />
        ))}
      </ScrollView>
    </View>
  )
}

function Chip({
  label,
  selected,
  onPress,
  dot,
  fill = COLOR.paperDeep,
  border = COLOR.ink,
}: {
  label: string
  selected: boolean
  onPress: () => void
  dot?: string
  fill?: string
  border?: string
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}${selected ? ', selected' : ''}`}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [
        styles.chip,
        selected ? { backgroundColor: fill, borderColor: border } : null,
        pressed && styles.pressed,
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <Small maxFontSizeMultiplier={MAX_SCALE}>{label}</Small>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: SPACE.s3 },
  search: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    paddingHorizontal: SPACE.s4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.paperDeep,
  },
  input: { flex: 1, ...TYPE.body, color: COLOR.ink, paddingVertical: 0 },
  sorts: {
    flexDirection: 'row',
    padding: SPACE.s1,
    gap: SPACE.s1,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.paperDeep,
  },
  sort: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  sortOn: { backgroundColor: COLOR.ink },
  locate: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s2,
    minHeight: 36,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLOR.rule,
    backgroundColor: COLOR.white,
  },
  chips: { gap: SPACE.s2, paddingVertical: SPACE.s1 },
  chip: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.s1 + 2,
    paddingHorizontal: SPACE.s3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLOR.rule,
    backgroundColor: COLOR.white,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pressed: { transform: [{ scale: 0.97 }] },
})
