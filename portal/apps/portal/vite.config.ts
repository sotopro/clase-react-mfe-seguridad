import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'portal',
      filename: 'remoteEntry.js',
      // Sin remotos fijos: se registran al arrancar con /remotos.json (ver src/remotos/registro.ts).
      // Así el mismo build sirve para dev, qas y prod.
      remotes: {},
      shared: {
        react: { singleton: true, requiredVersion: '^19.3.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.3.0' },
      },
      hostInitInjectLocation: 'entry', // sin script en index.html: compatible con una CSP estricta
      dts: false, // los tipos vienen de @portal/contratos
    }),
  ],
  build: { target: 'esnext', modulePreload: { polyfill: false } },
})
