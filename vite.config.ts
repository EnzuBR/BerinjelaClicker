import { defineConfig } from 'vitest/config'

export default defineConfig({
  // o jogo mora em https://enzubr.github.io/BerinjelaClicker/
  base: '/BerinjelaClicker/',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { target: 'es2022', assetsInlineLimit: 2048 },
  test: { include: ['testes/**/*.test.ts'], environment: 'node' },
})
