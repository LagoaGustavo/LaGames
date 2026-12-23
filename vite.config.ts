import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const COR_DE_FUNDO = '#14121f';

/**
 * Versão mostrada no rodapé do catálogo: "v0.1.4 · d86d795".
 *   0.1      → do package.json (muda à mão, por exemplo a cada fase)
 *   4        → número de commits (cresce sozinho)
 *   d86d795  → o commit exato; um "+" indica mudanças ainda não commitadas
 */
function versao(): string {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  const [maior, menor] = version.split('.');
  const git = (comando: string) => execSync(`git ${comando}`, { encoding: 'utf8' }).trim();
  try {
    const sujo = git('status --porcelain') !== '' ? '+' : '';
    return `v${maior}.${menor}.${git('rev-list --count HEAD')}${sujo} · ${git('rev-parse --short HEAD')}`;
  } catch {
    return `v${version}`; // sem git (ex.: build fora do repositório)
  }
}

/**
 * O endereço do repositório, para os créditos de quem precisa apontar para ele (a licença das palavras do
 * Letras). Vem do git: não fica escrito no código, e quem monta uma cópia aponta para a dele. Só o
 * endereço passa: um remoto com usuário e senha não vaza para o app.
 */
function repositorio(): string {
  try {
    const remoto = execSync('git remote get-url origin', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const [, caminho] = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(remoto) ?? [];
    return caminho ? `https://github.com/${caminho}` : '';
  } catch {
    return ''; // sem git, ou sem remoto
  }
}

export default defineConfig({
  define: {
    __VERSAO__: JSON.stringify(versao()),
    __REPOSITORIO__: JSON.stringify(repositorio()),
  },
  server: {
    // Em `npm run dev`, a API (e o WebSocket das salas) vem do Worker local: `npm run dev:worker`.
    proxy: { '/api': { target: 'http://localhost:8787', ws: true } },
  },
  plugins: [
    react(),
    VitePWA({
      // Versão nova publicada → o service worker novo assume e o app recarrega,
      // nunca no meio de um jogo (ver src/core/atualizacao.ts).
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
        // Além de js, css e html: as fontes e os SVGs dos jogos (o padrão não inclui),
        // para o jogo funcionar offline com a sua identidade.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // /api/* é o servidor (salas online): nunca responder do cache offline.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
});
