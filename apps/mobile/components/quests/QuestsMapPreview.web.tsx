/**
 * Web stand-in for the Quests map card: react-native-maps has no web build, so the
 * Expo web preview shows the same frame and overlays on a paper panel.
 */
import { View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { MapOverlays, styles, type QuestsMapPreviewProps } from './QuestsMapPreview.shared'
import { COLOR } from '@/lib/theme'

export { MAP_PREVIEW_HEIGHT } from './QuestsMapPreview.shared'

export function QuestsMapPreview({ quests, filtered, state, onOpenMap }: QuestsMapPreviewProps) {
  return (
    <View style={[styles.frame, { alignItems: 'center', justifyContent: 'center' }]}>
      <Ionicons name="map-outline" size={40} color={COLOR.inkSoft} />
      <MapOverlays count={quests.length} filtered={filtered} state={state} onOpenMap={onOpenMap} />
    </View>
  )
}
