/** Every code a result can carry. */
export type MobileCode = 'unsupported' | 'plugin-missing' | 'permission-denied' | 'services-disabled' | 'timeout' | 'cancelled' | 'unavailable' | 'invalid' | 'not-allowed';
export type MobileFeature = 'location' | 'share' | 'external' | 'notifications' | 'lifecycle' | 'back' | 'links';
/** What a call gives: the value, or the code of what a phone is expected to do instead. Nothing is thrown for those. */
export type Result<T> = { ok: true; value: T } | { ok: false; code: MobileCode; reason?: string };
export type PermissionState = 'granted' | 'denied' | 'prompt';
/** 'yes', 'no' (this provider has no such feature) or 'plugin-missing' (it would, were its plugin given). */
export type Support = 'yes' | 'no' | 'plugin-missing';
/** The function that stops a handler. Call it when the component goes. */
export type Stop = () => void;

export declare const CODES: readonly MobileCode[];
export declare const FEATURES: readonly MobileFeature[];
export declare function ok<T>(value: T): Result<T>;
export declare function fail(code: MobileCode, reason?: string): Result<never>;
/** What a provider throws for a thing a phone is expected to do. */
export declare class MobileFault extends Error { code: MobileCode; reason: string; fault: true; constructor(code: MobileCode, reason?: string); }
export declare function fault(code: MobileCode, reason?: string): MobileFault;

export interface Position {
  latitude: number;
  longitude: number;
  /** The radius, in metres, the device says it is within; null when it does not say. */
  accuracyM: number | null;
  /** When the position was taken (ms since 1970). */
  timestamp: number;
}
export interface LocationOptions {
  /** 'approximate' (default: enough for a town or a district) or 'precise'. The system may still give a person the choice. */
  accuracy?: 'approximate' | 'precise';
  /** Give up after this long (default 15000). */
  timeoutMs?: number;
  /** A position this old is still good (default 0: a new one). */
  maximumAgeMs?: number;
  /** Aborted: the result is { ok: false, code: 'cancelled' }, and what the device says later is dropped. */
  signal?: AbortSignal;
}
export interface OpenedLink { url: string; scheme: string; host: string; path: string; params: Record<string, string>; hash: string; }
export interface LinkRules {
  /** Allowed schemes (default ['https']). */
  schemes?: string[];
  /** Exact host names for http(s) links. None given: no http(s) link passes. */
  hosts?: string[];
  /** Path prefixes, by whole segments, or RegExps (default: every path). */
  paths?: (string | RegExp)[];
  /** A link that was refused, and why. */
  onReject?: (code: MobileCode, url: string) => void;
}
/** What a provider is: see the package's README, "A provider of your own". */
export interface MobileProvider {
  name: string;
  platform: string;
  supports(feature: MobileFeature): boolean | 'plugin-missing';
  location: {
    check(): Promise<string>;
    request(options: { precise: boolean }): Promise<string>;
    get(options: { precise: boolean; timeoutMs: number; maximumAgeMs: number }): Promise<{ latitude: number; longitude: number; accuracy?: number; timestamp?: number }>;
  };
  share(data: { title?: string; text?: string; url?: string }): Promise<void>;
  open(url: string): Promise<void>;
  notifications: { check(): Promise<string>; request(): Promise<string>; show(n: { id: number; title: string; body: string }): Promise<void> };
  listen(event: 'resume' | 'pause' | 'back' | 'url', fn: (payload?: string | { canGoBack?: boolean }) => void): Stop | Promise<Stop>;
  launchUrl?(): string | null | Promise<string | null>;
  leave?(how: 'exit' | 'minimize'): unknown;
}
export interface MobileOptions {
  provider: MobileProvider;
  /** The links that may open the app. */
  links?: LinkRules;
  /** Exact hosts openExternal() may go to (not given: any https host). */
  external?: { hosts?: string[] };
  /** What Android's back button does when no handler took it (default 'none'). */
  back?: 'none' | 'minimize' | 'exit';
  /** A link arriving again within this long is the same link (default 1500). */
  dedupeMs?: number;
  /** A handler of yours that threw (default: console.error). */
  onError?: (error: unknown) => void;
  now?: () => number;
}
export interface Mobile {
  /** 'ios', 'android', 'web' or the test's. */
  readonly platform: string;
  readonly provider: string;
  supports(feature: MobileFeature): Support;
  location: {
    /** Whether the app may ask where the device is. Asks nobody. */
    permission(): Promise<Result<PermissionState>>;
    /** Ask the person. From a tap, never when the app opens. */
    request(options?: Pick<LocationOptions, 'accuracy' | 'signal'>): Promise<Result<PermissionState>>;
    /** Where the device is now. Asked once; nothing is kept. */
    current(options?: LocationOptions): Promise<Result<Position>>;
  };
  /** The share sheet. A person closing it is 'cancelled'. */
  share(data: { title?: string; text?: string; url?: string }): Promise<Result<{ shared: true }>>;
  /** An https link, opened outside the app. */
  openExternal(url: string): Promise<Result<{ opened: true }>>;
  notifications: {
    permission(): Promise<Result<PermissionState>>;
    request(): Promise<Result<PermissionState>>;
    /** A notification the device shows. `once`: one with a key already shown is not shown again. */
    show(n: { title: string; body?: string; once?: string | number }): Promise<Result<{ shown: boolean }>>;
  };
  app: {
    onResume(fn: () => void): Stop;
    onPause(fn: () => void): Stop;
    /** Android's back button: 'dialog' handlers first, then 'router', then 'app' (default). Return true when it was taken. `canGoBack`: the page has somewhere to go back to. */
    onBack(fn: (event: { canGoBack: boolean }) => boolean | void, options?: { order?: 'dialog' | 'router' | 'app' }): Stop;
    /** A link opened the app. Return false when it was not for this handler: a link nobody took waits for the next one that comes. */
    onOpenURL(fn: (link: OpenedLink) => boolean | void): Stop;
  };
  links: { check(url: string): Result<OpenedLink> };
}
export declare function checkLink(url: string, rules?: LinkRules): Result<OpenedLink>;
export declare function createMobile(options: MobileOptions): Mobile;
