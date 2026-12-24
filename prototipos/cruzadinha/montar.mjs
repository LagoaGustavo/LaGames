// As palavras embutidas vêm do VERO: telas.html só pode ser publicada com o aviso de licença que vai no topo dela.
// Monta telas.html: a página com o gesto, a fonte e 4 fases de exemplo dentro. Uso: node montar.mjs <pasta node_modules>
import { readFileSync, writeFileSync } from 'node:fs'
import { CAIXA, chave, dispor, gerar, rodas } from './gerador.mjs'
import { conferir } from './conferir.mjs'
const ler = (n) => readFileSync(new URL(n, import.meta.url), 'utf8')
const grade = ler('privado/grade-final.txt').split('\n'), vale = ler('privado/vale-final.txt').split('\n')
const R = rodas(grade)
const fases = [['montar', 7, 11], ['coracao', 9, 3], ['prato', 4, 5], ['tesoura', 12, 3]].map(([base, n, s]) => {
  const letras = [...base].sort().join(''), roda = R.find((r) => r.letras === letras)
  const f = gerar(roda, n, s), erros = conferir(f, CAIXA)
  if (erros.length) throw new Error(erros.join())
  const cabe = (k) => { let r = letras; return [...k].every((l) => r.includes(l) && ((r = r.replace(l, '')), true)) }
  return { ...f, ordem: dispor(letras, roda.palavras.map(chave), s), extras: vale.filter((v) => cabe(chave(v.replace('~', '').split(' ')[0])) && !f.palavras.some((w) => chave(w.p) === chave(v.split(' ')[0]))) }
})
for (const f of fases) console.log(f.colunas, '×', f.linhas, f.palavras.map((w) => w.p).join(' '), '· extras', f.extras.length)
const fonte = readFileSync(`${process.argv[2]}/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2`).toString('base64')
writeFileSync(new URL('telas.html', import.meta.url), ler('pagina.html').replace('<html', () => '<!-- Palavras derivadas do VERO 3.2, Copyright (C) 2006-2013 Raimundo Santos Moura e colaboradores, LGPL 3 e MPL 2.0, sem garantia. Modificada em 23/12/2026: expandida, filtrada e reduzida a 4 rodas. A licença vale só para a lista FASES, abaixo. Textos: ferramentas/palavra/CREDITOS.md -->\n<html').replace('/*FONTE*/', () => fonte).replace('/*GESTO*/', () => ler('gesto.mjs').replace(/^export /gm, '')).replace('/*FASES*/', () => JSON.stringify(fases)))
