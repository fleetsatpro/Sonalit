import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Sonalit Mail native shell.
 *
 * The mail experience is served by the separately deployed, Cloudflare Access
 * protected Sonalit Mail Worker. Keeping the application remote means UI and
 * interaction improvements ship without rebuilding the APK.
 *
 * The login domain is allow-listed so the Cloudflare Access OTP flow can finish
 * inside the Android WebView. Access policy remains the authority for mailbox
 * authorization; the APK does not contain a Resend credential.
 */
const runtimeEnv = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env || {};
const MAIL_URL = runtimeEnv.SONALIT_MAIL_URL || 'https://sonalit-mail-staging.griffinonyari.workers.dev';
const MAIL_HOST = new URL(MAIL_URL).hostname;

const config: CapacitorConfig = {
  appId: 'io.sonalit.mail',
  appName: 'Sonalit Mail',
  webDir: 'www',
  backgroundColor: '#070a11',
  server: {
    url: MAIL_URL,
    androidScheme: 'https',
    allowNavigation: [
      MAIL_HOST,
      'griffinonyari.cloudflareaccess.com',
    ],
  },
  android: {
    backgroundColor: '#070a11',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_sonalit',
      iconColor: '#FF9A3D',
    },
  },
};

export default config;
