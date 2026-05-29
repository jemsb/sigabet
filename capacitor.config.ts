import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sigabet.ordertracker',
  appName: 'Siga Bet Order Tracker',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
