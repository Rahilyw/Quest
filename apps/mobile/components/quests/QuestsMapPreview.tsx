/**
 * Map card at the top of Quests: one category pin and perimeter ring per quest location,
 * a count pill, and "See the map" to the full map tab. The map itself does not pan or zoom;
 * it frames the quests in view (they follow search and filters).
 */
import { Fragment, useMemo } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import MapView, { Circle, Marker } from 'react-native-maps'
import { CITY } from '@/lib/constants'
import { mapPoints, regionFor } from '@/lib/questList'
import { getCategory, withAlpha } from '@/lib/theme'
import { MapOverlays, styles, type QuestsMapPreviewProps } from './QuestsMapPreview.shared'

export { MAP_PREVIEW_HEIGHT } from './QuestsMapPreview.shared'

export function QuestsMapPreview({ quests, filtered, onOpenQuest, onOpenMap }: QuestsMapPreviewProps) {
  const points = useMemo(() => mapPoints(quests), [quests])
  const region = useMemo(() => regionFor(points, CITY), [points])
  const titles = useMemo(() => new Map(quests.map((q) => [q.id, q.title])), [quests])

  return (
    <View style={styles.frame}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        region={region}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        liteMode={Platform.OS === 'android'}
        showsUserLocation
        toolbarEnabled={false}
      >
        {points.map((point) => {
          const cat = getCategory(point.category)
          const coordinate = { latitude: point.lat, longitude: point.lng }
          return (
            <Fragment key={`${point.questId}:${point.areaId}`}>
              {point.radius ? (
                <Circle
                  center={coordinate}
                  radius={point.radius}
                  fillColor={withAlpha(cat.color, 0.18)}
                  strokeColor={cat.deep}
                  strokeWidth={1.5}
                />
              ) : null}
              <Marker
                coordinate={coordinate}
                anchor={{ x: 0.5, y: 1 }}
                tracksViewChanges={false}
                onPress={() => onOpenQuest(point.questId)}
                accessibilityLabel={titles.get(point.questId)}
              >
                <View style={styles.pinWrap}>
                  <View style={[styles.pinHead, { backgroundColor: cat.color }]} />
                  <View style={[styles.pinStem, { backgroundColor: cat.deep }]} />
                </View>
              </Marker>
            </Fragment>
          )
        })}
      </MapView>
      <MapOverlays count={quests.length} filtered={filtered} onOpenMap={onOpenMap} />
    </View>
  )
}
