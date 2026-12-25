import { describe, expectTypeOf, it } from "vitest";
import {
  type MemoryStorageAdapter,
  type SignalStorageAdapter,
  type StorageAdapter,
  type UStoreBase,
  type UStoreWithConfig,
  createMemoryStorage,
  createSignalStorage,
  createUStore,
  uStore,
} from "../src/index";

describe("@waelio/ustore-core types", () => {
  it("preserves generic value types across memory and signal factories", () => {
    const mem = createMemoryStorage<number>();
    const sig = createSignalStorage<string>();

    expectTypeOf(mem).toEqualTypeOf<MemoryStorageAdapter<number>>();
    expectTypeOf(sig).toEqualTypeOf<SignalStorageAdapter<string>>();
    expectTypeOf(mem.get("count")).toEqualTypeOf<number | null>();
    expectTypeOf(sig.snapshot()).toEqualTypeOf<Record<string, string>>();
  });

  it("types uStore and createUStore overloads cleanly", () => {
    expectTypeOf(uStore).toEqualTypeOf<UStoreBase>();
    expectTypeOf(uStore.local).toEqualTypeOf<StorageAdapter>();

    const withCfg = createUStore({ config: { apiUrl: "https://waelio.com" } });
    expectTypeOf(withCfg).toEqualTypeOf<UStoreWithConfig<{ apiUrl: string }>>();

    const themeAtom = uStore.signal.atom<"light" | "dark">("theme", "light");
    expectTypeOf(themeAtom.get()).toEqualTypeOf<"light" | "dark">();
    expectTypeOf(themeAtom.getServerSnapshot()).toEqualTypeOf<"light" | "dark">();

    const nullableAtom = uStore.signal.atom<string>("token");
    expectTypeOf(nullableAtom.get()).toEqualTypeOf<string | null>();
  });
});
