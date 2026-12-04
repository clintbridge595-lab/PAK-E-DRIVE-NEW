import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pakedrive.official',
  appName: 'PAK E DRIVE',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#141032',
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#5038ED',
    },
  },
};

export default config;
