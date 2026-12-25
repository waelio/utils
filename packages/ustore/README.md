# @waelio/ustore-core

Zero-dependency universal storage for **Angular, React, Svelte, Vue, Node.js, Edge, and plain JS/TS** — `localStorage`, `sessionStorage`, `cookieStorage`, TTL-aware `memoryStorage`, and reactive `signalStorage`.

## Installation

```bash
pnpm add @waelio/ustore-core
```

## Basic Usage (Any JS / TS Project)

```ts
import { uStore, memoryStorage, signalStorage } from "@waelio/ustore-core";

uStore.local.set("theme", "dark");
memoryStorage.set("token", "abc", { ttl: 60_000 });

const stop = signalStorage.subscribe("theme", (value, change) => {
  console.log(value, change.previousValue, change.source);
});

signalStorage.set("theme", "light");
stop();
```

## Framework Integrations (Zero Dependencies)

`signalStorage.atom(key, defaultValue)` works directly with every major framework:

### React (`useSyncExternalStore`)

```tsx
import { useSyncExternalStore } from "react";
import { signalStorage } from "@waelio/ustore-core";

const themeAtom = signalStorage.atom<"light" | "dark">("theme", "light");

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    themeAtom.subscribe,
    themeAtom.get,
    themeAtom.getServerSnapshot,
  );
  return <button onClick={() => themeAtom.set(theme === "light" ? "dark" : "light")}>{theme}</button>;
}
```

### Angular (Signals / Services)

```ts
import { DestroyRef, Injectable, inject, signal } from "@angular/core";
import { signalStorage } from "@waelio/ustore-core";

@Injectable({ providedIn: "root" })
export class ThemeStore {
  private readonly atom = signalStorage.atom<"light" | "dark">("theme", "light");
  readonly theme = signal(this.atom.get());

  constructor() {
    const stop = this.atom.subscribe((next) => this.theme.set(next));
    inject(DestroyRef).onDestroy(stop);
  }

  setTheme(next: "light" | "dark") {
    this.atom.set(next);
  }
}
```

### Svelte (`$store` auto-subscription)

```svelte
<script lang="ts">
  import { signalStorage } from "@waelio/ustore-core";

  const atom = signalStorage.atom<"light" | "dark">("theme", "light");
  const theme = { subscribe: atom.watch, set: atom.set };
</script>

<button on:click={() => theme.set($theme === "light" ? "dark" : "light")}>
  {$theme}
</button>
```

### SSR-Safe Factories (Next.js, Angular SSR, SvelteKit, Nuxt)

```ts
import { createMemoryStorage, createSignalStorage, createUStore } from "@waelio/ustore-core";

const reqStore = createUStore({ namespace: "request-1" });
```
