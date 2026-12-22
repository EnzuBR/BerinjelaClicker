import { defineConfig } from 'vitest/config'

export default defineConfig({
  // o jogo mora em https://enzubr.github.io/BerinjelaClicker/
  base: '/BerinjelaClicker/',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  build: { target: 'es2022', assetsInlineLimit: 2048 },
  // os testes de ritmo jogam campanhas inteiras, e a máquina que publica é bem mais lenta que um PC
  test: { include: ['testes/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
})
