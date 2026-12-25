# @waelio/utils

[![NPM version](https://img.shields.io/npm/v/@waelio/utils.svg?label=NPM&color=red)](https://www.npmjs.com/package/@waelio/utils)
[![NPM monthly downloads](https://img.shields.io/npm/dm/@waelio/utils.svg?label=Monthly-Downloads)](https://npmjs.org/package/@waelio/utils)

Framework-agnostic, tree-shakeable TypeScript utilities for **Angular, React, Next.js, Svelte, SvelteKit, Vue, Nuxt, Quasar, Solid, Astro, Node.js, and plain JS/TS**:

- Zero-config runtime & framework auto-detection (`detectEnvironment`, `detectFramework`, `detectRuntime`)
- Zero-config all-in-one setup & reactive framework adapters (`createZeroConfig`, `createPersistentAtom`, `toReactStore`, `toSvelteStore`, `toVueRef`, `toAngularSignal`, `toSolidSignal`, `toObservable`, `WaelioUtilsPlugin`)
- Environment/config defaults (`config`, `conf`, `createConfig`)
- Namespaced browser storage (`storage`, `store`)
- Adapter-based notifications, dialogs, and loading helpers (`note`, `Notify`, `configureNote`, `createNote`, `extractQuasarAdapters`)
- Universal storage adapters (`uStore`, `localStorage`, `sessionStorage`, `cookieStorage`, `memoryStorage`, `signalStorage`, `signalStorage.atom(...)`)

## Installation

```bash
pnpm add @waelio/utils
```

Node `>=18` is required.

## Subpath Imports (Recommended)

```ts
import { createZeroConfig, createPersistentAtom, toReactStore, toSvelteStore, toVueRef, toAngularSignal, toSolidSignal, toObservable, WaelioUtilsPlugin } from "@waelio/utils/adapters";
import { detectEnvironment, detectFramework } from "@waelio/utils/framework";
import { config, storage, createConfig } from "@waelio/utils/config";
import { conf } from "@waelio/utils/conf";
import { note, configureNote, createNote } from "@waelio/utils/note";
import store from "@waelio/utils/store";
import { uStore, signalStorage, memoryStorage } from "@waelio/utils/ustore";
```

Or import from the root entry:

```ts
import { Utils, createZeroConfig, detectEnvironment, config, note, storage, uStore, signalStorage } from "@waelio/utils";
```

## Zero-Config Framework Adapters

```ts
import { createZeroConfig } from "@waelio/utils/adapters";

const app = createZeroConfig(); // SSR-safe, auto-detects runtime & framework
const theme = app.atom<"light" | "dark">("theme", "light"); // persists & syncs tabs automatically
```

- **React / Next.js:** `const store = app.react(theme); const value = useSyncExternalStore(...store.syncArgs);` (or `createReactAtomHook(useSyncExternalStore)`)
- **Svelte / SvelteKit:** `const themeStore = app.svelte(theme);` (full `$themeStore` writable store contract)
- **Vue 3 / Nuxt / Quasar:** `app.use(WaelioUtilsPlugin)` (auto-bridges Quasar `$q`) and `toVueRef(theme, { customRef, onScopeDispose })` (or zero-arg `toVueRef(theme)`)
- **Angular:** `toAngularSignal(theme, { signal, destroyRef })` (or zero-arg callable `toAngularSignal(theme)`)
- **SolidJS:** `const [getTheme, setTheme] = toSolidSignal(theme, { createSignal, onCleanup });`
- **RxJS / Vanilla:** `from(toObservable(theme))`
- **Generic Toast/UI Libraries:** `configureNote({ onNotify, onDialog, onLoading })`
- **SSR:** `createZeroConfig()`, `createConfig()`, `createNote()`, `createMemoryStorage()`, `createSignalStorage()`, `createUStore()`

## CDN / Browser Global Bundle

```html
<script src="https://cdn.jsdelivr.net/npm/@waelio/utils@latest/dist/browser/utils.iife.js"></script>
<script>
  Utils.note.success("Loaded from CDN");
  Utils.uStore.local.set("mode", "cdn");
</script>
```

## Links

- [https://waelio.com/packages/@waelio/utils](https://waelio.com/packages/@waelio/utils)
- Discord: https://discord.gg/tBZ2Fmdb7E
