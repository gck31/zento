import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zento.app',
  appName: 'Zento',
  webDir: 'dist',
  android: {
    // Plain http:// LAN sync to the Mac server needs the WebView on http, not https.
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
