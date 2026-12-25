import type { StoreNamespaceLike } from "@waelio/ustore-core";
import store2Import from "store2";

export interface StoreModule extends StoreNamespaceLike {
  (key: string, value?: unknown): unknown;
  namespace(namespace: string): StoreNamespaceLike;
  session: {
    namespace(namespace: string): StoreNamespaceLike;
  };
}

const resolvedStore2 =
  (store2Import as unknown as { default?: StoreModule }).default ??
  (store2Import as unknown as StoreModule);

export { resolvedStore2 as store2 };
export default resolvedStore2;
export type { StoreNamespaceLike };
