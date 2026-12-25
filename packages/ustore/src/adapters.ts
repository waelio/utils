import type {
  CreateUStoreOptions,
  MemoryStorageAdapter,
  SetOptions,
  SignalAnyListener,
  SignalAtom,
  SignalChange,
  SignalListener,
  SignalStorageAdapter,
  StorageAdapter,
  StoreNamespaceLike,
  UStoreBase,
  UStoreWithConfig,
  WatchListener,
} from "./types";

const DEFAULT_NAMESPACE = "uStore";

const hasOwn = <T>(record: Record<string, T>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

const logAdapterError = (adapterName: string, methodName: string, error: unknown): void => {
  console.error(`@waelio/ustore-core ${adapterName}.${methodName} failed:`, error);
};

const createMemoryNamespace = (): Required<StoreNamespaceLike> => {
  const state: Record<string, unknown> = Object.create(null);

  return {
    get(key: string) {
      return hasOwn(state, key) ? state[key] : null;
    },
    set(key: string, value: unknown) {
      state[key] = value;
      return value;
    },
    remove(key: string) {
      const existed = hasOwn(state, key);
      if (existed) {
        delete state[key];
      }
      return existed;
    },
    has(key: string) {
      return hasOwn(state, key);
    },
    keys() {
      return Object.keys(state);
    },
    clear() {
      for (const k of Object.keys(state)) {
        delete state[k];
      }
    },
  };
};

const serializeWebValue = (value: unknown): string => JSON.stringify(value);

const deserializeWebValue = (raw: string | null): unknown | null => {
  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

const getNativeWebStorage = (kind: "localStorage" | "sessionStorage"): Storage | null => {
  try {
    if (typeof globalThis === "undefined") {
      return null;
    }

    const storage = (globalThis as Record<string, unknown>)[kind] as Storage | undefined;
    if (
      !storage ||
      typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function" ||
      typeof storage.removeItem !== "function"
    ) {
      return null;
    }

    // Probe writability (handles Safari private mode / disabled storage).
    const probeKey = "__waelio_ustore_probe__";
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);
    return storage;
  } catch {
    return null;
  }
};

const createWebStorageNamespace = (
  kind: "localStorage" | "sessionStorage",
  namespace: string,
): Required<StoreNamespaceLike> => {
  const prefix = namespace ? `${namespace}.` : "";
  let fallback: Required<StoreNamespaceLike> | undefined;

  const getFallback = (): Required<StoreNamespaceLike> => {
    fallback ??= createMemoryNamespace();
    return fallback;
  };

  const resolveStorage = (): Storage | null => getNativeWebStorage(kind);

  return {
    get(key: string) {
      const webStorage = resolveStorage();
      if (!webStorage) {
        return getFallback().get(key);
      }
      return deserializeWebValue(webStorage.getItem(`${prefix}${key}`));
    },
    set(key: string, value: unknown) {
      const webStorage = resolveStorage();
      if (!webStorage) {
        return getFallback().set(key, value);
      }
      if (value === undefined) {
        webStorage.removeItem(`${prefix}${key}`);
        return null;
      }
      webStorage.setItem(`${prefix}${key}`, serializeWebValue(value));
      return deserializeWebValue(webStorage.getItem(`${prefix}${key}`));
    },
    remove(key: string) {
      const webStorage = resolveStorage();
      if (!webStorage) {
        return getFallback().remove(key);
      }
      const fullKey = `${prefix}${key}`;
      const existed = webStorage.getItem(fullKey) !== null;
      webStorage.removeItem(fullKey);
      return existed;
    },
    has(key: string) {
      const webStorage = resolveStorage();
      if (!webStorage) {
        return getFallback().has(key);
      }
      return webStorage.getItem(`${prefix}${key}`) !== null;
    },
    keys() {
      const webStorage = resolveStorage();
      if (!webStorage) {
        return getFallback().keys();
      }
      const matched: string[] = [];
      for (let i = 0; i < webStorage.length; i += 1) {
        const k = webStorage.key(i);
        if (k?.startsWith(prefix)) {
          matched.push(k.slice(prefix.length));
        }
      }
      return matched;
    },
    clear() {
      const webStorage = resolveStorage();
      if (!webStorage) {
        getFallback().clear();
        return;
      }
      for (const key of this.keys()) {
        webStorage.removeItem(`${prefix}${key}`);
      }
    },
  };
};

const getNamespaceValue = (namespace: StoreNamespaceLike, key: string): unknown | null => {
  if (!key) {
    return null;
  }

  return typeof namespace.get === "function" ? (namespace.get(key) ?? null) : null;
};

const hasNamespaceValue = (namespace: StoreNamespaceLike, key: string): boolean => {
  if (!key) {
    return false;
  }

  if (typeof namespace.has === "function") {
    return namespace.has(key);
  }

  const value = getNamespaceValue(namespace, key);
  return value !== null && value !== undefined;
};

const setNamespaceValue = (
  namespace: StoreNamespaceLike,
  key: string,
  value: unknown,
): unknown | null => {
  if (!key) {
    return null;
  }

  if (typeof namespace.set === "function") {
    namespace.set(key, value);
  }

  return getNamespaceValue(namespace, key);
};

const removeNamespaceValue = (namespace: StoreNamespaceLike, key: string): boolean => {
  if (!key) {
    return false;
  }

  if (typeof namespace.remove === "function") {
    namespace.remove(key);
  }

  return !hasNamespaceValue(namespace, key);
};

const createStoreAdapter = (
  adapterName: string,
  namespace: StoreNamespaceLike,
): StorageAdapter => ({
  get(key: string) {
    try {
      return getNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "get", error);
      return null;
    }
  },
  getItem(key: string) {
    try {
      return getNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "getItem", error);
      return null;
    }
  },
  has(key: string) {
    try {
      return hasNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "has", error);
      return false;
    }
  },
  hasItem(key: string) {
    try {
      return hasNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "hasItem", error);
      return false;
    }
  },
  set(key: string, value: unknown) {
    try {
      return setNamespaceValue(namespace, key, value);
    } catch (error) {
      logAdapterError(adapterName, "set", error);
      return null;
    }
  },
  setItem(key: string, value: unknown) {
    try {
      return setNamespaceValue(namespace, key, value);
    } catch (error) {
      logAdapterError(adapterName, "setItem", error);
      return null;
    }
  },
  remove(key: string) {
    try {
      return removeNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "remove", error);
      return false;
    }
  },
  removeItem(key: string) {
    try {
      return removeNamespaceValue(namespace, key);
    } catch (error) {
      logAdapterError(adapterName, "removeItem", error);
      return false;
    }
  },
});

const createStateStore = <TValue = unknown>() => {
  const state: Record<string, TValue> = Object.create(null);
  const ttlMap = new Map<string, number>();

  const isExpired = (key: string): boolean => {
    const exp = ttlMap.get(key);
    if (exp === undefined) {
      return false;
    }
    if (Date.now() >= exp) {
      delete state[key];
      ttlMap.delete(key);
      return true;
    }
    return false;
  };

  return {
    get(key: string): TValue | null {
      if (isExpired(key)) {
        return null;
      }
      return hasOwn(state, key) ? (state[key] as TValue) : null;
    },
    set(key: string, value: TValue, options?: SetOptions): TValue {
      state[key] = value;
      if (options?.ttl && options.ttl > 0) {
        ttlMap.set(key, Date.now() + options.ttl);
      } else {
        ttlMap.delete(key);
      }
      return value;
    },
    remove(key: string): boolean {
      const existed = hasOwn(state, key);
      if (existed) {
        delete state[key];
        ttlMap.delete(key);
      }
      return existed;
    },
    has(key: string): boolean {
      if (isExpired(key)) {
        return false;
      }
      return hasOwn(state, key);
    },
    keys(): string[] {
      return Object.keys(state).filter((k) => !isExpired(k));
    },
    clear(): void {
      for (const k of Object.keys(state)) {
        delete state[k];
      }
      ttlMap.clear();
    },
    snapshot(): Record<string, TValue> {
      const entries = Object.entries(state).filter(([k]) => !isExpired(k));
      return Object.fromEntries(entries) as Record<string, TValue>;
    },
  };
};

/** Create an isolated in-memory storage adapter (SSR-safe, supports per-key TTL). */
export const createMemoryStorage = <TValue = unknown>(): MemoryStorageAdapter<TValue> => {
  const store = createStateStore<TValue>();

  return {
    get(key: string) {
      return store.get(key);
    },
    getItem(key: string) {
      return store.get(key);
    },
    has(key: string) {
      return store.has(key);
    },
    hasItem(key: string) {
      return store.has(key);
    },
    set(key: string, value: TValue, options?: SetOptions) {
      return store.set(key, value, options);
    },
    setItem(key: string, value: TValue, options?: SetOptions) {
      return store.set(key, value, options);
    },
    remove(key: string) {
      store.remove(key);
      return !store.has(key);
    },
    removeItem(key: string) {
      store.remove(key);
      return !store.has(key);
    },
    keys() {
      return store.keys();
    },
    clear() {
      store.clear();
    },
    snapshot() {
      return store.snapshot();
    },
  };
};

const serializeCookieValue = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }

  return JSON.stringify(value);
};

const deserializeCookieValue = (value: string | null | undefined): unknown | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

/** Create a cookie storage adapter with an automatic in-memory fallback outside the browser. */
export const createCookieStorage = (): StorageAdapter => {
  const cookieFallback: Record<string, unknown> = Object.create(null);

  const readCookieValue = (key: string): unknown | null => {
    if (!key) {
      return null;
    }

    if (typeof document === "undefined") {
      return hasOwn(cookieFallback, key) ? (cookieFallback[key] ?? null) : null;
    }

    const cookies = document.cookie
      .split(";")
      .map((entry) => entry.trim())
      .filter(Boolean);
    const cookie = cookies.find((entry) => entry.startsWith(`${key}=`));

    if (!cookie) {
      return null;
    }

    const encodedValue = cookie.slice(key.length + 1);
    return deserializeCookieValue(decodeURIComponent(encodedValue));
  };

  const writeCookieValue = (key: string, value: unknown): unknown | null => {
    if (!key) {
      return null;
    }

    if (typeof document === "undefined") {
      cookieFallback[key] = value;
      return cookieFallback[key] ?? null;
    }

    const serialized = encodeURIComponent(serializeCookieValue(value));
    document.cookie = `${key}=${serialized}; path=/; SameSite=Lax`;
    return readCookieValue(key);
  };

  const removeCookieValue = (key: string): boolean => {
    if (!key) {
      return false;
    }

    if (typeof document === "undefined") {
      if (hasOwn(cookieFallback, key)) {
        delete cookieFallback[key];
      }

      return !hasOwn(cookieFallback, key);
    }

    document.cookie = `${key}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
    return readCookieValue(key) === null;
  };

  return {
    get(key: string) {
      try {
        return readCookieValue(key);
      } catch (error) {
        logAdapterError("cookieStorage", "get", error);
        return null;
      }
    },
    getItem(key: string) {
      try {
        return readCookieValue(key);
      } catch (error) {
        logAdapterError("cookieStorage", "getItem", error);
        return null;
      }
    },
    has(key: string) {
      try {
        return readCookieValue(key) !== null;
      } catch (error) {
        logAdapterError("cookieStorage", "has", error);
        return false;
      }
    },
    hasItem(key: string) {
      try {
        return readCookieValue(key) !== null;
      } catch (error) {
        logAdapterError("cookieStorage", "hasItem", error);
        return false;
      }
    },
    set(key: string, value: unknown) {
      try {
        return writeCookieValue(key, value);
      } catch (error) {
        logAdapterError("cookieStorage", "set", error);
        return null;
      }
    },
    setItem(key: string, value: unknown) {
      try {
        return writeCookieValue(key, value);
      } catch (error) {
        logAdapterError("cookieStorage", "setItem", error);
        return null;
      }
    },
    remove(key: string) {
      try {
        return removeCookieValue(key);
      } catch (error) {
        logAdapterError("cookieStorage", "remove", error);
        return false;
      }
    },
    removeItem(key: string) {
      try {
        return removeCookieValue(key);
      } catch (error) {
        logAdapterError("cookieStorage", "removeItem", error);
        return false;
      }
    },
  };
};

/** Create an isolated reactive signal storage adapter (SSR-safe, React/Svelte/Angular/Vue compatible). */
export const createSignalStorage = <TValue = unknown>(): SignalStorageAdapter<TValue> => {
  const signalState = createStateStore<TValue>();
  const signalListeners = new Map<string, Set<SignalListener<TValue>>>();
  const globalListeners = new Set<SignalAnyListener<TValue>>();

  const notifyListeners = (
    key: string,
    value: TValue | null,
    previousValue: TValue | null,
    source: "set" | "remove",
  ): void => {
    const change: SignalChange<TValue> = {
      key,
      value,
      previousValue,
      source,
    };

    const listeners = signalListeners.get(key);
    if (listeners && listeners.size > 0) {
      for (const listener of listeners) {
        try {
          listener(value, change);
        } catch (error) {
          logAdapterError("signalStorage", "listener", error);
        }
      }
    }

    if (globalListeners.size > 0) {
      for (const listener of globalListeners) {
        try {
          listener(change);
        } catch (error) {
          logAdapterError("signalStorage", "globalListener", error);
        }
      }
    }
  };

  const subscribe = (key: string, listener: SignalListener<TValue>): (() => boolean) => {
    if (!key || typeof listener !== "function") {
      return () => false;
    }

    const listeners = signalListeners.get(key) ?? new Set<SignalListener<TValue>>();
    listeners.add(listener);
    signalListeners.set(key, listeners);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        signalListeners.delete(key);
      }
      return true;
    };
  };

  const subscribeAll = (listener: SignalAnyListener<TValue>): (() => boolean) => {
    if (typeof listener !== "function") {
      return () => false;
    }

    globalListeners.add(listener);
    return () => globalListeners.delete(listener);
  };

  const watch = (key: string, listener: WatchListener<TValue | null>): (() => void) => {
    if (!key || typeof listener !== "function") {
      return () => {};
    }

    listener(signalState.get(key));
    const stop = subscribe(key, (value) => {
      listener(value);
    });
    return () => {
      stop();
    };
  };

  function atom<TAtom = TValue>(key: string, defaultValue: TAtom): SignalAtom<TAtom>;
  function atom<TAtom = TValue>(key: string): SignalAtom<TAtom | null>;
  function atom<TAtom = TValue>(
    key: string,
    ...rest: [] | [TAtom]
  ): SignalAtom<TAtom> | SignalAtom<TAtom | null> {
    const fallback = (rest.length > 0 ? rest[0] : null) as TAtom;

    const get = (): TAtom => {
      const current = signalState.get(key);
      return current === null ? fallback : (current as unknown as TAtom);
    };

    return {
      key,
      get,
      getServerSnapshot: () => fallback,
      set(value: TAtom, options?: SetOptions): TAtom {
        const previousValue = signalState.get(key);
        const nextValue = signalState.set(key, value as unknown as TValue, options);
        notifyListeners(key, nextValue, previousValue, "set");
        return nextValue as unknown as TAtom;
      },
      remove(): boolean {
        const previousValue = signalState.get(key);
        signalState.remove(key);
        const removed = !signalState.has(key);
        if (removed) {
          notifyListeners(key, null, previousValue, "remove");
        }
        return removed;
      },
      subscribe(listener: WatchListener<TAtom>): () => void {
        const stop = subscribe(key, () => {
          listener(get());
        });
        return () => {
          stop();
        };
      },
      watch(listener: WatchListener<TAtom>): () => void {
        listener(get());
        const stop = subscribe(key, () => {
          listener(get());
        });
        return () => {
          stop();
        };
      },
    };
  }

  return {
    get(key: string) {
      return signalState.get(key);
    },
    getItem(key: string) {
      return signalState.get(key);
    },
    has(key: string) {
      return signalState.has(key);
    },
    hasItem(key: string) {
      return signalState.has(key);
    },
    set(key: string, value: TValue, options?: SetOptions) {
      const previousValue = signalState.get(key);
      const nextValue = signalState.set(key, value, options);

      notifyListeners(key, nextValue, previousValue, "set");
      return nextValue;
    },
    setItem(key: string, value: TValue, options?: SetOptions) {
      const previousValue = signalState.get(key);
      const nextValue = signalState.set(key, value, options);

      notifyListeners(key, nextValue, previousValue, "set");
      return nextValue;
    },
    remove(key: string) {
      const previousValue = signalState.get(key);
      signalState.remove(key);
      const removed = !signalState.has(key);

      if (removed) {
        notifyListeners(key, null, previousValue, "remove");
      }

      return removed;
    },
    removeItem(key: string) {
      const previousValue = signalState.get(key);
      signalState.remove(key);
      const removed = !signalState.has(key);

      if (removed) {
        notifyListeners(key, null, previousValue, "remove");
      }

      return removed;
    },
    keys() {
      return signalState.keys();
    },
    clear() {
      const allKeys = signalState.keys();
      for (const key of allKeys) {
        const previousValue = signalState.get(key);
        signalState.remove(key);
        notifyListeners(key, null, previousValue, "remove");
      }
      signalState.clear();
    },
    subscribe,
    subscribeAll,
    watch,
    atom,
    snapshot() {
      return signalState.snapshot();
    },
  };
};

/** Create a namespaced localStorage adapter (zero-dependency, falls back to memory in Node/SSR/Edge). */
export const createLocalStorage = (namespace = DEFAULT_NAMESPACE): StorageAdapter =>
  createStoreAdapter("localStorage", createWebStorageNamespace("localStorage", namespace));

/** Create a namespaced sessionStorage adapter (zero-dependency, falls back to memory in Node/SSR/Edge). */
export const createSessionStorage = (namespace = DEFAULT_NAMESPACE): StorageAdapter =>
  createStoreAdapter("sessionStorage", createWebStorageNamespace("sessionStorage", namespace));

/** Create an isolated uStore facade, optionally attaching a config adapter. */
export function createUStore(): UStoreBase;
export function createUStore<TConfig>(
  options: CreateUStoreOptions<TConfig> & { config: TConfig },
): UStoreWithConfig<TConfig>;
export function createUStore(options?: CreateUStoreOptions<undefined>): UStoreBase;
export function createUStore<TConfig = undefined>(
  options: CreateUStoreOptions<TConfig> = {},
): UStoreBase | UStoreWithConfig<TConfig> {
  const namespace = options.namespace ?? DEFAULT_NAMESPACE;
  const base: UStoreBase = {
    local: createLocalStorage(namespace),
    session: createSessionStorage(namespace),
    cookie: createCookieStorage(),
    memory: createMemoryStorage(),
    signal: createSignalStorage(),
  };

  if (options.config !== undefined) {
    return {
      ...base,
      config: options.config,
    };
  }

  return base;
}

export const localStorage: StorageAdapter = createLocalStorage(DEFAULT_NAMESPACE);
export const sessionStorage: StorageAdapter = createSessionStorage(DEFAULT_NAMESPACE);
export const cookieStorage: StorageAdapter = createCookieStorage();
export const memoryStorage: MemoryStorageAdapter = createMemoryStorage();
export const signalStorage: SignalStorageAdapter = createSignalStorage();

export const uStore: UStoreBase = {
  local: localStorage,
  session: sessionStorage,
  cookie: cookieStorage,
  memory: memoryStorage,
  signal: signalStorage,
};
