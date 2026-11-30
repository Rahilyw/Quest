/**
 * Web stand-in for react-native-maps, which ships no web build. metro.config.js resolves
 * 'react-native-maps' to this file only when bundling for web; iOS and Android use the
 * real package. MapView renders a quiet placeholder and the overlays render nothing, so
 * screens that import maps still load in Expo web (local demos, admin previews).
 */
import { forwardRef, useImperativeHandle, type ReactNode } from 'react'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { COLOR, RADIUS, SPACE, TYPE } from './theme'

export type LatLng = { latitude: number; longitude: number }

type MapViewProps = { style?: StyleProp<ViewStyle>; children?: ReactNode }

const noop = () => {}

const MapView = forwardRef<unknown, MapViewProps>(function MapView({ style }, ref) {
  useImperativeHandle(ref, () => ({
    fitToCoordinates: noop,
    animateToRegion: noop,
    animateCamera: noop,
  }))
  return (
    <View style={[styles.placeholder, style]}>
      <Text style={styles.label}>The map shows in the iOS and Android app.</Text>
    </View>
  )
})

const Overlay = (_props: Record<string, unknown>) => null

export const Marker = Overlay
export const Circle = Overlay
export const Polygon = Overlay
export const Polyline = Overlay
export const Callout = Overlay
export const PROVIDER_GOOGLE = 'google'
export const PROVIDER_DEFAULT = undefined

export default MapView

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLOR.paperDeep,
    borderRadius: RADIUS.card,
    padding: SPACE.s4,
    minHeight: 160,
  },
  label: { ...TYPE.small, color: COLOR.inkSoft, textAlign: 'center' },
})
