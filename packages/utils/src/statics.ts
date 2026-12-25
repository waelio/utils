export interface DefaultStyle {
  icon: string;
  color: string;
  type: string;
}

export const dialogDefaults = {
  title: "Loading ...",
  dark: false,
  message: "0%",
  progress: {
    color: "primary",
  },
  persistent: false,
  ok: false,
};

export const notifyDefaults = {
  timeout: 10000,
  position: "top",
};

export const loadingDefaults = {
  message: "Processing ...",
};

export const loadingBarDefaults = {
  color: "amber-7",
  size: "10px",
  position: "top",
};

export const defaultStyles = {
  info: {
    icon: "info",
    color: "info",
    type: "info",
  },
  success: {
    icon: "check_circle",
    color: "positive",
    type: "positive",
  },
  warning: {
    icon: "warning",
    color: "warning",
    type: "warning",
  },
  error: {
    icon: "error",
    color: "negative",
    type: "negative",
  },
} as const satisfies Record<string, DefaultStyle>;

export type NoteStyleName = keyof typeof defaultStyles;
