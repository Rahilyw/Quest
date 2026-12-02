/**
 * Extends app.json with values that come from the build environment.
 *
 * GOOGLE_MAPS_ANDROID_API_KEY: react-native-maps draws Google Maps on Android and needs
 * this key in the native manifest. Create it in Google Cloud (Maps SDK for Android,
 * restricted to package com.quest.app) and store it as an EAS secret. When it is unset
 * the key stays undefined, so iOS and local builds are unaffected.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        ...config.android?.config?.googleMaps,
        apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY,
      },
    },
  },
})
