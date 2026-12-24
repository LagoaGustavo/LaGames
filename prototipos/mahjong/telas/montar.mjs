/** Junta tudo num arquivo só, que abre com dois cliques: node telas/montar.mjs <pasta do node_modules> */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const aqui = fileURLToPath(new URL('.', import.meta.url));
const { buildSync } = createRequire(join(process.argv[2], 'x.js'))('esbuild');
const js = buildSync({ entryPoints: [join(aqui, 'app.mjs')], bundle: true, write: false, format: 'iife', minify: true, target: 'es2022' }).outputFiles[0].text;
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mahjong: amostra do estudo</title><style>${readFileSync(join(aqui, 'estilo.css'), 'utf8')}</style></head><body><div id="app"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`;
writeFileSync(join(aqui, '..', 'mahjong-amostra.html'), html);
console.log(Math.round(html.length / 1024), 'KB');
