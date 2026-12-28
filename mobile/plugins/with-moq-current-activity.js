const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * react-native-moq 0.3.0 still reads ReactContextBaseJavaModule.currentActivity.
 * React Native 0.88 keeps only getCurrentActivity(); use the context property instead.
 */
module.exports = function withMoqCurrentActivity(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const file = path.join(
        config.modRequest.projectRoot,
        'node_modules/react-native-moq/android/src/main/java/com/moq/screenbroadcast/ScreenBroadcastModule.kt'
      );
      if (!fs.existsSync(file)) {
        return config;
      }
      const source = fs.readFileSync(file, 'utf8');
      const next = source.replace(
        'val activity = currentActivity ?: run {',
        'val activity = reactApplicationContext.currentActivity ?: run {'
      );
      if (next !== source) {
        fs.writeFileSync(file, next);
      }
      return config;
    },
  ]);
};
