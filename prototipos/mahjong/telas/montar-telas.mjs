/** Junta as telas do design num arquivo só, que abre com dois cliques: node telas/montar-telas.mjs <pasta do node_modules> */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const aqui = fileURLToPath(new URL('.', import.meta.url)), raiz = join(aqui, '..');
const pacotes = process.argv[2];
if (!pacotes) throw new Error('uso: node telas/montar-telas.mjs <pasta do node_modules>');
const { build } = createRequire(join(pacotes, 'x.js'))('esbuild');

// Os desenhos vêm de três arquivos; o que ainda não existir fica de fora.
const partes = ['cordel', 'cordel-a', 'cordel-b'].filter((n) => existsSync(join(raiz, 'identidades', `${n}.mjs`)));
const desenhos = {
  name: 'desenhos',
  setup(b) {
    b.onResolve({ filter: /^desenhos$/ }, () => ({ path: 'desenhos', namespace: 'junta' }));
    b.onLoad({ filter: /.*/, namespace: 'junta' }, () => ({
      resolveDir: join(raiz, 'identidades'),
      contents: `${partes.map((n, i) => `import * as p${i} from './${n}.mjs';`).join('\n')}
        export const desenhos = [${partes.map((_, i) => `p${i}`).join(',')}].flatMap((m) => Object.values(m).find((v) => Array.isArray(v) && v[0]?.svg) ?? []);
        export const temas = p0.temas;`,
    }));
  },
};
const js = (await build({ entryPoints: [join(aqui, 'jogo.mjs')], bundle: true, write: false, format: 'iife', minify: true, target: 'es2022', plugins: [desenhos] })).outputFiles[0].text;
const letra = readFileSync(join(pacotes, '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2')).toString('base64');
const css = (await build({ stdin: { contents: readFileSync(join(aqui, 'jogo.css'), 'utf8'), loader: 'css' }, write: false, minify: true })).outputFiles[0].text;
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Mahjong: as telas</title>
<style>/* Nunito, de Vernon Adams e outros, licença OFL 1.1 (openfontlicense.org) */@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${letra}) format('woff2');font-weight:200 1000;font-display:block}${css}</style></head><body><div id="app"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`;
writeFileSync(join(raiz, 'mahjong-telas.html'), html);
const ids = [];
for (const n of partes) {
  const m = await import(`../identidades/${n}.mjs`);
  ids.push(...(Object.values(m).find((v) => Array.isArray(v) && v[0]?.svg) ?? []).map((d) => d.id));
}
console.log(`${Math.round(html.length / 1024)} KB; ${ids.length} desenhos (${partes.join(', ')}), ${new Set(ids).size} ids diferentes`);
