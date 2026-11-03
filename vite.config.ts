import { defineConfig } from 'vite-plus';

export default defineConfig({
  build: {
    outDir: 'dist/webview',
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: true,
    minify: true,
    rollupOptions: {
      input: {
        main: 'src/webview/main.ts',
      },
      output: {
        format: 'es',
        entryFileNames: 'main.js',
        chunkFileNames: '[name].js',
        assetFileNames: 'main.[ext]',
      },
    },
  },
  pack: {
    entry: ['src/extension.ts'],
    outDir: 'dist/extension',
    format: ['cjs'],
    platform: 'node',
    target: 'node20',
    deps: {
      neverBundle: ['vscode'],
      alwaysBundle: [/^jsonc-parser(?:\/|$)/, /^semver(?:\/|$)/],
      onlyBundle: ['jsonc-parser', 'semver'],
    },
    dts: false,
    sourcemap: true,
    minify: false,
    clean: true,
  },
  fmt: {
    singleQuote: true,
    semi: true,
    printWidth: 100,
    ignorePatterns: ['dist/**', 'node_modules/**', 'pnpm-lock.yaml'],
  },
  lint: {
    ignorePatterns: ['dist/**', 'node_modules/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    restoreMocks: true,
  },
});
