import * as utilsExports from "./index";

type GlobalWithWaelio = typeof globalThis & {
  Utils?: typeof utilsExports.Utils;
  uStore?: typeof utilsExports.uStore;
};

const g = globalThis as GlobalWithWaelio;
g.Utils = utilsExports.Utils;
g.uStore = utilsExports.uStore;

export * from "./index";
export { Utils as default } from "./index";
