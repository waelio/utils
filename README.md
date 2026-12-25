# Waelio Packages Monorepo

Monorepo housing `@waelio/*` packages published on npm and showcased on [waelio.com](https://waelio.com).

## Packages

| Package | Path | Description |
| --- | --- | --- |
| [`@waelio/ustore-core`](./packages/ustore) | `packages/ustore` | Zero-dependency universal storage adapters (`local`, `session`, `cookie`, TTL `memory`, reactive `signal`) |
| [`@waelio/utils`](./packages/utils) | `packages/utils` | Umbrella utilities package (`config`, `conf`, `storage`, `store`, `note`, and `@waelio/ustore-core` facade) |

## Examples

- [`example/vue`](./example/vue) — Vue 3 + Vite + Quasar example linked via `workspace:*`
- [`example/quasar`](./example/quasar) — Quasar + Vite example linked via `workspace:*`

## Packaging & Tooling Highlights

- **pnpm workspaces + Turborepo** — fast cached builds across packages and examples
- **tsdown (Rolldown)** — dual ESM (`.mjs`) + CJS (`.cjs`) with shared chunks (no duplicated dependencies or split singletons), auto-generated `.d.mts`/`.d.cts` types, and dedicated minified CDN IIFE browser bundles (`dist/browser/*.iife.js`)
- **Strict TypeScript** (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`)
- **Tree-shakeable & SSR-safe** — `"sideEffects": false`, zero import-time globals in ESM/CJS, plus `create*` factories alongside singletons
- **Vitest** — unit tests + `expectTypeOf` type tests
- **Biome** — fast unified linting and formatting
- **publint + `@arethetypeswrong/cli` (`attw`)** — verifies `package.json` exports and Node/bundler type resolution before publish
- **Changesets + GitHub Actions OIDC Provenance** — automated versioning, changelogs, and provenance-signed npm publishing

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

Push to `default` and the [Release workflow](./.github/workflows/release.yml) opens/updates the version PR and publishes with npm provenance on merge.
