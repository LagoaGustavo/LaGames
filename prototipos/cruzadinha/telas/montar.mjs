// Monta ../ciranda-telas.html: o jogo inteiro em miniatura, com o gerador, o gesto e a fonte dentro. Uso: node montar.mjs <pasta node_modules>
// Leva um pedaço das listas (as palavras de 90 rodas): por isso o aviso de licença no bloco delas.
import { readFileSync, writeFileSync } from 'node:fs'
import { chave, rodas, sorteio } from '../gerador.mjs'
import { CORES } from './cores.mjs'
const ler = (n) => readFileSync(new URL(n, import.meta.url), 'utf8')
const grade = ler('../privado/grade-final.txt').trim().split('\n'), vale = ler('../privado/vale-final.txt').trim().split('\n')
const cabe = (k, letras) => { let r = letras; return [...k].every((l) => r.includes(l) && ((r = r.replace(l, '')), true)) }
const todas = rodas(grade), r = sorteio(20261223)
const escolhidas = [[5, 9, 24], [6, 13, 33], [7, 13, 33]].flatMap(([n, min, q]) => { const boas = todas.filter((x) => x.letras.length === n && x.palavras.length >= min); console.log(n, 'letras:', boas.length, 'rodas com', min, 'palavras ou mais'); return r.embaralha(boas).slice(0, q) })
const letras = escolhidas.map((x) => x.letras), usa = (p) => letras.some((l) => cabe(chave(p.replace('~', '').split(' ')[0]), l))
const G = grade.filter(usa), V = vale.filter(usa)
const fonte = readFileSync(`${process.argv[2]}/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2`).toString('base64')
const cores = Object.entries(CORES).map(([n, [c, e]]) => `--${n}: light-dark(${c}, ${e})`).join('; ')
const nu = (f) => ler(f).replace(/^export /gm, ''), junta = (m, a, b) => m.replace(a, () => b)
const css = junta(junta(ler('estilo.css'), '/*FONTE*/', fonte), '/*CORES*/', cores)
const html = `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ciranda: protótipo</title>
<style>${css}</style>
<main id="tela"></main>
<div class="so-voz" id="voz" role="status"></div>
<div class="deitado">Vire o celular em pé para jogar</div>
<script>
/* SÓ ESTE BLOCO é a lista de palavras, derivada do VERO 3.2, Copyright (C) 2006-2013 Raimundo Santos Moura e colaboradores,
   LGPL 3 e MPL 2.0, sem garantia. Modificada em 23/12/2026: expandida, filtrada e reduzida às palavras de 90 rodas.
   Textos das licenças: ferramentas/palavra/CREDITOS.md. O resto da página não é derivado dela. */
const GRADE = ${JSON.stringify(G.join(' '))}.split(' '), VALE = ${JSON.stringify(V.join('|'))}.split('|'), RODAS = ${JSON.stringify(letras)}
</script>
<script type="module">
${nu('../gerador.mjs')}
${nu('../gesto.mjs')}
${ler('app.js')}
</script>
</html>`
writeFileSync(new URL('../ciranda-telas.html', import.meta.url), html); console.log(`${letras.length} rodas, ${G.length} palavras pedidas, ${V.length} reconhecidas, ${Math.round(html.length / 1024)} KB`)
