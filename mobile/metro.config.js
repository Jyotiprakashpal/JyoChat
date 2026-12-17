const { getDefaultConfig } = require('@react-native/metro-config');

// Keep the complete React Native Metro transformer configuration intact.
// On this Windows/Node setup Metro's worker process can fail to spawn, which
// leaves the transformer undefined and produces the misleading `transformFile`
// error in the app. A single worker is sufficient for this app and avoids that
// failure while preserving the default transformer and resolver settings.
const config = getDefaultConfig(__dirname);
config.maxWorkers = 1;

module.exports = config;
