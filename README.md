# @waelio/utils

Monorepo for [`@waelio/utils`](./packages/utils) and its example apps.

## Packages

| Package | Path | Description |
| --- | --- | --- |
| [`@waelio/utils`](./packages/utils) | `packages/utils` | Universal storage, config, and notification utilities for Angular, React, Svelte, Vue, Node.js, and plain JS/TS |

## Examples

- [`example/vue`](./example/vue) — Vue 3 + Vite + Quasar example
- [`example/quasar`](./example/quasar) — Quasar + Vite example

## Development

```bash
pnpm install
pnpm check          # lint + typecheck + build + test + publint/attw
pnpm build:examples # verify Vue and Quasar example apps build cleanly
```

## Releasing

```bash
pnpm changeset
```

Push to `default` and the [Release workflow](./.github/workflows/release.yml) handles versioning and npm provenance publishing.
