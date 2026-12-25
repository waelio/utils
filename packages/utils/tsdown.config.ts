import { defineConfig } from "tsdown";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      adapters: "src/adapters.ts",
      config: "src/config.ts",
      conf: "src/conf.ts",
      framework: "src/framework.ts",
      note: "src/note.ts",
      storage: "src/storage.ts",
      store: "src/store.ts",
      ustore: "src/ustore.ts",
    },
    format: ["esm", "cjs"],
    fixedExtension: true,
    dts: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    target: "es2022",
    outputOptions: {
      exports: "named",
    },
  },
  {
    entry: {
      utils: "src/browser.ts",
    },
    format: ["iife"],
    outDir: "dist/browser",
    globalName: "WaelioUtils",
    minify: true,
    sourcemap: true,
    dts: false,
    clean: false,
    target: "es2020",
    deps: {
      alwaysBundle: [/.*/],
      onlyBundle: false,
    },
    outputOptions: {
      exports: "named",
    },
  },
]);
