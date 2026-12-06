import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "TeacherTooly",
  slug: "freeteachertools",
  version: "0.1.0",
  scheme: "ftt",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  android: {
    package: "com.noktaparantez.freeteachertools",
    // The pairing secret must not travel to another phone with a backup.
    allowBackup: false,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#1d5fd1" },
  },
  ios: { bundleIdentifier: "com.noktaparantez.freeteachertools" },
  plugins: [
    ["expo-camera", { cameraPermission: "QR kodunu okutmak için kamera kullanılır.", recordAudioAndroid: false }],
    "expo-font",
    "expo-localization",
    "expo-sqlite",
    "expo-status-bar",
    "./plugins/short-cxx-path",
  ],
};

export default config;
