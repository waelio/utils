import { type BaseConfig, type ConfigRecord, createConfig } from "./base-config";
import { type DetectedEnvironment, type FrameworkName, detectEnvironment } from "./framework";
import {
  type NoteAdapters,
  type NoteHelper,
  type NotifyFacade,
  createNote,
  extractQuasarAdapters,
} from "./note";
import {
  createCookieStorage,
  createLocalStorage,
  createMemoryStorage,
  createSessionStorage,
  createUStore,
  signalStorage,
} from "./ustore-adapters";
import type {
  SetOptions,
  SignalAtom,
  SignalStorageAdapter,
  StorageAdapter,
  UStoreWithConfig,
  WatchListener,
} from "./ustore-types";

export type PersistStorageKind = "auto" | "local" | "session" | "cookie" | "memory";

export interface PersistentAtomOptions<TValue> {
  /** Backing storage kind or custom StorageAdapter. Defaults to `"auto"` (localStorage in browser, memory on SSR). */
  storage?: PersistStorageKind | StorageAdapter;
  /** Storage namespace used when creating local/session adapters. Defaults to `"uStore"`. */
  namespace?: string;
  /** Optional isolated signal storage adapter. Defaults to the shared `signalStorage`. */
  signal?: SignalStorageAdapter;
  /** Default TTL in milliseconds applied when setting values. */
  ttl?: number;
  /** Sync changes across browser tabs via `window` `storage` events (default: `true` for local/auto). */
  syncTabs?: boolean;
  /** Optional transform before persisting to storage. */
  serialize?: (value: TValue) => unknown;
  /** Optional transform when hydrating from storage. */
  deserialize?: (raw: unknown) => TValue;
}

export interface PersistentSignalAtom<TValue> extends SignalAtom<TValue> {
  update(updater: (current: TValue) => TValue, options?: SetOptions): TValue;
  reset(): TValue;
  dispose(): void;
}

export interface ReactExternalStore<TValue> {
  readonly key: string;
  readonly subscribe: (onStoreChange: () => void) => () => void;
  readonly getSnapshot: () => TValue;
  readonly getServerSnapshot: () => TValue;
  /** Ready-to-spread tuple for `useSyncExternalStore(...store.syncArgs)`. */
  readonly syncArgs: readonly [
    (onStoreChange: () => void) => () => void,
    () => TValue,
    () => TValue,
  ];
  set(value: TValue, options?: SetOptions): TValue;
  update(updater: (current: TValue) => TValue, options?: SetOptions): TValue;
  remove(): boolean;
  reset(): TValue;
}

export type UseSyncExternalStoreFn = <TSnapshot>(
  subscribe: (onStoreChange: () => void) => () => void,
  getSnapshot: () => TSnapshot,
  getServerSnapshot?: () => TSnapshot,
) => TSnapshot;

export interface SvelteWritableStore<TValue> {
  readonly key: string;
  subscribe(run: WatchListener<TValue>): () => void;
  set(value: TValue): void;
  update(updater: (current: TValue) => TValue): void;
  get(): TValue;
  remove(): boolean;
  reset(): TValue;
}

export interface VueRefLike<TValue> {
  value: TValue;
}

export interface VueApiLike {
  ref?: <T>(initial: T) => VueRefLike<T>;
  customRef?: <T>(
    factory: (track: () => void, trigger: () => void) => { get: () => T; set: (value: T) => void },
  ) => VueRefLike<T>;
  onScopeDispose?: (fn: () => void) => void;
  getCurrentScope?: () => unknown;
}

export interface VueAtomRef<TValue> extends VueRefLike<TValue> {
  readonly key: string;
  dispose(): void;
}

export interface AngularWritableSignalLike<TValue> {
  (): TValue;
  set(value: TValue): void;
  update(updater: (current: TValue) => TValue): void;
  asReadonly?(): () => TValue;
}

export interface AngularDestroyRefLike {
  onDestroy(callback: () => void): () => void;
}

export interface AngularApiLike {
  signal: <T>(initialValue: T) => AngularWritableSignalLike<T>;
  destroyRef?: AngularDestroyRefLike | null;
}

export interface AngularAtomSignal<TValue> {
  (): TValue;
  readonly key: string;
  set(value: TValue, options?: SetOptions): void;
  update(updater: (current: TValue) => TValue, options?: SetOptions): void;
  asReadonly(): () => TValue;
  dispose(): void;
}

export interface SolidApiLike {
  createSignal: <T>(initialValue: T) => [() => T, (next: T | ((prev: T) => T)) => T];
  onCleanup?: (fn: () => void) => void;
}

export type SolidAtomSetter<TValue> = (next: TValue | ((prev: TValue) => TValue)) => TValue;
export type SolidAtomTuple<TValue> = readonly [() => TValue, SolidAtomSetter<TValue>, () => void];

export interface ObserverLike<TValue> {
  next?: (value: TValue) => void;
  error?: (err: unknown) => void;
  complete?: () => void;
}

export interface Unsubscribable {
  unsubscribe(): void;
}

export const SYMBOL_OBSERVABLE: symbol = Symbol.for("observable");

export interface ObservableAtom<TValue> {
  readonly key: string;
  subscribe(observerOrNext: ObserverLike<TValue> | WatchListener<TValue>): Unsubscribable;
  "@@observable"(): ObservableAtom<TValue>;
  readonly [key: symbol]: (() => ObservableAtom<TValue>) | undefined;
}

export interface VueAppLike {
  provide(key: string | symbol, value: unknown): unknown;
  config?: {
    globalProperties?: Record<string, unknown>;
  };
}

export interface VuePluginLike {
  install(app: VueAppLike, options?: ZeroConfigOptions): void;
}

export interface ZeroConfigOptions {
  namespace?: string;
  storage?: PersistStorageKind;
  adapters?: NoteAdapters;
  config?: ConfigRecord;
}

export interface ZeroConfigInstance {
  readonly env: DetectedEnvironment;
  readonly framework: FrameworkName;
  readonly config: BaseConfig;
  readonly storage: StorageAdapter;
  readonly uStore: UStoreWithConfig<BaseConfig>;
  readonly note: NoteHelper;
  readonly Notify: NotifyFacade;
  readonly configureNote: (nextAdapters?: NoteAdapters) => NoteHelper;
  readonly vuePlugin: VuePluginLike;
  atom<TValue>(
    key: string,
    defaultValue: TValue,
    options?: Omit<PersistentAtomOptions<TValue>, "signal">,
  ): PersistentSignalAtom<TValue>;
  react<TValue>(atom: SignalAtom<TValue>): ReactExternalStore<TValue>;
  svelte<TValue>(atom: SignalAtom<TValue>): SvelteWritableStore<TValue>;
  vue<TValue>(atom: SignalAtom<TValue>, vueApi?: VueApiLike): VueAtomRef<TValue>;
  angular<TValue>(atom: SignalAtom<TValue>, angularApi?: AngularApiLike): AngularAtomSignal<TValue>;
  solid<TValue>(atom: SignalAtom<TValue>, solidApi?: SolidApiLike): SolidAtomTuple<TValue>;
  observable<TValue>(atom: SignalAtom<TValue>): ObservableAtom<TValue>;
}

export const WAELIO_UTILS_KEY: symbol = Symbol.for("@waelio/utils");

const isCustomStorageAdapter = (
  value: PersistStorageKind | StorageAdapter | undefined,
): value is StorageAdapter =>
  typeof value === "object" && value !== null && typeof value.get === "function";

const resolveBackingStorage = (
  storageOption: PersistStorageKind | StorageAdapter | undefined,
  namespace: string,
): { adapter: StorageAdapter; isLocal: boolean } => {
  if (isCustomStorageAdapter(storageOption)) {
    return { adapter: storageOption, isLocal: false };
  }

  const kind = storageOption ?? "auto";
  if (kind === "local") {
    return { adapter: createLocalStorage(namespace), isLocal: true };
  }

  if (kind === "session") {
    return { adapter: createSessionStorage(namespace), isLocal: false };
  }

  if (kind === "cookie") {
    return { adapter: createCookieStorage(), isLocal: false };
  }

  if (kind === "memory") {
    return { adapter: createMemoryStorage(), isLocal: false };
  }

  const env = detectEnvironment();
  if (env.isBrowser && env.capabilities.localStorage) {
    return { adapter: createLocalStorage(namespace), isLocal: true };
  }

  return { adapter: createMemoryStorage(), isLocal: false };
};

const safeParseJson = (raw: string | null): unknown => {
  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

/**
 * Create a zero-config reactive atom that persists to storage (`auto` chooses `localStorage` in
 * browsers and safely falls back to `memory` during SSR) and syncs across browser tabs.
 */
export const createPersistentAtom = <TValue>(
  key: string,
  defaultValue: TValue,
  options: PersistentAtomOptions<TValue> = {},
): PersistentSignalAtom<TValue> => {
  const namespace = options.namespace ?? "uStore";
  const signal = options.signal ?? signalStorage;
  const { adapter, isLocal } = resolveBackingStorage(options.storage, namespace);
  const deserialize = options.deserialize ?? ((raw: unknown) => raw as TValue);
  const serialize = options.serialize ?? ((value: TValue) => value);

  const atom = signal.atom<TValue>(key, defaultValue);

  if (adapter.has(key)) {
    const stored = adapter.get(key);
    if (stored !== null && stored !== undefined) {
      atom.set(deserialize(stored), options.ttl ? { ttl: options.ttl } : undefined);
    }
  }

  const shouldSyncTabs = (options.syncTabs ?? isLocal) && isLocal;
  let stopTabSync: (() => void) | undefined;

  if (
    shouldSyncTabs &&
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  ) {
    const fullKey = namespace ? `${namespace}.${key}` : key;
    const onStorage = (event: StorageEvent): void => {
      if (event.key !== fullKey) {
        return;
      }

      if (event.newValue === null) {
        atom.remove();
        return;
      }

      atom.set(deserialize(safeParseJson(event.newValue)));
    };

    window.addEventListener("storage", onStorage);
    stopTabSync = () => {
      window.removeEventListener("storage", onStorage);
    };
  }

  const mergeOptions = (override?: SetOptions): SetOptions | undefined => {
    if (override?.ttl !== undefined) {
      return override;
    }

    return options.ttl !== undefined ? { ttl: options.ttl } : undefined;
  };

  const set = (value: TValue, setOptions?: SetOptions): TValue => {
    const resolvedOptions = mergeOptions(setOptions);
    adapter.set(key, serialize(value), resolvedOptions);
    return atom.set(value, resolvedOptions);
  };

  const update = (updater: (current: TValue) => TValue, setOptions?: SetOptions): TValue =>
    set(updater(atom.get()), setOptions);

  const remove = (): boolean => {
    adapter.remove(key);
    return atom.remove();
  };

  const reset = (): TValue => {
    adapter.remove(key);
    atom.remove();
    return atom.get();
  };

  return {
    key,
    get: atom.get,
    getServerSnapshot: () => defaultValue,
    set,
    update,
    remove,
    reset,
    subscribe: atom.subscribe,
    watch: atom.watch,
    dispose() {
      stopTabSync?.();
      stopTabSync = undefined;
    },
  };
};

/** Adapt any SignalAtom for React 18/19 `useSyncExternalStore` (Next.js / SSR safe). */
export const toReactStore = <TValue>(atom: SignalAtom<TValue>): ReactExternalStore<TValue> => {
  const subscribe = (onStoreChange: () => void): (() => void) =>
    atom.subscribe(() => {
      onStoreChange();
    });

  const getSnapshot = (): TValue => atom.get();
  const getServerSnapshot = (): TValue => atom.getServerSnapshot();

  return {
    key: atom.key,
    subscribe,
    getSnapshot,
    getServerSnapshot,
    syncArgs: [subscribe, getSnapshot, getServerSnapshot] as const,
    set: (value: TValue, options?: SetOptions) => atom.set(value, options),
    update: (updater: (current: TValue) => TValue, options?: SetOptions) =>
      atom.set(updater(atom.get()), options),
    remove: () => atom.remove(),
    reset: () => {
      atom.remove();
      return atom.get();
    },
  };
};

/** Create a typed React `useAtom` hook using React's `useSyncExternalStore` without bundling React. */
export const createReactAtomHook =
  (useSyncExternalStore: UseSyncExternalStoreFn) =>
  <TValue>(
    atom: SignalAtom<TValue>,
  ): readonly [
    TValue,
    (next: TValue | ((prev: TValue) => TValue), options?: SetOptions) => TValue,
  ] => {
    const store = toReactStore(atom);
    const value = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);

    const setValue = (next: TValue | ((prev: TValue) => TValue), options?: SetOptions): TValue => {
      if (typeof next === "function") {
        return store.update(next as (prev: TValue) => TValue, options);
      }

      return store.set(next, options);
    };

    return [value, setValue] as const;
  };

/** Adapt any SignalAtom into a Svelte 4/5 `Writable<T>` store compatible with `$store` syntax. */
export const toSvelteStore = <TValue>(atom: SignalAtom<TValue>): SvelteWritableStore<TValue> => ({
  key: atom.key,
  subscribe(run: WatchListener<TValue>): () => void {
    return atom.watch(run);
  },
  set(value: TValue): void {
    atom.set(value);
  },
  update(updater: (current: TValue) => TValue): void {
    atom.set(updater(atom.get()));
  },
  get(): TValue {
    return atom.get();
  },
  remove(): boolean {
    return atom.remove();
  },
  reset(): TValue {
    atom.remove();
    return atom.get();
  },
});

/**
 * Adapt any SignalAtom into a Vue 3 / Nuxt / Quasar ref.
 * Pass Vue's `{ customRef, ref, onScopeDispose }` for native Vue reactivity, or call with zero
 * arguments for a framework-free `{ value }` ref.
 */
export const toVueRef = <TValue>(
  atom: SignalAtom<TValue>,
  vueApi?: VueApiLike,
): VueAtomRef<TValue> => {
  if (typeof vueApi?.customRef === "function") {
    let stop: (() => void) | undefined;

    const reactiveRef = vueApi.customRef<TValue>((track, trigger) => {
      stop = atom.subscribe(() => {
        trigger();
      });

      return {
        get() {
          track();
          return atom.get();
        },
        set(next: TValue) {
          atom.set(next);
        },
      };
    });

    const dispose = (): void => {
      stop?.();
      stop = undefined;
    };

    if (
      typeof vueApi.onScopeDispose === "function" &&
      (typeof vueApi.getCurrentScope !== "function" || Boolean(vueApi.getCurrentScope()))
    ) {
      vueApi.onScopeDispose(dispose);
    }

    return {
      key: atom.key,
      get value(): TValue {
        return reactiveRef.value;
      },
      set value(next: TValue) {
        reactiveRef.value = next;
      },
      dispose,
    };
  }

  if (typeof vueApi?.ref === "function") {
    const innerRef = vueApi.ref<TValue>(atom.get());
    let stop: (() => void) | undefined = atom.subscribe((next) => {
      innerRef.value = next;
    });

    const dispose = (): void => {
      stop?.();
      stop = undefined;
    };

    if (
      typeof vueApi.onScopeDispose === "function" &&
      (typeof vueApi.getCurrentScope !== "function" || Boolean(vueApi.getCurrentScope()))
    ) {
      vueApi.onScopeDispose(dispose);
    }

    return {
      key: atom.key,
      get value(): TValue {
        return innerRef.value;
      },
      set value(next: TValue) {
        atom.set(next);
        innerRef.value = atom.get();
      },
      dispose,
    };
  }

  return {
    key: atom.key,
    get value(): TValue {
      return atom.get();
    },
    set value(next: TValue) {
      atom.set(next);
    },
    dispose() {},
  };
};

/**
 * Adapt any SignalAtom into an Angular-compatible callable signal (`sig()`, `sig.set()`,
 * `sig.update()`, `sig.asReadonly()`). Pass `{ signal, destroyRef }` from `@angular/core` for
 * native Angular change detection, or call with zero arguments.
 */
export const toAngularSignal = <TValue>(
  atom: SignalAtom<TValue>,
  angularApi?: AngularApiLike,
): AngularAtomSignal<TValue> => {
  const nativeSignal = angularApi?.signal(atom.get());
  let stop: (() => void) | undefined;

  if (nativeSignal) {
    stop = atom.subscribe((next) => {
      nativeSignal.set(next);
    });
  }

  const dispose = (): void => {
    stop?.();
    stop = undefined;
  };

  angularApi?.destroyRef?.onDestroy(dispose);

  const getter = ((): TValue =>
    nativeSignal ? nativeSignal() : atom.get()) as AngularAtomSignal<TValue>;

  Object.defineProperty(getter, "key", {
    value: atom.key,
    enumerable: true,
    writable: false,
  });

  getter.set = (value: TValue, options?: SetOptions): void => {
    atom.set(value, options);
    nativeSignal?.set(atom.get());
  };

  getter.update = (updater: (current: TValue) => TValue, options?: SetOptions): void => {
    atom.set(updater(atom.get()), options);
    nativeSignal?.set(atom.get());
  };

  getter.asReadonly = (): (() => TValue) =>
    nativeSignal?.asReadonly ? nativeSignal.asReadonly() : () => getter();

  getter.dispose = dispose;

  return getter;
};

/**
 * Adapt any SignalAtom into a SolidJS `[accessor, setter, dispose]` signal tuple.
 * Pass `{ createSignal, onCleanup }` from `solid-js` for native Solid tracking, or call with zero
 * arguments.
 */
export const toSolidSignal = <TValue>(
  atom: SignalAtom<TValue>,
  solidApi?: SolidApiLike,
): SolidAtomTuple<TValue> => {
  if (solidApi?.createSignal) {
    const [getValue, setSolidValue] = solidApi.createSignal<TValue>(atom.get());
    let stop: (() => void) | undefined = atom.subscribe((next) => {
      setSolidValue(() => next);
    });

    const dispose = (): void => {
      stop?.();
      stop = undefined;
    };

    solidApi.onCleanup?.(dispose);

    const setter: SolidAtomSetter<TValue> = (next) => {
      const resolved =
        typeof next === "function" ? (next as (prev: TValue) => TValue)(atom.get()) : next;
      const updated = atom.set(resolved);
      setSolidValue(() => updated);
      return updated;
    };

    return [getValue, setter, dispose] as const;
  }

  const setter: SolidAtomSetter<TValue> = (next) => {
    const resolved =
      typeof next === "function" ? (next as (prev: TValue) => TValue)(atom.get()) : next;
    return atom.set(resolved);
  };

  return [() => atom.get(), setter, () => {}] as const;
};

/** Adapt any SignalAtom into an RxJS / TC39 Observable (`rxjs.from(toObservable(atom))`). */
export const toObservable = <TValue>(atom: SignalAtom<TValue>): ObservableAtom<TValue> => {
  const observable: ObservableAtom<TValue> = {
    key: atom.key,
    subscribe(observerOrNext: ObserverLike<TValue> | WatchListener<TValue>): Unsubscribable {
      const next = typeof observerOrNext === "function" ? observerOrNext : observerOrNext?.next;
      const error =
        typeof observerOrNext === "object" && observerOrNext !== null
          ? observerOrNext.error
          : undefined;

      const stop = atom.watch((value) => {
        try {
          next?.(value);
        } catch (err) {
          error?.(err);
        }
      });

      return {
        unsubscribe() {
          stop();
        },
      };
    },
    "@@observable"() {
      return observable;
    },
    [SYMBOL_OBSERVABLE]() {
      return observable;
    },
  };

  return observable;
};

/**
 * Create a Vue 3 / Nuxt / Quasar plugin that provides `@waelio/utils` and automatically bridges
 * Quasar's `$q` notification/dialog/loading APIs with zero manual setup.
 */
export const createVuePlugin = (defaultOptions: ZeroConfigOptions = {}): VuePluginLike => ({
  install(app: VueAppLike, installOptions: ZeroConfigOptions = {}) {
    const mergedOptions: ZeroConfigOptions = {
      ...defaultOptions,
      ...installOptions,
      adapters: {
        ...defaultOptions.adapters,
        ...installOptions.adapters,
      },
      config: {
        ...defaultOptions.config,
        ...installOptions.config,
      },
    };

    const dollarQ = app.config?.globalProperties?.$q;
    const autoQuasarAdapters = extractQuasarAdapters(dollarQ);
    const instance = createZeroConfig({
      ...mergedOptions,
      adapters: {
        ...autoQuasarAdapters,
        ...mergedOptions.adapters,
      },
    });

    app.provide(WAELIO_UTILS_KEY, instance);
    app.provide("waelioUtils", instance);

    if (app.config?.globalProperties) {
      app.config.globalProperties.$utils = instance;
      app.config.globalProperties.$uStore = instance.uStore;
      app.config.globalProperties.$note = instance.note;
      app.config.globalProperties.$config = instance.config;
    }
  },
});

/** Zero-config Vue 3 / Nuxt / Quasar plugin (`app.use(WaelioUtilsPlugin)`). */
export const WaelioUtilsPlugin: VuePluginLike = createVuePlugin();

/**
 * Create an all-in-one, SSR-safe, zero-config `@waelio/utils` instance that auto-detects the
 * current runtime & framework and provides unified storage, config, notifications, and reactive
 * adapters for React, Vue, Quasar, Angular, Svelte, Solid, RxJS, and Vanilla JS/TS.
 */
export const createZeroConfig = (options: ZeroConfigOptions = {}): ZeroConfigInstance => {
  const namespace = options.namespace ?? "uStore";
  const env = detectEnvironment();
  const { adapter: defaultStorage } = resolveBackingStorage(options.storage ?? "auto", namespace);
  const configInstance = createConfig({ storage: defaultStorage });

  if (options.config) {
    for (const [key, value] of Object.entries(options.config)) {
      configInstance.set(key, value);
    }
  }

  const uStoreInstance = createUStore({
    namespace,
    config: configInstance,
  });

  const noteInstance = createNote(options.adapters);

  return {
    env,
    framework: env.framework,
    config: configInstance,
    storage: defaultStorage,
    uStore: uStoreInstance,
    note: noteInstance.note,
    Notify: noteInstance.Notify,
    configureNote: noteInstance.configureNote,
    vuePlugin: createVuePlugin(options),
    atom<TValue>(
      key: string,
      defaultValue: TValue,
      atomOptions?: Omit<PersistentAtomOptions<TValue>, "signal">,
    ): PersistentSignalAtom<TValue> {
      return createPersistentAtom(key, defaultValue, {
        namespace,
        storage: options.storage ?? "auto",
        ...atomOptions,
        signal: uStoreInstance.signal,
      });
    },
    react: toReactStore,
    svelte: toSvelteStore,
    vue: toVueRef,
    angular: toAngularSignal,
    solid: toSolidSignal,
    observable: toObservable,
  };
};

/** Zero-config helper namespace bundling all framework adapters and factories. */
export const adapters = {
  createPersistentAtom,
  createReactAtomHook,
  createVuePlugin,
  createZeroConfig,
  toAngularSignal,
  toObservable,
  toReactStore,
  toSolidSignal,
  toSvelteStore,
  toVueRef,
  WaelioUtilsPlugin,
};
