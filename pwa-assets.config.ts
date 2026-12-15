import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Gera os ícones do PWA a partir de public/icone.svg. Rode `npm run icones`
// sempre que o ícone mudar; os PNGs gerados ficam versionados em public/.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: minimal2023Preset,
  images: ['public/icone.svg'],
});
