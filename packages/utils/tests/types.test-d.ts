import { describe, expectTypeOf, it } from "vitest";
import { config, storage } from "../src/config";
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
});
