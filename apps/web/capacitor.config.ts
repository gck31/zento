import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zento.app',
  appName: 'Zento',
  webDir: 'dist',
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
  android: {
    // Plain http:// LAN sync to the host server needs mixed content allowed.
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'http',
    cleartext: true,
    allowNavigation: ['192.168.*', '10.*', '172.16.*', '100.*', 'localhost'],
  },
};

export default config;
