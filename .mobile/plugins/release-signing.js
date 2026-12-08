// Signs release builds with the key in .mobile/credentials.json, the file `eas credentials`
// downloads (it is outside git, as is the keystore it points to), so a local build and an EAS
// build use the same key. Without it a release is signed with the debug key, good for trying on
// a phone only, so the Play bundle refuses. An EAS cloud build brings its own key.
const { withAppBuildGradle } = require("expo/config-plugins");

const signing = `
def appDir = rootProject.file('..')
def credentials = new File(appDir, 'credentials.json')
if (credentials.exists()) {
    def key = new groovy.json.JsonSlurper().parse(credentials).android.keystore
    android {
        signingConfigs {
            upload {
                storeFile new File(appDir, key.keystorePath)
                storePassword key.keystorePassword
                keyAlias key.keyAlias
                keyPassword key.keyPassword
            }
        }
        buildTypes { release { signingConfig signingConfigs.upload } }
    }
}
gradle.taskGraph.whenReady { graph ->
    if (!credentials.exists() && !project.hasProperty('allowDebugSigning') && System.getenv('EAS_BUILD') != 'true' && graph.allTasks.any { it.name == 'bundleRelease' }) {
        throw new GradleException('No .mobile/credentials.json. See scripts/build-play.ps1.')
    }
}
`;

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes("credentials.json")) mod.modResults.contents += signing;
    return mod;
  });
