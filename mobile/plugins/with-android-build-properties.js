const { AndroidConfig, withGradleProperties } = require('expo/config-plugins');

const BUILD_PROPERTIES = {
  // react-native-moq pulls moq-ffi built with Kotlin 2.4.
  // Expo SDK 58 compiles Android with Kotlin 2.2, which cannot read that metadata.
  'android.kotlinVersion': '2.4.10',
  // moqkit 0.4.0 declares minSdk 29, and react-native-moq itself uses 30.
  // Expo's default minSdk 24 fails the manifest merger.
  'android.minSdkVersion': '30',
  // moq-ffi uses JNA, whose desktop-only java.awt reference fails R8 in Release.
  // JNA also relies on reflection, so leave Release code unminified.
  'android.enableMinifyInReleaseBuilds': 'false',
};

module.exports = function withAndroidBuildProperties(config) {
  return withGradleProperties(config, (config) => {
    for (const [key, value] of Object.entries(BUILD_PROPERTIES)) {
      AndroidConfig.BuildProperties.updateAndroidBuildProperty(config.modResults, key, value);
    }
    return config;
  });
};
