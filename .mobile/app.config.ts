import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Teacher Tooly",
  slug: "teachertooly",
  version: "1.0.0",
  scheme: "ftt",
  // The Expo project EAS builds belong to.
  owner: "paykut",
  extra: { eas: { projectId: "168dc9ea-c864-4afa-ac36-2a68cd6b6e2c" } },
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  android: {
    package: "com.noktaparantez.teachertooly",
    // Goes up by one with every upload to Play.
    versionCode: 4,
    // Drawing over other apps is only for the developer menu.
    blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"],
    // The pairing secret must not travel to another phone with a backup.
    allowBackup: false,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#1d5fd1" },
  },
  ios: { bundleIdentifier: "com.noktaparantez.teachertooly" },
  plugins: [
    ["expo-camera", { cameraPermission: "QR kodunu okutmak ve puzzle için fotoğraf çekmek üzere kamera kullanılır.", recordAudioAndroid: false }],
    "expo-font",
    "expo-iap",
    // Photos for the jigsaw puzzle.
    ["expo-image-picker", { cameraPermission: "QR kodunu okutmak ve puzzle için fotoğraf çekmek üzere kamera kullanılır.", photosPermission: "Puzzle yapılacak fotoğrafı seçmek için kullanılır.", microphonePermission: false }],
    "expo-localization",
    "expo-sqlite",
    "expo-status-bar",
    "./plugins/short-cxx-path",
    "./plugins/release-signing",
  ],
};

export default config;
