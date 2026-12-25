import {
  type NoteStyleName,
  defaultStyles,
  dialogDefaults,
  loadingBarDefaults,
  loadingDefaults,
  notifyDefaults,
} from "./statics";

export type NotePayload = Record<string, unknown>;

export type NoteLoading = ((action?: string, config?: NotePayload) => unknown) & {
  start(config?: NotePayload): unknown;
  stop(): unknown;
};

export interface NoteHelper {
  loading: NoteLoading;
  dialog(config?: NotePayload): unknown;
  show(message: unknown, style?: NoteStyleName | (string & {}), config?: NotePayload): unknown;
  success(message: string, config?: NotePayload): unknown;
  info(message: string, config?: NotePayload): unknown;
  warning(message: string, config?: NotePayload): unknown;
  error(error: unknown, config?: NotePayload): unknown;
  log(...args: unknown[]): void;
  debug(title: string, err?: unknown): void;
}

export interface NotifyFacade {
  create(payload: NotePayload): unknown;
  setDefaults(payload: NotePayload): unknown;
}

export type NotifyAdapter = {
  create?: (payload: NotePayload) => unknown;
  setDefaults?: (payload: NotePayload) => unknown;
} | null;

export type DialogAdapter = {
  create?: (payload: NotePayload) => unknown;
} | null;

export type DarkAdapter = {
  isActive?: boolean;
} | null;

export type LoadingBarAdapter = {
  setDefaults?: (payload: NotePayload) => unknown;
} | null;

export type LoadingAdapter = {
  show?: (payload: NotePayload) => unknown;
  hide?: () => unknown;
} | null;

export type NotifyHandler = ((payload: NotePayload) => unknown) | null;
export type DialogHandler = ((payload: NotePayload) => unknown) | null;
export type LoadingHandler = ((action: "show" | "hide", payload?: NotePayload) => unknown) | null;

export interface QuasarAdapters {
  Notify?: NotifyAdapter;
  Dialog?: DialogAdapter;
  Dark?: DarkAdapter;
  LoadingBar?: LoadingBarAdapter;
  Loading?: LoadingAdapter;
  QSpinnerGears?: unknown;
  onNotify?: NotifyHandler;
  onDialog?: DialogHandler;
  onLoading?: LoadingHandler;
}

export type NoteAdapters = QuasarAdapters;

export interface QuasarDollarQLike {
  notify?: ((payload: NotePayload) => unknown) & {
    setDefaults?: (payload: NotePayload) => unknown;
  };
  dialog?: (payload: NotePayload) => unknown;
  dark?: DarkAdapter;
  loading?: LoadingAdapter;
  loadingBar?: LoadingBarAdapter;
}

export interface NoteInstance {
  note: NoteHelper;
  Notify: NotifyFacade;
  configureNote: (nextAdapters?: QuasarAdapters) => NoteHelper;
}

type GlobalWithQuasar = typeof globalThis & {
  Quasar?: QuasarAdapters;
};

const isPayload = (value: unknown): value is NotePayload =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getGlobalQuasarAdapters = (): QuasarAdapters => {
  const quasar = (globalThis as GlobalWithQuasar).Quasar;

  if (!quasar) {
    return {};
  }

  return extractQuasarAdapters(quasar);
};

/** Extract NoteAdapters from either `globalThis.Quasar` (PascalCase) or Vue/Quasar's `$q` object. */
export const extractQuasarAdapters = (source: unknown): NoteAdapters => {
  if (!isPayload(source)) {
    return {};
  }

  const quasar = source as QuasarAdapters & QuasarDollarQLike;
  const extracted: NoteAdapters = {};

  if (quasar.Notify !== undefined) {
    extracted.Notify = quasar.Notify;
  } else if (typeof quasar.notify === "function") {
    const notifyFn = quasar.notify;
    extracted.Notify = {
      create: (payload) => notifyFn(payload),
      ...(typeof notifyFn.setDefaults === "function"
        ? { setDefaults: (payload) => notifyFn.setDefaults?.(payload) }
        : {}),
    };
  }

  if (quasar.Dialog !== undefined) {
    extracted.Dialog = quasar.Dialog;
  } else if (typeof quasar.dialog === "function") {
    const dialogFn = quasar.dialog;
    extracted.Dialog = {
      create: (payload) => dialogFn(payload),
    };
  }

  if (quasar.Dark !== undefined) {
    extracted.Dark = quasar.Dark;
  } else if (quasar.dark !== undefined) {
    extracted.Dark = quasar.dark;
  }

  if (quasar.LoadingBar !== undefined) {
    extracted.LoadingBar = quasar.LoadingBar;
  } else if (quasar.loadingBar !== undefined) {
    extracted.LoadingBar = quasar.loadingBar;
  }

  if (quasar.Loading !== undefined) {
    extracted.Loading = quasar.Loading;
  } else if (quasar.loading !== undefined) {
    extracted.Loading = quasar.loading;
  }

  if (quasar.QSpinnerGears !== undefined) {
    extracted.QSpinnerGears = quasar.QSpinnerGears;
  }

  if (quasar.onNotify !== undefined) {
    extracted.onNotify = quasar.onNotify;
  }

  if (quasar.onDialog !== undefined) {
    extracted.onDialog = quasar.onDialog;
  }

  if (quasar.onLoading !== undefined) {
    extracted.onLoading = quasar.onLoading;
  }

  return extracted;
};

const resolveMessage = (error: unknown): unknown => {
  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message || "Unknown error";
  }

  if (!isPayload(error)) {
    return "Unknown error";
  }

  const response = isPayload(error.response) ? error.response : null;
  const responseData = response?.data;
  const responseDataRecord = isPayload(responseData) ? responseData : null;

  return (
    error.message || responseDataRecord?.message || responseData || response || "Unknown error"
  );
};

/** Create an isolated note/Notify/configureNote instance (SSR-safe, no import-time side effects). */
export const createNote = (initialAdapters: QuasarAdapters = {}): NoteInstance => {
  let adapters: Required<QuasarAdapters> = {
    Notify: null,
    Dialog: null,
    Dark: null,
    LoadingBar: null,
    Loading: null,
    QSpinnerGears: null,
    onNotify: null,
    onDialog: null,
    onLoading: null,
    ...initialAdapters,
  };

  let defaultsAppliedFor: { notify?: NotifyAdapter; loadingBar?: LoadingBarAdapter } = {};

  const applyDefaults = (): void => {
    const { Notify: activeNotify, LoadingBar: activeLoadingBar } = adapters;

    if (
      activeNotify &&
      activeNotify !== defaultsAppliedFor.notify &&
      typeof activeNotify.setDefaults === "function"
    ) {
      activeNotify.setDefaults(notifyDefaults);
      defaultsAppliedFor.notify = activeNotify;
    }

    if (
      activeLoadingBar &&
      activeLoadingBar !== defaultsAppliedFor.loadingBar &&
      typeof activeLoadingBar.setDefaults === "function"
    ) {
      activeLoadingBar.setDefaults(loadingBarDefaults);
      defaultsAppliedFor.loadingBar = activeLoadingBar;
    }
  };

  const syncAdapters = (): Required<QuasarAdapters> => {
    const globalQuasar = getGlobalQuasarAdapters();
    adapters = {
      Notify: adapters.Notify ?? globalQuasar.Notify ?? null,
      Dialog: adapters.Dialog ?? globalQuasar.Dialog ?? null,
      Dark: adapters.Dark ?? globalQuasar.Dark ?? null,
      LoadingBar: adapters.LoadingBar ?? globalQuasar.LoadingBar ?? null,
      Loading: adapters.Loading ?? globalQuasar.Loading ?? null,
      QSpinnerGears: adapters.QSpinnerGears ?? globalQuasar.QSpinnerGears ?? null,
      onNotify: adapters.onNotify ?? globalQuasar.onNotify ?? null,
      onDialog: adapters.onDialog ?? globalQuasar.onDialog ?? null,
      onLoading: adapters.onLoading ?? globalQuasar.onLoading ?? null,
    };

    applyDefaults();
    return adapters;
  };

  const buildLoadingConfig = (config: NotePayload = {}): NotePayload => {
    const { QSpinnerGears } = syncAdapters();

    return {
      ...loadingDefaults,
      ...(QSpinnerGears ? { spinner: QSpinnerGears } : {}),
      ...config,
    };
  };

  const buildDialogConfig = (config: NotePayload = {}): NotePayload => {
    const { Dark, QSpinnerGears } = syncAdapters();
    const progressConfig = isPayload(config.progress) ? config.progress : {};

    return {
      ...dialogDefaults,
      dark: typeof Dark?.isActive === "boolean" ? Dark.isActive : dialogDefaults.dark,
      progress: {
        ...dialogDefaults.progress,
        ...(QSpinnerGears ? { spinner: QSpinnerGears } : {}),
        ...progressConfig,
      },
      ...config,
    };
  };

  const Notify: NotifyFacade = {
    create(payload: NotePayload) {
      const { Notify: activeNotify, onNotify } = syncAdapters();

      if (typeof activeNotify?.create === "function") {
        return activeNotify.create(payload);
      }

      if (typeof onNotify === "function") {
        return onNotify(payload);
      }

      return payload;
    },
    setDefaults(payload: NotePayload) {
      const { Notify: activeNotify } = syncAdapters();

      if (typeof activeNotify?.setDefaults === "function") {
        return activeNotify.setDefaults(payload);
      }

      return payload;
    },
  };

  const loading = ((action = "show", config: NotePayload = {}) => {
    const { Loading, onLoading } = syncAdapters();

    if (action === "show" && typeof Loading?.show === "function") {
      return Loading.show(buildLoadingConfig(config));
    }

    if (action === "hide" && typeof Loading?.hide === "function") {
      return Loading.hide();
    }

    if (typeof onLoading === "function" && (action === "show" || action === "hide")) {
      return onLoading(action, action === "show" ? buildLoadingConfig(config) : undefined);
    }

    return { action, ...config };
  }) as NoteLoading;

  loading.start = (config: NotePayload = {}) => loading("show", config);
  loading.stop = () => loading("hide");

  const note: NoteHelper = {
    loading,
    dialog(config: NotePayload = {}) {
      const { Dialog, onDialog } = syncAdapters();
      const payload = buildDialogConfig(config);

      if (typeof Dialog?.create === "function") {
        return Dialog.create(payload);
      }

      if (typeof onDialog === "function") {
        return onDialog(payload);
      }

      return payload;
    },
    show(message: unknown, style?: NoteStyleName | (string & {}), config: NotePayload = {}) {
      const selectedStyle =
        style && style in defaultStyles
          ? defaultStyles[style as NoteStyleName]
          : defaultStyles.success;
      const payload = { message, ...selectedStyle, ...config };

      return Notify.create(payload);
    },
    success(message: string, config: NotePayload = {}) {
      return note.show(message, "success", config);
    },
    info(message: string, config: NotePayload = {}) {
      return note.show(message, "info", config);
    },
    warning(message: string, config: NotePayload = {}) {
      return note.show(message, "warning", config);
    },
    error(error: unknown, config: NotePayload = {}) {
      return note.show(resolveMessage(error), "error", config);
    },
    log(...args: unknown[]) {
      console.log(...args);
    },
    debug(title: string, err?: unknown) {
      if (err instanceof Error) {
        console.log(title, JSON.stringify(err.message, null, 2));
      } else if (isPayload(err) && "message" in err) {
        console.log(title, JSON.stringify(err.message ?? {}, null, 2));
      } else if (err !== undefined) {
        console.log(title, JSON.stringify(err, null, 2));
      } else {
        console.log(title);
      }
    },
  };

  const configureNote = (nextAdapters: QuasarAdapters = {}): NoteHelper => {
    adapters = {
      ...adapters,
      ...nextAdapters,
    };
    defaultsAppliedFor = {};
    syncAdapters();
    return note;
  };

  return { note, Notify, configureNote };
};

const defaultNoteInstance = createNote();

export const note: NoteHelper = defaultNoteInstance.note;
export const Notify: NotifyFacade = defaultNoteInstance.Notify;
export const configureNote: (nextAdapters?: QuasarAdapters) => NoteHelper =
  defaultNoteInstance.configureNote;
