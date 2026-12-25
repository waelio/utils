// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import {
  createCookieStorage,
  createLocalStorage,
  createSessionStorage,
  createSignalStorage,
} from "../src/index";

describe("@waelio/ustore-core browser & framework contracts", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.cookie = "theme=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
    document.cookie = "prefs=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
  });

  it("persists namespaced JSON values to real browser localStorage and sessionStorage", () => {
    const local = createLocalStorage("waelioApp");
    const session = createSessionStorage("waelioApp");

    expect(local.set("user", { id: 1, role: "admin" })).toEqual({ id: 1, role: "admin" });
    expect(window.localStorage.getItem("waelioApp.user")).toBe(
      JSON.stringify({ id: 1, role: "admin" }),
    );
    expect(local.get("user")).toEqual({ id: 1, role: "admin" });
    expect(local.has("user")).toBe(true);
    expect(local.remove("user")).toBe(true);
    expect(window.localStorage.getItem("waelioApp.user")).toBeNull();

    expect(session.set("step", 3)).toBe(3);
    expect(window.sessionStorage.getItem("waelioApp.step")).toBe("3");
    expect(session.get("step")).toBe(3);
  });

  it("reads, writes, and removes real browser document.cookie entries", () => {
    const cookies = createCookieStorage();

    expect(cookies.set("theme", "dark")).toBe("dark");
    expect(document.cookie).toContain("theme=dark");
    expect(cookies.get("theme")).toBe("dark");

    expect(cookies.set("prefs", { compact: true })).toEqual({ compact: true });
    expect(cookies.get("prefs")).toEqual({ compact: true });

    expect(cookies.remove("theme")).toBe(true);
    expect(cookies.get("theme")).toBeNull();
  });

  it("matches React useSyncExternalStore contract (subscribe + stable get + getServerSnapshot)", () => {
    const sig = createSignalStorage();
    const theme = sig.atom<"light" | "dark">("theme", "light");

    const notifications: Array<"light" | "dark"> = [];
    // React's useSyncExternalStore expects subscribe() NOT to fire synchronously on registration.
    const unsubscribe = theme.subscribe((next) => notifications.push(next));

    expect(notifications).toEqual([]);
    expect(theme.get()).toBe("light");
    expect(theme.getServerSnapshot()).toBe("light");

    theme.set("dark");
    expect(theme.get()).toBe("dark");
    expect(notifications).toEqual(["dark"]);

    unsubscribe();
    theme.set("light");
    expect(notifications).toEqual(["dark"]);
  });

  it("matches Svelte $store contract (watch emits immediately and returns unsubscribe)", () => {
    const sig = createSignalStorage();
    const count = sig.atom<number>("count", 0);

    // Svelte store contract: `{ subscribe(run) => unsubscribe }` where `run` is invoked synchronously.
    const svelteWritable = { subscribe: count.watch, set: count.set };
    const seen: number[] = [];
    const unsubscribe = svelteWritable.subscribe((value) => seen.push(value));

    expect(seen).toEqual([0]);

    svelteWritable.set(1);
    svelteWritable.set(2);
    unsubscribe();
    svelteWritable.set(3);

    expect(seen).toEqual([0, 1, 2]);
  });

  it("supports Angular signal / RxJS observer and subscribeAll patterns", () => {
    const sig = createSignalStorage();
    const allChanges: string[] = [];
    const stopAll = sig.subscribeAll((change) => allChanges.push(`${change.source}:${change.key}`));

    const locale = sig.atom("locale", "en");
    let angularSignalValue = locale.get();
    const stopLocale = locale.subscribe((next) => {
      angularSignalValue = next;
    });

    locale.set("ar");
    expect(angularSignalValue).toBe("ar");

    locale.remove();
    expect(angularSignalValue).toBe("en");

    stopLocale();
    stopAll();
    expect(allChanges).toEqual(["set:locale", "remove:locale"]);
  });
});
