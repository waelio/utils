# @waelio/utils

[![NPM version](https://img.shields.io/npm/v/@waelio/utils.svg?label=NPM&color=red)](https://www.npmjs.com/package/@waelio/utils)
[![NPM monthly downloads](https://img.shields.io/npm/dm/@waelio/utils.svg?label=Monthly-Downloads)](https://npmjs.org/package/@waelio/utils)

Framework-agnostic, tree-shakeable TypeScript utilities for **Angular, React, Svelte, Vue, Quasar, Node.js, and plain JS/TS**:

- Environment/config defaults (`config`, `conf`, `createConfig`)
- Namespaced browser storage (`storage`, `store`)
- Adapter-based notifications, dialogs, and loading helpers (`note`, `Notify`, `configureNote`, `createNote`)
- Universal storage adapters (`uStore`, `localStorage`, `sessionStorage`, `cookieStorage`, `memoryStorage`, `signalStorage`, `signalStorage.atom(...)`)

## Installation

```bash
pnpm add @waelio/utils
```

Node `>=18` is required.

## Subpath Imports (Recommended)

```ts
import { config, storage, createConfig } from "@waelio/utils/config";
import { conf } from "@waelio/utils/conf";
import { note, configureNote, createNote } from "@waelio/utils/note";
import store from "@waelio/utils/store";
import { uStore, signalStorage, memoryStorage } from "@waelio/utils/ustore";
```

Or import from the root entry:

```ts
import { Utils, config, note, storage, uStore, signalStorage } from "@waelio/utils";
```

## Framework Reactive Usage (`signalStorage.atom`)

- **React:** `useSyncExternalStore(atom.subscribe, atom.get, atom.getServerSnapshot)`
- **Svelte:** `const store = { subscribe: atom.watch, set: atom.set }` (works with `$store`)
- **Angular:** `signal(atom.get())` + `atom.subscribe((v) => sig.set(v))`
- **SSR:** `createConfig()`, `createNote()`, `createMemoryStorage()`, `createSignalStorage()`, `createUStore()`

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
