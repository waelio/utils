// @vitest-environment happy-dom
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  WAELIO_UTILS_KEY,
  WaelioUtilsPlugin,
  createPersistentAtom,
  createReactAtomHook,
  createZeroConfig,
  toAngularSignal,
  toObservable,
  toReactStore,
  toSolidSignal,
  toSvelteStore,
  toVueRef,
} from "../src/adapters";
import {
  detectCapabilities,
  detectEnvironment,
  detectFramework,
  detectRuntime,
  isClientEnvironment,
  isServerEnvironment,
} from "../src/framework";
import { createNote, extractQuasarAdapters } from "../src/note";
import { createSignalStorage } from "../src/ustore";

describe("@waelio/utils/framework auto-detection", () => {
  it("detects runtimes accurately across browser, node, deno, bun, edge, and webworker", () => {
    expect(detectRuntime()).toBe("browser");
    expect(isClientEnvironment()).toBe(true);
    expect(isServerEnvironment()).toBe(false);

    expect(detectRuntime({ process: { versions: { node: "22.0.0" } } }, null)).toBe("node");
    expect(detectRuntime({ Deno: { version: { deno: "2.0.0" } } }, null)).toBe("deno");
    expect(detectRuntime({ Bun: { version: "1.2.0" } }, null)).toBe("bun");
    expect(detectRuntime({ EdgeRuntime: "vercel" }, null)).toBe("edge");
    expect(detectRuntime({ navigator: { userAgent: "Cloudflare-Workers" } }, null)).toBe("edge");
    expect(detectRuntime({ importScripts: () => {}, self: {} }, null)).toBe("webworker");
    expect(detectRuntime({}, null)).toBe("unknown");

    const ssrEnv = detectEnvironment({ process: { versions: { node: "22.0.0" } } }, null);
    expect(ssrEnv.isServer).toBe(true);
    expect(ssrEnv.isSSR).toBe(true);
    expect(ssrEnv.isBrowser).toBe(false);
    expect(ssrEnv.capabilities.localStorage).toBe(false);
  });

  it("auto-detects all major frameworks from global and DOM markers", () => {
    expect(detectFramework({ Quasar: {} }, null)).toBe("quasar");
    expect(detectFramework({ __NEXT_DATA__: {} }, null)).toBe("next");
    expect(detectFramework({ __NUXT__: {} }, null)).toBe("nuxt");
    expect(detectFramework({ __sveltekit_abc: {} }, null)).toBe("sveltekit");
    expect(detectFramework({ ng: {} }, null)).toBe("angular");
    expect(detectFramework({ _$HY: {} }, null)).toBe("solid");
    expect(detectFramework({ __VUE__: true }, null)).toBe("vue");
    expect(detectFramework({ React: {} }, null)).toBe("react");
    expect(detectFramework({ __svelte: {} }, null)).toBe("svelte");
    expect(detectFramework({}, null)).toBe("vanilla");

    const fakeAngularDoc = {
      querySelector: (selector: string) => (selector === "[ng-version]" ? ({} as Element) : null),
      getElementById: () => null,
    } as unknown as Document;
    expect(detectFramework({}, fakeAngularDoc)).toBe("angular");

    const fakeAstroDoc = {
      querySelector: (selector: string) => (selector === "astro-island" ? ({} as Element) : null),
      getElementById: () => null,
    } as unknown as Document;
    expect(detectFramework({}, fakeAstroDoc)).toBe("astro");

    const caps = detectCapabilities();
    expect(caps.localStorage).toBe(true);
    expect(caps.sessionStorage).toBe(true);
    expect(caps.cookies).toBe(true);
  });
});

describe("@waelio/utils/adapters zero-config framework integrations", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("persists reactive atoms automatically and syncs across browser tabs", () => {
    const sig = createSignalStorage();
    const theme = createPersistentAtom<"light" | "dark">("theme", "light", {
      namespace: "appTest",
      signal: sig,
    });

    expect(theme.get()).toBe("light");
    expect(theme.getServerSnapshot()).toBe("light");

    theme.set("dark");
    expect(window.localStorage.getItem("appTest.theme")).toBe(JSON.stringify("dark"));

    const hydrated = createPersistentAtom<"light" | "dark">("theme", "light", {
      namespace: "appTest",
      signal: createSignalStorage(),
    });
    expect(hydrated.get()).toBe("dark");

    const observed: Array<"light" | "dark"> = [];
    const stop = hydrated.subscribe((next) => observed.push(next));

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "appTest.theme",
        newValue: JSON.stringify("light"),
      }),
    );
    expect(hydrated.get()).toBe("light");
    expect(observed).toEqual(["light"]);

    hydrated.update((prev) => (prev === "light" ? "dark" : "light"));
    expect(hydrated.get()).toBe("dark");

    expect(hydrated.reset()).toBe("light");
    expect(window.localStorage.getItem("appTest.theme")).toBeNull();

    stop();
    theme.dispose();
    hydrated.dispose();
  });

  it("adapts atoms cleanly for React useSyncExternalStore and custom hooks", () => {
    const sig = createSignalStorage();
    const count = sig.atom("count", 0);
    const reactStore = toReactStore(count);

    const [subscribe, getSnapshot, getServerSnapshot] = reactStore.syncArgs;
    const notifications = vi.fn();
    const unsubscribe = subscribe(notifications);

    expect(getSnapshot()).toBe(0);
    expect(getServerSnapshot()).toBe(0);

    reactStore.update((n) => n + 5);
    expect(getSnapshot()).toBe(5);
    expect(notifications).toHaveBeenCalledTimes(1);

    const useAtom = createReactAtomHook((sub, snap) => {
      const stop = sub(() => {});
      stop();
      return snap();
    });

    const [value, setValue] = useAtom(count);
    expect(value).toBe(5);
    expect(setValue((n) => n + 1)).toBe(6);
    expect(reactStore.reset()).toBe(0);

    unsubscribe();
  });

  it("adapts atoms cleanly for Svelte $store writable contract", () => {
    const sig = createSignalStorage();
    const user = sig.atom("user", "guest");
    const svelteStore = toSvelteStore(user);

    const seen: string[] = [];
    const unsub = svelteStore.subscribe((v) => seen.push(v));

    svelteStore.set("alice");
    svelteStore.update((v) => `${v}!`);
    svelteStore.reset();
    unsub();
    svelteStore.set("ignored");

    expect(seen).toEqual(["guest", "alice", "alice!", "guest"]);
  });

  it("adapts atoms for Vue 3 ref, customRef, and zero-arg usage", () => {
    const sig = createSignalStorage();
    const locale = sig.atom("locale", "en");

    const plainRef = toVueRef(locale);
    expect(plainRef.value).toBe("en");
    plainRef.value = "fr";
    expect(locale.get()).toBe("fr");

    const disposed: Array<() => void> = [];
    const vueRef = toVueRef(locale, {
      ref: <T>(initial: T) => ({ value: initial }),
      onScopeDispose: (fn) => disposed.push(fn),
      getCurrentScope: () => ({}),
    });
    locale.set("ar");
    expect(vueRef.value).toBe("ar");
    expect(disposed).toHaveLength(1);
    disposed[0]?.();

    let triggerCount = 0;
    const customVueRef = toVueRef(locale, {
      customRef: <T>(
        factory: (
          track: () => void,
          trigger: () => void,
        ) => {
          get: () => T;
          set: (v: T) => void;
        },
      ) => {
        const impl = factory(
          () => {},
          () => {
            triggerCount += 1;
          },
        );
        return {
          get value() {
            return impl.get();
          },
          set value(next: T) {
            impl.set(next);
          },
        };
      },
    });
    expect(customVueRef.value).toBe("ar");
    customVueRef.value = "es";
    expect(triggerCount).toBe(1);
    customVueRef.dispose();
  });

  it("adapts atoms for Angular signals with optional DestroyRef cleanup", () => {
    const sig = createSignalStorage();
    const sidebar = sig.atom("sidebar", false);

    const standalone = toAngularSignal(sidebar);
    expect(standalone()).toBe(false);
    standalone.set(true);
    expect(standalone()).toBe(true);
    standalone.update((v) => !v);
    expect(standalone.asReadonly()()).toBe(false);

    const onDestroyCallbacks: Array<() => void> = [];
    const angularSignal = toAngularSignal(sidebar, {
      signal: <T>(initial: T) => {
        let current = initial;
        const fn = (() => current) as {
          (): T;
          set(v: T): void;
          update(u: (c: T) => T): void;
          asReadonly(): () => T;
        };
        fn.set = (v) => {
          current = v;
        };
        fn.update = (u) => {
          current = u(current);
        };
        fn.asReadonly = () => () => current;
        return fn;
      },
      destroyRef: {
        onDestroy: (cb) => {
          onDestroyCallbacks.push(cb);
          return () => {};
        },
      },
    });

    sidebar.set(true);
    expect(angularSignal()).toBe(true);
    onDestroyCallbacks[0]?.();
    sidebar.set(false);
    expect(angularSignal()).toBe(true);
  });

  it("adapts atoms for SolidJS createSignal tuples and RxJS/TC39 Observables", () => {
    const sig = createSignalStorage();
    const step = sig.atom("step", 1);

    const [getStep, setStep, disposeStep] = toSolidSignal(step);
    expect(getStep()).toBe(1);
    expect(setStep((prev) => prev + 2)).toBe(3);
    expect(getStep()).toBe(3);
    disposeStep();

    const cleanups: Array<() => void> = [];
    const [getSolid, setSolid] = toSolidSignal(step, {
      createSignal: <T>(initial: T) => {
        let val = initial;
        return [
          () => val,
          (next: T | ((prev: T) => T)) => {
            val = typeof next === "function" ? (next as (p: T) => T)(val) : next;
            return val;
          },
        ];
      },
      onCleanup: (fn) => cleanups.push(fn),
    });
    expect(getSolid()).toBe(3);
    setSolid(10);
    expect(getSolid()).toBe(10);
    expect(cleanups).toHaveLength(1);
    cleanups[0]?.();

    const observable = toObservable(step);
    expect(observable["@@observable"]()).toBe(observable);
    expect(observable[Symbol.for("observable")]?.()).toBe(observable);

    const emitted: number[] = [];
    const sub = observable.subscribe({ next: (v) => emitted.push(v) });
    step.set(11);
    sub.unsubscribe();
    step.set(12);
    expect(emitted).toEqual([10, 11]);
  });

  it("bridges Quasar $q and generic note handlers with zero config via WaelioUtilsPlugin", () => {
    const notifyCalls: Array<Record<string, unknown>> = [];
    const dialogCalls: Array<Record<string, unknown>> = [];
    const loadingCalls: Array<unknown> = [];

    const dollarQ = {
      notify: Object.assign(
        (payload: Record<string, unknown>) => {
          notifyCalls.push(payload);
          return { ok: true, payload };
        },
        {
          setDefaults: () => {},
        },
      ),
      dialog: (payload: Record<string, unknown>) => {
        dialogCalls.push(payload);
        return { dialog: true, payload };
      },
      dark: { isActive: true },
      loading: {
        show: (payload: Record<string, unknown>) => {
          loadingCalls.push(["show", payload]);
          return payload;
        },
        hide: () => {
          loadingCalls.push(["hide"]);
        },
      },
    };

    const extracted = extractQuasarAdapters(dollarQ);
    expect(extracted.Notify).toBeDefined();
    expect(extracted.Dark?.isActive).toBe(true);

    const provided = new Map<string | symbol, unknown>();
    const globalProperties: Record<string, unknown> = { $q: dollarQ };
    WaelioUtilsPlugin.install({
      provide: (key, value) => provided.set(key, value),
      config: { globalProperties },
    });

    const instance = provided.get(WAELIO_UTILS_KEY) as ReturnType<typeof createZeroConfig>;
    expect(instance).toBeDefined();
    expect(globalProperties.$utils).toBe(instance);

    instance.note.success("Zero-config Quasar");
    instance.note.dialog({ title: "Ready" });
    instance.note.loading.start({ message: "Booting" });
    instance.note.loading.stop();

    expect(notifyCalls[0]?.message).toBe("Zero-config Quasar");
    expect(dialogCalls[0]?.dark).toBe(true);
    expect(loadingCalls).toHaveLength(2);

    const genericEvents: string[] = [];
    const custom = createNote({
      onNotify: (payload) => genericEvents.push(`notify:${String(payload.message)}`),
      onDialog: (payload) => genericEvents.push(`dialog:${String(payload.title)}`),
      onLoading: (action) => genericEvents.push(`loading:${action}`),
    });
    custom.note.info("Generic toast");
    custom.note.dialog({ title: "Confirm" });
    custom.note.loading.start();
    custom.note.loading.stop();

    expect(genericEvents).toEqual([
      "notify:Generic toast",
      "dialog:Confirm",
      "loading:show",
      "loading:hide",
    ]);
  });

  it("provides a complete zero-config bundle via createZeroConfig and built dist subpaths", async () => {
    const app = createZeroConfig({
      namespace: "zeroApp",
      storage: "memory",
      config: { "feature:beta": true },
    });

    expect(app.config.get("feature:beta")).toBe(true);
    const mode = app.atom("mode", "auto");
    const svelteMode = app.svelte(mode);
    const reactMode = app.react(mode);

    svelteMode.set("pro");
    expect(reactMode.getSnapshot()).toBe("pro");
    mode.dispose();

    const frameworkEsmPath = "../dist/framework.mjs";
    const adaptersEsmPath = "../dist/adapters.mjs";
    const [esmFramework, esmAdapters] = (await Promise.all([
      import(frameworkEsmPath),
      import(adaptersEsmPath),
    ])) as [Record<string, unknown>, Record<string, unknown>];
    expect(typeof esmFramework.detectEnvironment).toBe("function");
    expect(typeof esmAdapters.createZeroConfig).toBe("function");

    const require = createRequire(import.meta.url);
    const cjsFramework = require("../dist/framework.cjs");
    const cjsAdapters = require("../dist/adapters.cjs");
    expect(typeof cjsFramework.detectFramework).toBe("function");
    expect(typeof cjsAdapters.WaelioUtilsPlugin.install).toBe("function");
  });
});
