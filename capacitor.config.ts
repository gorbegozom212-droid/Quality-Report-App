import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.semansac.qualityreport',
  appName: 'Quality Report App',
  webDir: 'public',
  bundledWebRuntime: false,
  android: { allowMixedContent: false }
};

export default config;
