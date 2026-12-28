const { withAndroidManifest } = require('expo/config-plugins');

/** Local MoQ relays are commonly plain HTTP on a LAN address. */
module.exports = function withCleartextRelay(config) {
  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return config;
  });
};
