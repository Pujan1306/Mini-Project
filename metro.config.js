const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// Fix file watching issues
config.resolver.watchFolders = [__dirname];
config.resolver.assetExts.push(...['db', 'mp3', 'ttf']);
config.watchFolders = [__dirname];
config.maxWorkers = 2;
config.resetCache = true;

// Add polling for Windows
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      // Add headers to prevent caching issues
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return middleware(req, res, next);
    };
  },
};

// Add SQL file support
config.resolver.sourceExts.push('sql');

module.exports = withNativeWind(config, { input: './global.css' });