import { type ConfigLike, config } from "./config";
import {
  cookieStorage,
  createCookieStorage,
  createLocalStorage,
  createMemoryStorage,
  createSessionStorage,
  createSignalStorage,
  createUStore,
  localStorage,
  memoryStorage,
  sessionStorage,
  signalStorage,
} from "./ustore-adapters";
import type { UStoreWithConfig } from "./ustore-types";

export type UStore = UStoreWithConfig<ConfigLike>;

export const uStore: UStore = {
  config,
  local: localStorage,
  session: sessionStorage,
  cookie: cookieStorage,
  memory: memoryStorage,
  signal: signalStorage,
};

export {
  cookieStorage,
  createCookieStorage,
  createLocalStorage,
  createMemoryStorage,
  createSessionStorage,
  createSignalStorage,
  createUStore,
  localStorage,
  memoryStorage,
  sessionStorage,
  signalStorage,
};

export type {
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
} from "./ustore-types";

export default uStore;
