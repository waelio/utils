import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { conf } from "../src/conf";
import { config, createConfig, storage } from "../src/config";
import { Utils, config as rootConfig, note as rootNote, uStore as rootUStore } from "../src/index";
import { note } from "../src/note";
import { storage as storageSubpath } from "../src/storage";
import store from "../src/store";
import uStoreDefault, { signalStorage, uStore } from "../src/ustore";

describe("@waelio/utils", () => {
  it("preserves singleton identity across root and subpath exports", () => {
    expect(Utils.Config).toBe(config);
    expect(rootConfig).toBe(config);
    expect(Utils.Storage).toBe(storage);
    expect(storageSubpath).toBe(storage);
    expect(Utils.Note).toBe(note);
    expect(rootNote).toBe(note);
    expect(Utils.uStore).toBe(uStore);
    expect(rootUStore).toBe(uStore);
    expect(uStoreDefault).toBe(uStore);
    expect(uStore.config).toBe(config);
    expect(Utils.Store).toBe(store);
  });

  it("supports nested keys on config and isolated instances via createConfig", () => {
    config.set("dev:api", "https://api.waelio.com");
    expect(config.get("dev:api")).toBe("https://api.waelio.com");
    expect(config.has("dev:api")).toBe(true);
    expect(uStore.config.get("dev:api")).toBe("https://api.waelio.com");

    conf.set("featureFlags:newCheckout", true);
    expect(conf.get("featureFlags:newCheckout")).toBe(true);

    const isolated = createConfig();
    isolated.set("tenant:id", "42");
    expect(isolated.get("tenant:id")).toBe("42");
    expect(config.get("tenant:id")).toBeUndefined();
  });

  it("exposes signal subscriptions via the ustore subpath", () => {
    const events: Array<unknown> = [];
    const stop = signalStorage.subscribe("mode", (val) => events.push(val));

    signalStorage.set("mode", "pro");
    signalStorage.remove("mode");
    stop();

    expect(events).toEqual(["pro", null]);
  });

  it("shares singleton instances across built dist subpath bundles (ESM & CJS)", async () => {
    const rootEsmPath = "../dist/index.mjs";
    const configEsmPath = "../dist/config.mjs";
    const uStoreEsmPath = "../dist/ustore.mjs";
    const noteEsmPath = "../dist/note.mjs";

    const [builtRoot, builtConfig, builtUStore, builtNote] = (await Promise.all([
      import(rootEsmPath),
      import(configEsmPath),
      import(uStoreEsmPath),
      import(noteEsmPath),
    ])) as [
      Record<string, unknown>,
      Record<string, unknown>,
      { uStore: { config: unknown } },
      Record<string, unknown>,
    ];

    expect(builtRoot.config).toBe(builtConfig.config);
    expect(builtUStore.uStore.config).toBe(builtConfig.config);
    expect(builtRoot.uStore).toBe(builtUStore.uStore);
    expect(builtRoot.note).toBe(builtNote.note);

    const require = createRequire(import.meta.url);
    const cjsRoot = require("../dist/index.cjs");
    const cjsConfig = require("../dist/config.cjs");
    const cjsUStore = require("../dist/ustore.cjs");

    expect(cjsRoot.config).toBe(cjsConfig.config);
    expect(cjsUStore.uStore.config).toBe(cjsConfig.config);
    expect(cjsRoot.uStore).toBe(cjsUStore.uStore);
  });
});
