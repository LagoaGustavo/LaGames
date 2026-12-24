// Envia TODA palavra reconhecida que cabe em cada roda usada, em cada grafia, e exige que o jogo a aceite; as caladas têm de continuar caladas.
import { readFileSync } from 'node:fs'
import { chave, rodas } from './gerador.mjs'
const ler = (n) => readFileSync(new URL(`privado/${n}`, import.meta.url), 'utf8')
const tabela = JSON.parse(ler('rodas.json')), usadas = rodas(ler('grade-final.txt').trim().split('\n')).filter((r) => tabela[r.letras])
const conta = (k) => { const c = new Uint8Array(26); for (const l of k) c[l.charCodeAt(0) - 97]++; return c }
const lista = ler('vale-final.txt').trim().split('\n').map((v) => ({ calada: v[0] === '~', grafias: v.replace('~', '').split(' ').map(chave) }))
const contas = lista.map((e) => conta(e.grafias[0])), procura = new Map(lista.map((e) => [e.grafias[0], e]))
let envios = 0, recusadas = 0, falaram = 0, daGrade = 0, semLista = 0
for (const r of usadas) {
  const c = conta(r.letras)
  lista.forEach((e, i) => { for (let j = 0; j < 26; j++) if (contas[i][j] > c[j]) return; for (const g of e.grafias) { envios++; const a = procura.get(g); if (!a) recusadas++; else if (a.calada !== e.calada) falaram++ } })
  for (const p of r.palavras) { daGrade++; if (!procura.has(chave(p))) semLista++ }
}
console.log(`${usadas.length} rodas. ${envios} envios de palavras reconhecidas: ${recusadas} recusadas, ${falaram} caladas que falariam. ${daGrade} palavras de grade: ${semLista} fora da lista de reconhecidas`)
if (recusadas || falaram || semLista) process.exitCode = 1
