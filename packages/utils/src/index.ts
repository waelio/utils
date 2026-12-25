import { BaseConfig, createConfig } from "./base-config";
import { conf } from "./conf";
import { config, storage } from "./config";
import { Notify, configureNote, createNote, note } from "./note";
import store from "./store";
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
  uStore,
} from "./ustore";

export const Utils = {
  Store: store,
  Config: config,
  Storage: storage,
  Note: note,
  store,
  config,
  storage,
  note,
  Notify,
  configureNote,
  conf,
  uStore,
  localStorage,
  sessionStorage,
  cookieStorage,
  memoryStorage,
  signalStorage,
};

export type UtilsShape = typeof Utils;

export {
  BaseConfig,
  Notify,
  conf,
  config,
  configureNote,
  cookieStorage,
  createConfig,
  createCookieStorage,
  createLocalStorage,
  createMemoryStorage,
  createNote,
  createSessionStorage,
  createSignalStorage,
  createUStore,
  localStorage,
  memoryStorage,
  note,
  sessionStorage,
  signalStorage,
  storage,
  store,
  uStore,
};

export type { ConfigLike, ConfigRecord, CreateConfigOptions } from "./base-config";
export type {
  DarkAdapter,
  DialogAdapter,
  LoadingAdapter,
  LoadingBarAdapter,
  NoteHelper,
  NoteInstance,
  NoteLoading,
  NotePayload,
  NotifyAdapter,
  NotifyFacade,
  QuasarAdapters,
} from "./note";
export type { StoreModule } from "./store";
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
  UStore,
  UStoreBase,
  UStoreWithConfig,
  WatchListener,
} from "./ustore";
