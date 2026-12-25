import * as uStoreExports from "./index";

type GlobalWithUStore = typeof globalThis & {
  uStore?: typeof uStoreExports.uStore;
};

(globalThis as GlobalWithUStore).uStore = uStoreExports.uStore;

export * from "./index";
export { uStore as default } from "./index";
