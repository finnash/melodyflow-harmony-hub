import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.melodyflow_harmony_hub.twa",
  appName: "Cadence",
  webDir: "native-web",
  server: {
    url: "https://melodyflow-harmony-hub.lovable.app",
    errorPath: "index.html",
    cleartext: false,
    allowNavigation: ["melodyflow-harmony-hub.lovable.app"],
  },
  android: {
    backgroundColor: "#1C2534",
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 650,
      backgroundColor: "#1C2534",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
    },
    SystemBars: {
      insetsHandling: "disable",
    },
  },
};

export default config;
