import {
  type UStoreWithConfig,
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
} from "@waelio/ustore-core";
import { type ConfigLike, config } from "./config";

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
} from "@waelio/ustore-core";

export default uStore;
