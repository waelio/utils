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

export interface QuasarAdapters {
  Notify?: NotifyAdapter;
  Dialog?: DialogAdapter;
  Dark?: DarkAdapter;
  LoadingBar?: LoadingBarAdapter;
  Loading?: LoadingAdapter;
  QSpinnerGears?: unknown;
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

  const { Notify, Dialog, Dark, LoadingBar, Loading, QSpinnerGears } = quasar;
  return { Notify, Dialog, Dark, LoadingBar, Loading, QSpinnerGears };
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
      const { Notify: activeNotify } = syncAdapters();

      if (typeof activeNotify?.create === "function") {
        return activeNotify.create(payload);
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
    const { Loading } = syncAdapters();

    if (action === "show" && typeof Loading?.show === "function") {
      return Loading.show(buildLoadingConfig(config));
    }

    if (action === "hide" && typeof Loading?.hide === "function") {
      return Loading.hide();
    }

    return { action, ...config };
  }) as NoteLoading;

  loading.start = (config: NotePayload = {}) => loading("show", config);
  loading.stop = () => loading("hide");

  const note: NoteHelper = {
    loading,
    dialog(config: NotePayload = {}) {
      const { Dialog } = syncAdapters();
      const payload = buildDialogConfig(config);

      if (typeof Dialog?.create === "function") {
        return Dialog.create(payload);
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
