// Windows only. Ninja 1.10 (Android SDK CMake 3.22) stops at 260 characters, and from a
// deep project folder the native object files go past that. A short build folder at the
// drive root keeps them under the limit.
const path = require("path");
const { withAppBuildGradle } = require("expo/config-plugins");

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (process.platform !== "win32" || mod.modResults.contents.includes("buildStagingDirectory")) return mod;
    const drive = path.parse(mod.modRequest.projectRoot).root.split(path.sep).join("/");
    mod.modResults.contents += `
android {
    externalNativeBuild { cmake { buildStagingDirectory "${drive}.cxx-ftt" } }
}
`;
    return mod;
  });
