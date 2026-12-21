// vitest.config.ts
// Configuración de las pruebas unitarias (Vitest).
// Está separada de vite.config.ts para que las pruebas no carguen
// el plugin de PWA ni las opciones de build de producción.

import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import path from 'path';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    // jsdom simula un navegador (window, document, localStorage)
    // para poder probar componentes y stores que los usan
    environment: 'jsdom',
    include: ['tests/unit/**/*.spec.ts'],
  },
});
