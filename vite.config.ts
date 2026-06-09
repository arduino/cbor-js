import { defineConfig } from "vite"
import dts from "unplugin-dts/vite"

export default defineConfig({
  plugins: [
    dts({
      entryRoot: "src",
      insertTypesEntry: true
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
      fileName: format => (format === "es" ? "cbor.js" : "cbor.cjs")
    },
    rollupOptions: {
      treeshake: true
    }
  }
})
