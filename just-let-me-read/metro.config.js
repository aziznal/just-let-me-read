const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Lets the bundle import the migration files (see babel.config.js).
config.resolver.sourceExts.push("sql");

module.exports = config;
