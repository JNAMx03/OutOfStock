// /// <reference types="vitest" />

// import legacy from '@vitejs/plugin-legacy'
// import vue from '@vitejs/plugin-vue'
// import path from 'path'
// import { defineConfig } from 'vite'

// // https://vitejs.dev/config/
// export default defineConfig({
//   plugins: [
//     vue(),
//     legacy()
//   ],
//   resolve: {
//     alias: {
//       '@': path.resolve(__dirname, './src'),
//     },
//   },
//   test: {
//     globals: true,
//     environment: 'jsdom'
//   }
// })

// vite.config.ts
// ⚡ CONFIGURACIÓN DE VITE - Optimizado para producción

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => ({
  // ============================================
  // LOGS EN PRODUCCIÓN
  // Al hacer build se eliminan console.log / info / debug (mensajes de
  // depuración) y los `debugger`. Se CONSERVAN console.warn y console.error
  // para poder diagnosticar fallas reales en el celular.
  // En `npm run dev` no se elimina nada.
  // ============================================
  esbuild: command === 'build'
    ? { pure: ['console.log', 'console.info', 'console.debug'], drop: ['debugger'] }
    : {},

  plugins: [
    vue(),
    VitePWA({
      // 'autoUpdate': el SW se actualiza automáticamente
      registerType: 'autoUpdate',

      // Archivos que se incluyen en el SW
      includeAssets: ['favicon.png'],

      // Metadatos de la app (para instalar como PWA)
      manifest: {
        name: 'OutOfStock',
        short_name: 'OutOfStock',
        description: 'Inventario, ventas, fiados y caja para tu negocio',
        theme_color: '#3880ff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },

      // Configuración del Service Worker (Workbox)
      workbox: {
        // Cachear estos tipos de archivos automáticamente
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],

        // Estrategia para la navegación:
        // NetworkFirst = intenta red primero, cae al caché si no hay internet
        navigationPreload: true,

        runtimeCaching: [
          {
            // Cachear assets estáticos (JS, CSS, imágenes)
            urlPattern: /^https:\/\/.*\.(js|css|png|jpg|svg|woff2)$/,
            handler: 'CacheFirst',  // Primero el caché, luego la red
            options: {
              cacheName: 'static-assets',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 días
              },
            },
          },
          {
            // Cachear llamadas a la API de AWS
            urlPattern: /^https:\/\/.*\.amazonaws\.com\/.*/,
            handler: 'NetworkFirst', // Red primero, caché como backup
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5, // 5 minutos
              },
              networkTimeoutSeconds: 10, // Si la red tarda >10s, usar caché
            },
          },
        ],
      },
    }),

  ],

  resolve: {
    alias: {
      // El alias @ ya existe, lo mantenemos
      '@': path.resolve(__dirname, './src'),
    },
  },

  build: {
    // ============================================
    // CHUNKING MANUAL (solo librerías)
    // Agrupa las librerías de node_modules en archivos con nombre fijo
    // para que el navegador las guarde en caché entre versiones.
    // El código propio (src/) NO se agrupa aquí: así cada página que el
    // router carga con import() queda en su propio archivo y solo se
    // descarga cuando el usuario entra a ella.
    // Ojo: antes la regla era id.includes('vue'), que también atrapaba
    // todas las páginas .vue y las metía en un solo archivo de 1,4 MB.
    // Mediciones: docs/BITACORA.md (Paso 0.9).
    // ============================================
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          // Código propio: división automática por ruta
          if (!id.includes('/node_modules/')) return undefined;

          // Ionic (componentes) e íconos
          if (/\/node_modules\/(@ionic|ionicons)\//.test(id)) return 'ionic';
          // Núcleo de Vue, router y Pinia
          if (/\/node_modules\/(vue|@vue|vue-router|pinia)\//.test(id)) return 'vue-core';
          // Gráficas: solo las usa la pestaña Finanzas
          if (/\/node_modules\/(chart\.js|vue-chartjs|@kurkle)\//.test(id)) return 'charts';
          // AWS Amplify (se retira en la Fase 1)
          if (/\/node_modules\/(aws-amplify|@aws-amplify|@aws-sdk|@aws-crypto|@smithy)\//.test(id)) return 'aws';
          // Utilidades de fecha
          if (id.includes('/node_modules/date-fns/')) return 'date-utils';

          // Otras librerías: división automática
          return undefined;
        },
      },
    },

    // ============================================
    // LÍMITE DE ADVERTENCIA DE CHUNK
    // Por defecto Vite avisa en 500kb, lo subimos
    // a 1000kb ya que Ionic es grande
    // ============================================
    chunkSizeWarningLimit: 1000,

    // ============================================
    // MINIFICACIÓN
    // 'terser' es más agresivo que 'esbuild'
    // pero requiere: npm install terser -D
    // Si prefieres rápido, usa 'esbuild' (por defecto)
    // ============================================
    minify: 'esbuild',

    // ============================================
    // SOURCEMAPS EN PRODUCCIÓN
    // false = no genera sourcemaps (menor tamaño)
    // true  = útil para debugging en producción
    // ============================================
    sourcemap: false,

    // ============================================
    // TARGET DEL BUILD
    // Browsers modernos que soportan ES modules
    // ============================================
    target: 'es2015',
  },

  // ============================================
  // OPTIMIZACIÓN DEL SERVIDOR DE DESARROLLO
  // ============================================
  optimizeDeps: {
    // Pre-bundle estas dependencias para que
    // el servidor de desarrollo arranque más rápido
    include: [
      'vue',
      'pinia',
      '@ionic/vue',
      'chart.js',
    ],
  },

  // ============================================
  // CONFIGURACIÓN DEL SERVIDOR DE DESARROLLO
  // ============================================
  server: {
    port: 5173,
    host: true, // Permite acceso desde la red local (ej: pruebas en celular)
  },
}));