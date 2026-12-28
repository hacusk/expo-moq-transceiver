const {
  withDangerousMod,
  withInfoPlist,
  withPlugins,
  withPodfile,
  withXcodeProject,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const APP_MODULE_NAME = 'ExpoMoQTransceiver';
const POD_MODULE_NAME = 'ReactNativeMoQ';
const POD_SWIFT_HEADER = 'MoQ-Swift.h';
const PODFILE_MARKER = `Alias ${POD_MODULE_NAME} modulemap`;

/**
 * Expo sanitizes the display name "MoQ無線" to the Xcode target MoQ.
 * react-native-moq also builds a CocoaPods module named MoQ, and moq-swift
 * ships a Swift module named Moq. On a case-insensitive Mac those collide.
 * Give the app and the React Native pod distinct Swift module names, rename
 * the pod Clang module to match -import-underlying-module, and keep the
 * generated ObjC header name that the pod sources already import.
 */
function withAppModuleName(config) {
  return withXcodeProject(config, (config) => {
    const configurations = config.modResults.pbxXCBuildConfigurationSection();
    for (const configuration of Object.values(configurations)) {
      const buildSettings = configuration?.buildSettings;
      if (buildSettings?.PRODUCT_BUNDLE_IDENTIFIER) {
        buildSettings.PRODUCT_MODULE_NAME = APP_MODULE_NAME;
      }
    }
    return config;
  });
}

function withProviderModuleName(config) {
  return withInfoPlist(config, (config) => {
    // ExpoModulesCore looks up ExpoModulesProvider as
    // "<module>.ExpoModulesProvider". CFBundleName and CFBundleExecutable stay
    // MoQ, so point the lookup at the renamed Swift module.
    config.modResults.ExpoModulesProviderModuleName = APP_MODULE_NAME;
    return config;
  });
}

const POST_INSTALL_END = `      :ccache_enabled => ccache_enabled?(podfile_properties),
    )
  end`;

const POD_MODULE_FIX = `    installer.pods_project.targets.each do |target|
      next unless target.name == 'MoQ'
      target.build_configurations.each do |build_config|
        build_config.build_settings['PRODUCT_MODULE_NAME'] = '${POD_MODULE_NAME}'
        build_config.build_settings['SWIFT_OBJC_INTERFACE_HEADER_NAME'] = '${POD_SWIFT_HEADER}'
        header_search_paths = build_config.build_settings['HEADER_SEARCH_PATHS'] || ['$(inherited)']
        header_search_paths = [header_search_paths] if header_search_paths.is_a?(String)
        unless header_search_paths.include?('$(DERIVED_SOURCES_DIR)')
          header_search_paths << '$(DERIVED_SOURCES_DIR)'
        end
        build_config.build_settings['HEADER_SEARCH_PATHS'] = header_search_paths
      end
    end
    [
      'Target Support Files/MoQ/MoQ.modulemap',
      'Headers/Public/MoQ/MoQ.modulemap',
      'Headers/Private/MoQ/MoQ.modulemap',
    ].each do |relative_path|
      modulemap_path = File.join(installer.sandbox.root, relative_path)
      next unless File.exist?(modulemap_path)
      modulemap = File.read(modulemap_path)
      File.write(modulemap_path, modulemap.sub('module MoQ ', 'module ${POD_MODULE_NAME} '))
    end
    installer.pods_project.targets.each do |target|
      next unless target.name == 'MoQ'
      phase_name = '[local] ${PODFILE_MARKER}'
      next if target.shell_script_build_phases.any? { |phase| phase.name == phase_name }
      phase = target.new_shell_script_build_phase(phase_name)
      phase.shell_script = <<~SCRIPT
        set -e
        if [ -f "\${BUILT_PRODUCTS_DIR}/${POD_MODULE_NAME}.modulemap" ]; then
          cp "\${BUILT_PRODUCTS_DIR}/${POD_MODULE_NAME}.modulemap" "\${BUILT_PRODUCTS_DIR}/MoQ.modulemap"
        fi
        compat_dir="\${BUILT_PRODUCTS_DIR}/Swift Compatibility Header"
        mkdir -p "$compat_dir"
        if [ -f "\${DERIVED_SOURCES_DIR}/${POD_SWIFT_HEADER}" ]; then
          cp "\${DERIVED_SOURCES_DIR}/${POD_SWIFT_HEADER}" "$compat_dir/${POD_SWIFT_HEADER}"
          cp "\${DERIVED_SOURCES_DIR}/${POD_SWIFT_HEADER}" "$compat_dir/${POD_MODULE_NAME}-Swift.h"
        fi
      SCRIPT
    end
    Dir.glob(File.join(installer.sandbox.root, 'Target Support Files/Pods-MoQ/*.xcconfig')).each do |xcconfig_path|
      xcconfig = File.read(xcconfig_path)
      File.write(xcconfig_path, xcconfig.gsub('/MoQ.modulemap', '/${POD_MODULE_NAME}.modulemap'))
    end
`;

function withPodModuleName(config) {
  return withPodfile(config, (config) => {
    const contents = config.modResults.contents;
    if (contents.includes(PODFILE_MARKER)) {
      return config;
    }
    if (!contents.includes(POST_INSTALL_END)) {
      throw new Error(
        'with-ios-module-name could not find the Expo post_install block in ios/Podfile'
      );
    }
    const closing = '  end';
    const opening = POST_INSTALL_END.slice(0, -closing.length);
    config.modResults.contents = contents.replace(
      POST_INSTALL_END,
      () => `${opening}${POD_MODULE_FIX}${closing}`
    );
    return config;
  });
}

function withSwiftHeaderImports(config) {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const iosRoot = path.join(
        config.modRequest.projectRoot,
        'node_modules/react-native-moq/ios'
      );
      if (!fs.existsSync(iosRoot)) {
        return config;
      }
      for (const entry of fs.readdirSync(iosRoot, { recursive: true })) {
        if (!entry.endsWith('.mm')) {
          continue;
        }
        const file = path.join(iosRoot, entry);
        const source = fs.readFileSync(file, 'utf8');
        const next = source.replace(
          `#import <MoQ/${POD_SWIFT_HEADER}>`,
          `#import "${POD_SWIFT_HEADER}"`
        );
        if (next !== source) {
          fs.writeFileSync(file, next);
        }
      }
      return config;
    },
  ]);
}

module.exports = function withIosModuleName(config) {
  return withPlugins(config, [
    withAppModuleName,
    withProviderModuleName,
    withPodModuleName,
    withSwiftHeaderImports,
  ]);
};
