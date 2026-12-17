import path from "node:path";
import { defineConfig, transformWithEsbuild, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import viteTsconfigPaths from "vite-tsconfig-paths";
import svgr from "vite-plugin-svgr";
import commonjs from "vite-plugin-commonjs";
import { nodePolyfills } from "vite-plugin-node-polyfills";

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    define: {
      global: "globalThis",
      "process.env": {
        ...env,
        NODE_ENV: process.env.NODE_ENV,
        GITHUB_SHA: process.env.GITHUB_SHA,
      },
    },
    plugins: [
      nodePolyfills(),
      {
        name: "treat-js-files-as-jsx",
        async transform(code, id) {
          if (!id.match(/src\/.*\.js$/)) return null;
          return transformWithEsbuild(code, id, {
            loader: "jsx",
            jsx: "automatic",
          });
        },
      },
      react(),
      viteTsconfigPaths(),
      commonjs(),
      svgr(),
    ],
    build: {
      outDir: "build",
      emptyOutDir: false,
      target: "esnext",
      minify: !process.env.VITE_DISABLE_MINIFY,
      lib: {
        entry: path.resolve(
          process.cwd(),
          "src/features/apiClient/helpers/modules/scriptsV2/worker/sandbox/sandboxRuntime.ts"
        ),
        formats: ["iife"],
        name: "RQScriptSandboxRuntime",
        fileName: () => "sandbox.bundle.js",
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  };
});
