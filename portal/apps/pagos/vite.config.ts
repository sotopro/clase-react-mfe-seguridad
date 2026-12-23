import { federation } from '@module-federation/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

export default defineConfig(({ command }) => ({
  // URL absoluta y versionada: los chunks del remoto se piden a su CDN, no al host
  base: command === 'build' ? `http://localhost:5301/pagos/${pkg.version}/` : '/',
  plugins: [
    react(),
    federation({
      name: 'pagos',
      filename: 'remoteEntry.js',
      exposes: { './App': './src/App.tsx' },
      shared: {
        react: { singleton: true, requiredVersion: '^19.3.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.3.0' },
      },
      dts: false,
    }),
  ],
  server: { port: 5311 },
  build: { target: 'esnext', modulePreload: { polyfill: false } },
}))
