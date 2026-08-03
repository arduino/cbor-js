import { defineConfig } from "vite"
import dts from "unplugin-dts/vite"

export default defineConfig({
  plugins: [
    dts({
      entryRoot: "src",
      insertTypesEntry: true,
      outDirs: [
        { dir: "dist/esm", moduleFormat: "esm" },
        { dir: "dist/cjs", moduleFormat: "cjs" }
      ]
    })
  ],
  build: {
    target: "es2020",
    outDir: "dist",
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
    lib: {
      entry: "./src/cbor.ts",
      formats: ["es", "cjs"],
      fileName: (format, entryName) => `${format === "es" ? "esm" : "cjs"}/${entryName}.${format === "es" ? "js" : "cjs"}`
    },
    rollupOptions: {
      treeshake: true,
      output: {
        exports: "named"
      }
    }
  }
})
