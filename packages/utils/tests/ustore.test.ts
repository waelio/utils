import { describe, expect, it, vi } from "vitest";
import uStoreDefault, {
  cookieStorage,
  createMemoryStorage,
  createSignalStorage,
  createUStore,
  localStorage,
  memoryStorage,
  sessionStorage,
  signalStorage,
  uStore,
} from "../src/ustore";

describe("@waelio/utils/ustore", () => {
  it("exposes a unified facade as both named and default export", () => {
    expect(uStoreDefault).toBe(uStore);
    expect(uStore.local).toBe(localStorage);
    expect(uStore.session).toBe(sessionStorage);
    expect(uStore.cookie).toBe(cookieStorage);
    expect(uStore.memory).toBe(memoryStorage);
    expect(uStore.signal).toBe(signalStorage);
  });

  it("does not mutate globalThis on import", () => {
    expect((globalThis as Record<string, unknown>).uStore).toBeUndefined();
  });

  it("stores values in local and session adapters", () => {
    const localKey = `local:${Date.now()}`;
    const payload = { theme: "dark" };

    expect(localStorage.set(localKey, payload)).toEqual(payload);
    expect(uStore.local.has(localKey)).toBe(true);
    expect(uStore.local.get(localKey)).toEqual(payload);
    expect(uStore.local.remove(localKey)).toBe(true);
    expect(uStore.local.has(localKey)).toBe(false);

    const sessionKey = `session:${Date.now()}`;
    expect(sessionStorage.set(sessionKey, "active")).toBe("active");
    expect(uStore.session.get(sessionKey)).toBe("active");
    expect(uStore.session.remove(sessionKey)).toBe(true);
    expect(uStore.session.get(sessionKey)).toBeNull();
  });

  it("stores cookies consistently in non-browser environments", () => {
    const key = `cookie:${Date.now()}`;
    const payload = { ok: true };

    expect(cookieStorage.set(key, payload)).toEqual(payload);
    expect(uStore.cookie.has(key)).toBe(true);
    expect(uStore.cookie.get(key)).toEqual(payload);
    expect(uStore.cookie.remove(key)).toBe(true);
    expect(uStore.cookie.has(key)).toBe(false);
  });

  it("supports memory storage keys, clear, snapshot, and TTL expiration", () => {
    vi.useFakeTimers();
    try {
      const mem = createMemoryStorage<string>();
      mem.set("a", "one");
      mem.set("b", "two", { ttl: 50 });

      expect(mem.keys()).toEqual(["a", "b"]);
      expect(mem.snapshot()).toEqual({ a: "one", b: "two" });

      vi.advanceTimersByTime(60);

      expect(mem.get("b")).toBeNull();
      expect(mem.has("b")).toBe(false);
      expect(mem.keys()).toEqual(["a"]);

      mem.clear();
      expect(mem.keys()).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("supports reactive signal subscriptions and clear notifications", () => {
    const sig = createSignalStorage<string>();
    const changes: Array<{ value: string | null; source: string; previousValue: string | null }> =
      [];

    const stop = sig.subscribe("theme", (value, change) => {
      changes.push({
        value,
        source: change.source,
        previousValue: change.previousValue,
      });
    });

    expect(sig.set("theme", "dark")).toBe("dark");
    expect(sig.get("theme")).toBe("dark");
    expect(sig.remove("theme")).toBe(true);

    sig.set("theme", "light");
    sig.clear();
    expect(stop()).toBe(true);

    expect(changes).toEqual([
      { value: "dark", previousValue: null, source: "set" },
      { value: null, previousValue: "dark", source: "remove" },
      { value: "light", previousValue: null, source: "set" },
      { value: null, previousValue: "light", source: "remove" },
    ]);
  });

  it("creates isolated instances via SSR factories", () => {
    const a = createUStore({ config: { env: "a" } });
    const b = createUStore({ config: { env: "b" } });

    a.memory.set("token", "secret-a");
    expect(b.memory.get("token")).toBeNull();
    expect(a.config.env).toBe("a");
    expect(b.config.env).toBe("b");
  });
});
