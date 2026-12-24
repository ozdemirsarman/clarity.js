import type { MobileFeature, MobileCode, MobileProvider, PermissionState } from './index.js';
export interface TestSetup {
  platform?: string;
  features?: Partial<Record<MobileFeature, boolean | 'plugin-missing'>>;
  location?: { permission?: PermissionState; onRequest?: PermissionState; position?: { latitude: number; longitude: number; accuracy?: number; timestamp?: number }; fault?: MobileCode | null; hold?: boolean };
  share?: { fault?: MobileCode | null };
  notifications?: { permission?: PermissionState; onRequest?: PermissionState };
  launchUrl?: string | null;
  /** Subscribing takes a turn, as on a phone. */
  slow?: boolean;
}
export interface TestProvider extends MobileProvider {
  control: {
    /** What the provider says now: change it as the test goes. */
    state: Required<Omit<TestSetup, 'platform' | 'slow'>> & { platform: string; slow: boolean };
    /** Every call made, in order: ['location.get', { … }], ['share', { … }] … */
    calls: unknown[][];
    emit(event: 'resume' | 'pause' | 'back' | 'url', payload?: string | { canGoBack?: boolean }): void;
    /** Let a held location.get() answer. */
    release(position?: { latitude: number; longitude: number; accuracy?: number; timestamp?: number }): void;
    listening(event: string): number;
  };
}
/** A provider a test tells what to say: no device, no clock. */
export declare function testProvider(setup?: TestSetup): TestProvider;
