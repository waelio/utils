export type RuntimeKind = "browser" | "node" | "deno" | "bun" | "edge" | "webworker" | "unknown";

export type FrameworkName =
  | "next"
  | "nuxt"
  | "sveltekit"
  | "angular"
  | "quasar"
  | "astro"
  | "solid"
  | "vue"
  | "react"
  | "svelte"
  | "vanilla";

export interface EnvironmentCapabilities {
  localStorage: boolean;
  sessionStorage: boolean;
  cookies: boolean;
  storageEvents: boolean;
  broadcastChannel: boolean;
  matchMedia: boolean;
  customEvents: boolean;
}

export interface DetectedEnvironment {
  runtime: RuntimeKind;
  framework: FrameworkName;
  isBrowser: boolean;
  isClient: boolean;
  isServer: boolean;
  isSSR: boolean;
  isWebWorker: boolean;
  capabilities: EnvironmentCapabilities;
}

type InspectableGlobal = Record<string, unknown>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const getTargetGlobal = (target?: object): InspectableGlobal =>
  (target ?? globalThis) as InspectableGlobal;

const getTargetDocument = (target: InspectableGlobal, doc?: Document | null): Document | null => {
  if (doc !== undefined) {
    return doc;
  }

  const candidate = target.document;
  return isRecord(candidate) ? (candidate as unknown as Document) : null;
};

const safeQuery = (doc: Document | null, selector: string): Element | null => {
  if (!doc || typeof doc.querySelector !== "function") {
    return null;
  }

  try {
    return doc.querySelector(selector);
  } catch {
    return null;
  }
};

const safeGetById = (doc: Document | null, id: string): HTMLElement | null => {
  if (!doc || typeof doc.getElementById !== "function") {
    return null;
  }

  try {
    return doc.getElementById(id);
  } catch {
    return null;
  }
};

const hasWebStorage = (
  target: InspectableGlobal,
  kind: "localStorage" | "sessionStorage",
): boolean => {
  try {
    const candidate = target[kind] as Storage | undefined;
    if (
      !candidate ||
      typeof candidate.getItem !== "function" ||
      typeof candidate.setItem !== "function" ||
      typeof candidate.removeItem !== "function"
    ) {
      return false;
    }

    const probeKey = "__waelio_env_probe__";
    candidate.setItem(probeKey, "1");
    candidate.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
};

const hasActiveReactHook = (hook: unknown): boolean => {
  if (!isRecord(hook)) {
    return false;
  }

  const renderers = hook.renderers;
  if (renderers instanceof Map) {
    return renderers.size > 0;
  }

  if (isRecord(renderers)) {
    return Object.keys(renderers).length > 0;
  }

  return false;
};

const hasElementPropertyPrefix = (element: unknown, prefixes: readonly string[]): boolean => {
  if (!isRecord(element)) {
    return false;
  }

  try {
    return Object.keys(element).some((key) => prefixes.some((prefix) => key.startsWith(prefix)));
  } catch {
    return false;
  }
};

const hasVueRoot = (doc: Document | null): boolean => {
  if (!doc) {
    return false;
  }

  const candidates = [
    safeGetById(doc, "app"),
    safeGetById(doc, "__nuxt"),
    doc.body?.firstElementChild ?? null,
  ];

  return candidates.some((el) => isRecord(el) && "__vue_app__" in el);
};

const hasReactRoot = (doc: Document | null): boolean => {
  if (!doc) {
    return false;
  }

  const candidates = [
    safeGetById(doc, "root"),
    safeGetById(doc, "__next"),
    safeGetById(doc, "app"),
    doc.body?.firstElementChild ?? null,
  ];

  return candidates.some((el) =>
    hasElementPropertyPrefix(el, ["__reactContainer$", "__reactFiber$", "_reactRootContainer"]),
  );
};

const hasSvelteKitGlobal = (target: InspectableGlobal): boolean => {
  if (target.__sveltekit !== undefined) {
    return true;
  }

  try {
    return Object.keys(target).some((key) => key.startsWith("__sveltekit_"));
  } catch {
    return false;
  }
};

/** Detect the current JS runtime without throwing in restricted or SSR environments. */
export const detectRuntime = (target?: object, doc?: Document | null): RuntimeKind => {
  const g = getTargetGlobal(target);
  const resolvedDoc = getTargetDocument(g, doc);

  if (typeof g.window !== "undefined" && resolvedDoc !== null) {
    return "browser";
  }

  if (typeof g.importScripts === "function" && typeof g.self !== "undefined") {
    return "webworker";
  }

  if (isRecord(g.Deno) && isRecord(g.Deno.version)) {
    return "deno";
  }

  if (isRecord(g.Bun) && typeof g.Bun.version === "string") {
    return "bun";
  }

  if (
    typeof g.EdgeRuntime === "string" ||
    (isRecord(g.navigator) && g.navigator.userAgent === "Cloudflare-Workers")
  ) {
    return "edge";
  }

  if (
    isRecord(g.process) &&
    isRecord(g.process.versions) &&
    typeof g.process.versions.node === "string"
  ) {
    return "node";
  }

  return "unknown";
};

/** Auto-detect the active frontend framework using standard runtime and DOM markers. */
export const detectFramework = (target?: object, doc?: Document | null): FrameworkName => {
  const g = getTargetGlobal(target);
  const resolvedDoc = getTargetDocument(g, doc);

  if (g.Quasar !== undefined || safeQuery(resolvedDoc, ".q-app, #q-app, [data-quasar]") !== null) {
    return "quasar";
  }

  if (g.__NEXT_DATA__ !== undefined || safeGetById(resolvedDoc, "__next") !== null) {
    return "next";
  }

  if (
    g.__NUXT__ !== undefined ||
    g.$nuxt !== undefined ||
    safeGetById(resolvedDoc, "__nuxt") !== null
  ) {
    return "nuxt";
  }

  if (hasSvelteKitGlobal(g)) {
    return "sveltekit";
  }

  if (
    g.ng !== undefined ||
    typeof g.getAllAngularRootElements === "function" ||
    safeQuery(resolvedDoc, "[ng-version]") !== null
  ) {
    return "angular";
  }

  if (safeQuery(resolvedDoc, "astro-island") !== null) {
    return "astro";
  }

  if (g._$HY !== undefined || g.Solid !== undefined) {
    return "solid";
  }

  if (g.__VUE__ !== undefined || g.Vue !== undefined || hasVueRoot(resolvedDoc)) {
    return "vue";
  }

  if (
    g.React !== undefined ||
    hasActiveReactHook(g.__REACT_DEVTOOLS_GLOBAL_HOOK__) ||
    hasReactRoot(resolvedDoc)
  ) {
    return "react";
  }

  if (g.__svelte !== undefined || safeQuery(resolvedDoc, "[class*='svelte-']") !== null) {
    return "svelte";
  }

  return "vanilla";
};

/** Inspect safe browser/runtime capabilities for storage, events, and media queries. */
export const detectCapabilities = (
  target?: object,
  doc?: Document | null,
): EnvironmentCapabilities => {
  const g = getTargetGlobal(target);
  const resolvedDoc = getTargetDocument(g, doc);
  const win = isRecord(g.window) ? g.window : g;

  return {
    localStorage: hasWebStorage(g, "localStorage"),
    sessionStorage: hasWebStorage(g, "sessionStorage"),
    cookies: resolvedDoc !== null && typeof resolvedDoc.cookie === "string",
    storageEvents: typeof win.addEventListener === "function" && typeof g.window !== "undefined",
    broadcastChannel: typeof g.BroadcastChannel === "function",
    matchMedia: typeof win.matchMedia === "function",
    customEvents: typeof g.CustomEvent === "function" && typeof win.dispatchEvent === "function",
  };
};

/** Detect runtime, framework, SSR state, and available browser capabilities with zero config. */
export const detectEnvironment = (target?: object, doc?: Document | null): DetectedEnvironment => {
  const runtime = detectRuntime(target, doc);
  const isBrowser = runtime === "browser";
  const isWebWorker = runtime === "webworker";
  const isServer = !isBrowser && !isWebWorker;

  return {
    runtime,
    framework: detectFramework(target, doc),
    isBrowser,
    isClient: isBrowser || isWebWorker,
    isServer,
    isSSR: isServer,
    isWebWorker,
    capabilities: detectCapabilities(target, doc),
  };
};

/** True when running in a browser or web worker environment. */
export const isClientEnvironment = (target?: object, doc?: Document | null): boolean =>
  detectEnvironment(target, doc).isClient;

/** True when running on the server (Node, Deno, Bun, Edge, or SSR). */
export const isServerEnvironment = (target?: object, doc?: Document | null): boolean =>
  detectEnvironment(target, doc).isServer;
