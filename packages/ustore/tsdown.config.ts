import { defineConfig } from "tsdown";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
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
      ustore: "src/browser.ts",
    },
    format: ["iife"],
    outDir: "dist/browser",
    globalName: "WaelioUStore",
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
