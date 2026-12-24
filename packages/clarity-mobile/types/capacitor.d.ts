import type { MobileProvider } from './index.js';
/** The plugins the app installed. One not given is 'plugin-missing', which is not a person saying no. */
export interface CapacitorPlugins {
  /** @capacitor/app: the app coming back and going, the back button, links that open the app. */
  App?: unknown;
  /** @capacitor/geolocation */
  Geolocation?: unknown;
  /** @capacitor/share */
  Share?: unknown;
  /** @capacitor/app-launcher: an https link in the device's own browser. */
  AppLauncher?: unknown;
  /** @capacitor/browser: used when AppLauncher is not given (a browser sheet over the app). */
  Browser?: unknown;
  /** @capacitor/local-notifications */
  LocalNotifications?: unknown;
  /** @capacitor/core's Capacitor, for the platform's name. */
  Capacitor?: unknown;
}
/** The provider for an iOS or Android app made with Capacitor. It imports no plugin itself. */
export declare function capacitor(plugins?: CapacitorPlugins, env?: unknown): MobileProvider;
