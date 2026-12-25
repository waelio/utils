import { afterEach, describe, expect, it } from "vitest";
import { Notify, configureNote, createNote, note } from "../src/note";

describe("@waelio/utils/note", () => {
  afterEach(() => {
    configureNote({
      Notify: null,
      Dialog: null,
      Dark: null,
      Loading: null,
      LoadingBar: null,
      QSpinnerGears: null,
    });
  });

  it("returns safe payloads when Quasar is not configured", () => {
    const success = note.success("Hello world");
    const error = note.error(new Error("Boom"));
    const dialog = note.dialog({ title: "Heads up" }) as Record<string, unknown>;
    const loading = note.loading.start({ message: "Working..." }) as Record<string, unknown>;

    expect(success).toMatchObject({
      message: "Hello world",
      type: "positive",
    });
    expect(error).toMatchObject({
      message: "Boom",
      type: "negative",
    });
    expect(dialog.title).toBe("Heads up");
    expect(loading.action).toBe("show");
  });

  it("delegates to configured Quasar adapters", () => {
    const calls: {
      defaults: Array<{ type: string; payload: Record<string, unknown> }>;
      notify?: Record<string, unknown>;
      dialog?: Record<string, unknown>;
      loading?: Record<string, unknown>;
      hide?: boolean;
    } = {
      defaults: [],
    };

    const fakeNotify = {
      setDefaults(payload: Record<string, unknown>) {
        calls.defaults.push({ type: "notify", payload });
        return payload;
      },
      create(payload: Record<string, unknown>) {
        calls.notify = payload;
        return { channel: "notify", payload };
      },
    };
    const fakeDialog = {
      create(payload: Record<string, unknown>) {
        calls.dialog = payload;
        return { channel: "dialog", payload };
      },
    };
    const fakeLoading = {
      show(payload: Record<string, unknown>) {
        calls.loading = payload;
        return { channel: "loading", payload };
      },
      hide() {
        calls.hide = true;
        return { channel: "hide" };
      },
    };
    const fakeLoadingBar = {
      setDefaults(payload: Record<string, unknown>) {
        calls.defaults.push({ type: "loadingBar", payload });
        return payload;
      },
    };

    configureNote({
      Notify: fakeNotify,
      Dialog: fakeDialog,
      Dark: { isActive: true },
      Loading: fakeLoading,
      LoadingBar: fakeLoadingBar,
      QSpinnerGears: "Spinner",
    });

    const success = note.success("Configured") as { channel: string };
    const dialog = note.dialog({ message: "Please wait" }) as { channel: string };
    const loading = note.loading.start({ message: "Syncing" }) as { channel: string };
    const hidden = note.loading.stop() as { channel: string };
    const directNotify = Notify.create({ message: "Direct" }) as { channel: string };

    expect(success.channel).toBe("notify");
    expect(dialog.channel).toBe("dialog");
    expect(loading.channel).toBe("loading");
    expect(hidden.channel).toBe("hide");
    expect(directNotify.channel).toBe("notify");
    expect(calls.notify?.message).toBe("Direct");
    expect(calls.dialog?.dark).toBe(true);
    expect(calls.loading?.spinner).toBe("Spinner");
    expect(calls.defaults.length).toBeGreaterThan(0);
  });

  it("supports isolated instances via createNote", () => {
    const custom = createNote({
      Notify: {
        create: (payload) => ({ custom: true, payload }),
      },
    });

    expect(custom.note.info("Isolated")).toMatchObject({ custom: true });
    expect(note.info("Default")).not.toHaveProperty("custom");
  });
});
