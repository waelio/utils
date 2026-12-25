import { describe, expectTypeOf, it } from "vitest";
import {
  type AngularAtomSignal,
  type ObservableAtom,
  type PersistentSignalAtom,
  type ReactExternalStore,
  type SolidAtomTuple,
  type SvelteWritableStore,
  type VueAtomRef,
  type ZeroConfigInstance,
  createPersistentAtom,
  createZeroConfig,
  toAngularSignal,
  toObservable,
  toReactStore,
  toSolidSignal,
  toSvelteStore,
  toVueRef,
} from "../src/adapters";
import { config, storage } from "../src/config";
import { type DetectedEnvironment, type FrameworkName, detectEnvironment } from "../src/framework";
import type {
  ConfigLike,
  NoteHelper,
  QuasarAdapters,
  StoreNamespaceLike,
  UStore,
} from "../src/index";
import { configureNote, note } from "../src/note";
import { uStore } from "../src/ustore";

describe("@waelio/utils types", () => {
  it("exports typed subpath contracts without drift", () => {
    expectTypeOf(config).toMatchTypeOf<ConfigLike>();
    expectTypeOf(storage).toEqualTypeOf<StoreNamespaceLike>();
    expectTypeOf(note).toEqualTypeOf<NoteHelper>();
    expectTypeOf(configureNote).parameter(0).toEqualTypeOf<QuasarAdapters | undefined>();
    expectTypeOf(uStore).toEqualTypeOf<UStore>();
  });

  it("preserves strong generics across zero-config multi-framework adapters", () => {
    expectTypeOf(detectEnvironment()).toEqualTypeOf<DetectedEnvironment>();
    expectTypeOf(detectEnvironment().framework).toEqualTypeOf<FrameworkName>();

    const app = createZeroConfig();
    expectTypeOf(app).toEqualTypeOf<ZeroConfigInstance>();

    const theme = createPersistentAtom<"light" | "dark">("theme", "light");
    expectTypeOf(theme).toEqualTypeOf<PersistentSignalAtom<"light" | "dark">>();
    expectTypeOf(toReactStore(theme)).toEqualTypeOf<ReactExternalStore<"light" | "dark">>();
    expectTypeOf(toSvelteStore(theme)).toEqualTypeOf<SvelteWritableStore<"light" | "dark">>();
    expectTypeOf(toVueRef(theme)).toEqualTypeOf<VueAtomRef<"light" | "dark">>();
    expectTypeOf(toAngularSignal(theme)).toEqualTypeOf<AngularAtomSignal<"light" | "dark">>();
    expectTypeOf(toSolidSignal(theme)).toEqualTypeOf<SolidAtomTuple<"light" | "dark">>();
    expectTypeOf(toObservable(theme)).toEqualTypeOf<ObservableAtom<"light" | "dark">>();
  });
});
