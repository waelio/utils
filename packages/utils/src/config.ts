import { BaseConfig, createConfig } from "./base-config";
import store2 from "./store";

export const storage = store2.namespace("app");
export const config = new BaseConfig({ storage });

export { BaseConfig, createConfig };
export type { ConfigLike, ConfigRecord, CreateConfigOptions } from "./base-config";
export type { StoreNamespaceLike } from "./store";
