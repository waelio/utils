export interface SetOptions {
  /** Time-to-live in milliseconds. Entry auto-expires after this duration. */
  ttl?: number;
}

export interface StoreNamespaceLike {
  get(key: string): unknown;
  set(key: string, value: unknown): unknown;
  remove(key: string): unknown;
  has?(key: string): boolean;
  keys?(): string[];
  clear?(): void;
}

export interface StorageAdapter<TValue = unknown> {
  get(key: string): TValue | null;
  getItem(key: string): TValue | null;
  set(key: string, value: TValue, options?: SetOptions): TValue | null;
  setItem(key: string, value: TValue, options?: SetOptions): TValue | null;
  has(key: string): boolean;
  hasItem(key: string): boolean;
  remove(key: string): boolean;
  removeItem(key: string): boolean;
}

export interface MemoryStorageAdapter<TValue = unknown> extends StorageAdapter<TValue> {
  keys(): string[];
  clear(): void;
  snapshot(): Record<string, TValue>;
}

export interface SignalChange<TValue = unknown> {
  key: string;
  value: TValue | null;
  previousValue: TValue | null;
  source: "set" | "remove";
}

export type SignalListener<TValue = unknown> = (
  value: TValue | null,
  change: SignalChange<TValue>,
) => void;

export type SignalAnyListener<TValue = unknown> = (change: SignalChange<TValue>) => void;

export type WatchListener<TValue> = (value: TValue) => void;

/**
 * Framework-agnostic reactive cell for a single key in signalStorage.
 * - React: `useSyncExternalStore(atom.subscribe, atom.get, atom.getServerSnapshot)`
 * - Svelte: `{ subscribe: atom.watch, set: atom.set }` works with `$store` auto-subscriptions
 * - Angular / Vue / RxJS / Vanilla JS: `atom.get()`, `atom.set(v)`, `atom.watch(fn)`, `atom.subscribe(fn)`
 */
export interface SignalAtom<TValue> {
  readonly key: string;
  get(): TValue;
  getServerSnapshot(): TValue;
  set(value: TValue, options?: SetOptions): TValue;
  remove(): boolean;
  /** Invoked on subsequent changes (compatible with React `useSyncExternalStore`). */
  subscribe(listener: WatchListener<TValue>): () => void;
  /** Invoked immediately with the current value and on every change (compatible with Svelte stores & RxJS). */
  watch(listener: WatchListener<TValue>): () => void;
}

export interface SignalStorageAdapter<TValue = unknown> extends MemoryStorageAdapter<TValue> {
  subscribe(key: string, listener: SignalListener<TValue>): () => boolean;
  subscribeAll(listener: SignalAnyListener<TValue>): () => boolean;
  /** Calls listener immediately with the current value and again on every update (Svelte/RxJS-friendly). */
  watch(key: string, listener: WatchListener<TValue | null>): () => void;
  /** Creates a single-key reactive cell usable in React, Svelte, Angular, Vue, or plain JS/TS. */
  atom<TAtom = TValue>(key: string, defaultValue: TAtom): SignalAtom<TAtom>;
  atom<TAtom = TValue>(key: string): SignalAtom<TAtom | null>;
}

export interface UStoreBase {
  local: StorageAdapter;
  session: StorageAdapter;
  cookie: StorageAdapter;
  memory: MemoryStorageAdapter;
  signal: SignalStorageAdapter;
}

export type UStoreWithConfig<TConfig> = UStoreBase & {
  config: TConfig;
};

export interface CreateUStoreOptions<TConfig = undefined> {
  namespace?: string;
  config?: TConfig;
}
