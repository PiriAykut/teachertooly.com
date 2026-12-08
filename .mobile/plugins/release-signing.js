// Signs release builds with the upload key in .mobile/keystore (upload.keystore and
// password.txt, both outside git; scripts/build-play.ps1 makes them). Without it a release is
// signed with the debug key, good for trying on a phone only, so the Play bundle refuses.
const { withAppBuildGradle } = require("expo/config-plugins");

const signing = `
def uploadDir = rootProject.file('../keystore')
def uploadKey = new File(uploadDir, 'upload.keystore')
if (uploadKey.exists()) {
    def password = new File(uploadDir, 'password.txt').getText('UTF-8').trim()
    android {
        signingConfigs {
            upload {
                storeFile uploadKey
                storePassword password
                keyAlias 'upload'
                keyPassword password
            }
        }
        buildTypes { release { signingConfig signingConfigs.upload } }
    }
}
gradle.taskGraph.whenReady { graph ->
    if (!uploadKey.exists() && !project.hasProperty('allowDebugSigning') && graph.allTasks.any { it.name == 'bundleRelease' }) {
        throw new GradleException('No upload key in .mobile/keystore. Run scripts/build-play.ps1.')
    }
}
`;

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes("uploadDir")) mod.modResults.contents += signing;
    return mod;
  });
