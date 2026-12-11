import { defineConfig } from 'vitest/config';

// base relativa para que funcione en GitHub Pages (https://usuario.github.io/sgli-logistica/)
export default defineConfig({
  base: './',
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/dominio/**', 'src/servicios/**', 'src/infraestructura/**'],
      reporter: ['text', 'html'],
      thresholds: { lines: 80, functions: 80, branches: 75, statements: 80 },
    },
  },
});
