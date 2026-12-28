const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

// Keep Ninja's generated object paths below the Windows MAX_PATH limit.
module.exports = function withWindowsCmake(config) {
  if (process.platform !== 'win32') return config;
  config = withProjectBuildGradle(config, (project) => {
    const gradle = project.modResults;
    const marker = '// Short Windows paths for react-native-screens';
    if (!gradle.contents.includes(marker)) {
      gradle.contents = `${marker}
subprojects { sub ->
    if (sub.name == "react-native-screens") {
        sub.pluginManager.withPlugin("com.android.library") {
            sub.android.externalNativeBuild.cmake.buildStagingDirectory = new File(rootDir, "../.expo/cxx/screens")
            sub.android.defaultConfig.externalNativeBuild.cmake.arguments "-DCMAKE_OBJECT_PATH_MAX=200"
        }
    }
}
` + gradle.contents;
    }
    return project;
  });
  return withAppBuildGradle(config, (project) => {
    const gradle = project.modResults;
    const marker = '// Ocean Finance Windows CMake';
    if (!gradle.contents.includes(marker)) {
      gradle.contents += `
${marker}
android {
    externalNativeBuild {
        cmake { buildStagingDirectory = new File(rootDir, "../.expo/cxx") }
    }
    defaultConfig {
        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=250" } }
    }
}

// Shorten the generated binary directories so CMake can hash long object names.
tasks.matching { it.name == "generateAutolinkingNewArchitectureFiles" }.configureEach {
    doLast {
        def cmakeFile = new File(project.buildDir, "generated/autolinking/src/main/jni/Android-autolinking.cmake")
        if (cmakeFile.exists()) {
            def content = cmakeFile.getText("UTF-8")
                .replace("safeareacontext_autolinked_build)", "sa)")
                .replace("rnscreens_autolinked_build)", "sc)")
                .replace("rnsvg_autolinked_build)", "sv)")
            cmakeFile.setText(content, "UTF-8")
        }
    }
}
`;
    }
    return project;
  });
};
