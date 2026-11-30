const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Include root node_modules in watch scope so hoisted packages are bundled
config.watchFolders = [monorepoRoot];

// Resolve order: app first, then monorepo root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Force ALL react imports to app's React 19 copy.
// Without this, hoisted packages (react-native, expo-router) resolve the root React copy from the
// admin workspace, creating two React instances → "Cannot read property 'useRef' of null".
// By spoofing originModulePath to a file inside apps/mobile, Metro walks up from here and
// finds apps/mobile/node_modules/react (19.3.0, required by RN 0.88) before reaching root
// node_modules/react (19.1.0, pinned by the admin app).
// @sentry/react-native 8.28 (the version SDK 58 pins) optionally requires this expo-router
// internal inside a try/catch. expo-router 58 no longer ships it, so Metro logs an "invalid
// package.json configuration" warning for every bundle. Resolving it to an empty module gives
// Sentry the same `null` store it falls back to today, without the warnings. Remove once
// Sentry stops reaching for this path.
const SENTRY_OPTIONAL_EXPO_ROUTER_STORE = 'expo-router/build/global-state/router-store';

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === SENTRY_OPTIONAL_EXPO_ROUTER_STORE) {
    return { type: 'empty' };
  }
  // react-native-maps has no web build; on web only, swap in a placeholder (lib/mapsWebStub.tsx).
  if (platform === 'web' && moduleName === 'react-native-maps') {
    return { type: 'sourceFile', filePath: path.join(projectRoot, 'lib', 'mapsWebStub.tsx') };
  }
  // react-dom (web only) must match react exactly, so pin it to the app's copy too; otherwise
  // hoisted react-native-web resolves the admin app's react-dom 19.1.0 from the root.
  if (
    moduleName === 'react' ||
    moduleName.startsWith('react/') ||
    moduleName === 'react-dom' ||
    moduleName.startsWith('react-dom/')
  ) {
    return context.resolveRequest(
      { ...context, originModulePath: path.join(projectRoot, 'package.json') },
      moduleName,
      platform
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
