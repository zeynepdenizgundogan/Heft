const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Agent skills are not part of the app.
config.resolver.blockList = [config.resolver.blockList, /[\\/]\.claude[\\/].*/].flat();

module.exports = config;
