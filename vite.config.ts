import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const COR_DE_FUNDO = '#14121f';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Versão nova publicada → o app se atualiza sozinho na próxima abertura.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icone.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'LaGames',
        short_name: 'LaGames',
        description: 'Seus jogos favoritos num lugar só: num celular ou em vários.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: COR_DE_FUNDO,
        background_color: COR_DE_FUNDO,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // /api/* é o servidor (salas online): nunca responder do cache offline.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
});
