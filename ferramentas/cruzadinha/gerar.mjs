// Gera as listas da Ciranda: as que o jogo PEDE na grade (com as rodas) e as que ele RECONHECE como extra.
//
//   node ferramentas/cruzadinha/gerar.mjs <pasta das fontes> [--refazer-versao]
//
// As fontes (VERO e FrequencyWords) não ficam no repositório; ver CREDITOS.md. A contagem de uso só é lida
// aqui, no computador: nenhum número e nenhuma ordem de uso sai para os arquivos do jogo.
//
// A versão 1 das palavras pedidas é CONGELADA: ela decide o desafio de cada dia. Depois de publicada, mude
// só o que é reconhecido; palavra pedida nova é versão nova (docs/jogos/cruzadinha-design.md, 9.2).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { expandir, lerRaizes, lerRegras } from '../palavra/hunspell.mjs'

const VERSAO = 1
const MIN = 3
const MAX = 7
const fontes = process.argv[2]
if (!fontes) throw new Error('Falta a pasta das fontes')
const aqui = (n) => fileURLToPath(new URL(n, import.meta.url))
const fonte = (n) => readFileSync(join(fontes, n), 'utf8')
const linhas = (n) =>
  readFileSync(aqui(n), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
const itens = (n) => linhas(n).flatMap((l) => l.split(/\s+/))

// O motor do jogo, o mesmo que vai para o celular: a tabela de rodas sai dele.
mkdirSync(aqui('privado/'), { recursive: true })
await build({
  stdin: { contents: "export * from './letras'; export * from './acervo'; export * from './gerador'", resolveDir: aqui('../../src/games/cruzadinha/motor'), loader: 'ts' },
  bundle: true, format: 'esm', outfile: aqui('privado/motor.mjs'), logLevel: 'error',
})
const { chave, cabe, maisPalavras } = await import(`./privado/motor.mjs?${Date.now()}`)
/** Até quantas palavras cada roda aguenta, com 3 sementes. Dividido entre os núcleos do computador. */
async function medirRodas(acervo, letras) {
  const partes = Math.max(1, Math.min(8, availableParallelism() - 2))
  const saidas = await Promise.all(Array.from({ length: partes }, (_, i) => new Promise((ok, erro) => {
    const w = new Worker(new URL('medir-rodas.mjs', import.meta.url), { workerData: { acervo, letras: letras.filter((_, j) => j % partes === i) } })
    w.once('message', ok).once('error', erro)
  })))
  const max = new Map(saidas.flat())
  return new Map(letras.filter((l) => max.get(l)).map((l) => [l, max.get(l)]))
}
const alfabetica = (a, b) => (chave(a) < chave(b) ? -1 : chave(a) > chave(b) ? 1 : a < b ? -1 : 1)

// ---- quanto cada palavra é usada (por milhão de palavras de legenda)
const usos = new Map()
let total = 0
for (const l of fonte('frequencia/pt_br_full.txt').split('\n')) {
  const c = l.lastIndexOf(' ')
  if (c < 0) continue
  const n = Number(l.slice(c + 1)), p = l.slice(0, c).normalize('NFC')
  total += n
  if (p.length >= MIN && p.length <= MAX) usos.set(p, (usos.get(p) ?? 0) + n)
}
const uso = (p) => ((usos.get(p) ?? 0) / total) * 1e6

// ---- o VERO expandido: toda forma de 3 a 7 letras, sem nome próprio, sigla nem pedaço que só existe com hífen
const regras = lerRegras(fonte('vero/pt_BR.aff'))
const { FORBIDDENWORD, WARN } = regras.especiais
const soComHifen = (raiz, { suf, tira, poe }) => {
  if (!/^[a-z]$/.test(suf)) return false
  if (poe.endsWith('mo')) return true
  if (tira === 'or' && poe === 'ô') return true
  if (tira === 'ar' && poe === 'á') return !/^(est|d)ar$/.test(raiz)
  if (tira === 'er' && poe === 'ê') return !/(^|[^a])(ler|crer|ver)$/.test(raiz) || suf === 'a'
  return tira === 'ir' && poe === 'í'
}
const grafias = new Map() // chave → [{ p, propria }]
for (const r of lerRaizes(fonte('vero/pt_BR.dic'))) {
  if (r.marcas.includes(FORBIDDENWORD) || r.marcas.includes(WARN)) continue
  for (let t = MIN; t <= MAX; t++)
    for (const x of expandir(r, regras, t)) {
      const p = x.forma
      if (!/^[a-záâãéêíóôõúç]+$/.test(p) || soComHifen(r.raiz, x) || /ôa$|.pôr$/.test(p) || !/[aeiouáâãéêíóôõú]/.test(p)) continue
      const k = chave(p), propria = !x.suf && !x.pre
      if (!grafias.has(k)) grafias.set(k, new Map())
      const g = grafias.get(k)
      g.set(p, g.get(p) || propria)
    }
}
for (const p of itens('criterios/acrescentadas.txt'))
  if (p.length >= MIN && p.length <= MAX && !grafias.has(chave(p))) grafias.set(chave(p), new Map([[p, true]]))

// ---- o que é calado, e o que não pode nem caber numa roda
const casa = (lista) => {
  const inteiras = new Set(lista.filter((x) => !x.endsWith('*'))), comecos = lista.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1))
  return (p) => inteiras.has(p) || inteiras.has(chave(p)) || comecos.some((c) => p.startsWith(c) || chave(p).startsWith(c))
}
const regrasCaladas = itens('criterios/caladas.txt')
const nunca = new Set(regrasCaladas.filter((x) => x.startsWith('=')).map((x) => x.slice(1)))
const eCalada = casa(regrasCaladas.filter((x) => !x.startsWith('=')))
const calada = (p) => !nunca.has(p) && eCalada(p)
const proibida = casa([...itens('../palavra/criterios/bloqueadas.txt'), ...itens('criterios/proibidas.txt')])
const formasProibidas = [...grafias.values()].flatMap((g) => [...g.keys()]).filter(proibida)
for (const k of [...grafias.keys()]) for (const p of [...grafias.get(k).keys()]) if (proibida(p)) grafias.get(k).delete(p)
for (const [k, g] of grafias) if (!g.size) grafias.delete(k)
const semRoda = [...itens('../palavra/criterios/bloqueadas.txt'), ...formasProibidas].map(chave)

// ---- as pedidas: uma grafia por combinação de letras, a mais usada
const pedida = new Map()
const conflito = itens('criterios/aprovadas.txt').filter((p) => calada(p) || proibida(p))
if (conflito.length) throw new Error(`Aprovadas e caladas ao mesmo tempo: ${conflito.join(' ')}`)
for (const p of itens('criterios/aprovadas.txt')) {
  const outra = pedida.get(chave(p))
  if (!outra || uso(p) > uso(outra)) pedida.set(chave(p), p)
}

// ---- as rodas: toda combinação de letras de uma palavra pedida de 5 a 7, medida com o gerador de verdade
const avisoDe = (oque) => `// ATENÇÃO: este arquivo não segue a licença do resto do LaGames.
// Lista derivada do VERO, Verificador Ortográfico Livre, versão 3.2.
// Copyright (C) 2006 - 2013 por Raimundo Santos Moura <raimundo.smoura@gmail.com> e colaboradores.
// MODIFICADA em 23/12/2026 para o LaGames: expandida, filtrada de 3 a 7 letras e ${oque}.
//
// Pode ser redistribuída e modificada nos termos da GNU Lesser General Public License versão 3 e da
// Mozilla Public License. SEM NENHUMA GARANTIA. O programa que a gerou, os créditos e os textos
// completos das licenças estão em ferramentas/cruzadinha/ (CREDITOS.md).
//
// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of
// the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
//
// GERADO por ferramentas/cruzadinha/gerar.mjs. Não edite à mão: mude os critérios e gere de novo.
`
const emLinhas = (lista) => {
  const saida = []
  let l = ''
  for (const p of lista) {
    if (l && l.length + p.length > 116) { saida.push(l); l = p } else l = l ? `${l} ${p}` : p
  }
  return [...saida, l].join('\n')
}
const dados = (n) => aqui(`../../src/games/cruzadinha/dados/${n}`)
// As escritas por inteiro em caladas.txt valem existam ou não no dicionário (NEGONA não existe no VERO).
const foraDoDicionario = regrasCaladas.filter((x) => /^\p{Ll}+$/u.test(x) && x.length >= MIN && x.length <= MAX && !grafias.has(chave(x)))
const todasCaladas = [...new Set([...[...grafias.values()].flatMap((g) => [...g.keys()].filter(calada)), ...foraDoDicionario])]
let pedidas = [...pedida.values()].sort(alfabetica)
let rodas
const arquivoDaVersao = dados(`pedidas-v${VERSAO}.ts`)
if (existsSync(arquivoDaVersao) && !process.argv.includes('--refazer-versao')) {
  const texto = readFileSync(arquivoDaVersao, 'utf8'), bloco = (n) => texto.match(new RegExp(`${n}: \`([^\`]*)\``))[1].trim().split(/\s+/)
  pedidas = bloco('pedidas')
  rodas = bloco('rodas')
  console.log(`Versão ${VERSAO} congelada: mantida como está.`)
} else {
  let letras = [...new Set(pedidas.filter((p) => p.length >= 5).map((p) => [...chave(p)].sort((a, b) => (a < b ? -1 : 1)).join('')))].sort((a, b) => (a < b ? -1 : 1))
  const antes = letras.length
  letras = letras.filter((l) => !semRoda.some((k) => cabe(k, l)))
  console.log(`Rodas possíveis ${antes}; tiradas por formarem insulto ou palavra proibida ${antes - letras.length}`)
  // O peso de uma palavra é em quantas rodas ela cabe, e tirar uma roda muda os pesos: repete até assentar.
  let max = new Map(letras.map((l) => [l, 12]))
  for (let vez = 1; ; vez++) {
    const dadosDela = { versao: VERSAO, pedidas: pedidas.join(' '), rodas: [...max].map(([l, m]) => l + m).join(' '), caladas: todasCaladas.join(' ') }
    const novo = await medirRodas(dadosDela, [...max.keys()])
    const nasRodas = pedidas.filter((p) => [...novo.keys()].some((l) => cabe(chave(p), l)))
    const assentou = novo.size === max.size && nasRodas.length === pedidas.length
    max = novo
    pedidas = nasRodas
    if (assentou) { console.log(`Assentou em ${vez} voltas`); break }
  }
  rodas = [...max].map(([l, m]) => l + m)
  const caladasNasRodas = [...new Set([...todasCaladas, ...itens('criterios/sem-ler-em-volta.txt')])].filter((p) => [...max.keys()].some((l) => cabe(chave(p), l))).sort(alfabetica)
  writeFileSync(arquivoDaVersao, `${avisoDe('escolhida palavra por palavra')}
import type { DadosDoAcervo } from '../motor/acervo';

/**
 * Versão ${VERSAO}, CONGELADA: ela decide o desafio de cada dia, então nunca muda depois de publicada.
 * Palavras em ordem alfabética; rodas com as letras e até quantas palavras aguentam; e as caladas (mais
 * BURRA e BURRO, que valem), que a ordem das letras no círculo nunca deixa ler em volta.
 */
export const VERSAO_${VERSAO}: DadosDoAcervo = {
  versao: ${VERSAO},
  pedidas: \`
${emLinhas(pedidas)}\`,
  rodas: \`
${emLinhas(rodas)}\`,
  caladas: \`
${emLinhas(caladasNasRodas)}\`,
};
`)
}
const letrasUsadas = rodas.map((r) => r.replace(/\d+$/, ''))

// ---- as reconhecidas: tudo o que cabe numa roda usada. As duas grafias valem; a segunda só aparece se for conhecida.
const conhecida = (p, k, principal) => (p === k ? uso(p) >= 2 && uso(p) > 0.06 * uso(principal) : uso(p) >= 0.5 && uso(p) > 0.002 * uso(principal))
const semSegunda = new Set(itens('criterios/sem-segunda.txt'))
const pedidaPor = new Map(pedidas.map((p) => [chave(p), p]))
const bits = (k) => { const c = new Uint8Array(26); for (const l of k) c[l.charCodeAt(0) - 97]++; return c }
const contas = letrasUsadas.map((l) => ({ n: l.length, c: bits(l) }))
const cabeEmAlguma = (k) => { const c = bits(k); return contas.some((r) => k.length <= r.n && c.every((x, i) => x <= r.c[i])) }
const reconhecidas = []
let duplas = []
for (const [k, g] of grafias) {
  if (!cabeEmAlguma(k)) continue
  const falam = [...g.keys()].filter((p) => !calada(p)).sort((a, b) => uso(b) - uso(a) || Number(g.get(b)) - Number(g.get(a)) || alfabetica(a, b))
  if (!falam.length) { reconhecidas.push(`~${k}`); continue }
  // A listada em sem-segunda.txt também não é a principal, se houver outra: TARÔ, não TARO.
  const principal = pedidaPor.get(k) ?? falam.find((p) => !semSegunda.has(p)) ?? falam[0]
  const segunda = falam.find((p) => p !== principal && !semSegunda.has(p) && conhecida(p, k, principal))
  const mostra = segunda ? [principal, segunda].sort(alfabetica) : [principal]
  if (segunda) duplas.push(mostra.join('/'))
  reconhecidas.push(mostra.join('/'))
}
for (const k of new Set(foraDoDicionario.map(chave))) if (cabeEmAlguma(k)) reconhecidas.push(`~${k}`)
for (const k of pedidaPor.keys()) if (!grafias.has(k)) throw new Error(`Pedida fora do dicionário: ${k}`)
const semTil = (s) => s.replace('~', '').split('/')[0]
reconhecidas.sort((a, b) => alfabetica(semTil(a), semTil(b)))
writeFileSync(dados('reconhecidas.ts'), `${avisoDe('reagrupada')}
/**
 * ${reconhecidas.length} palavras reconhecidas, em ordem alfabética. "avó/avô": as duas grafias valem e aparecem.
 * "~": reconhecida em silêncio, sem som, sem recado e sem contar.
 */
export const RECONHECIDAS = \`
${emLinhas(reconhecidas)}\`;
`)

// ---- para as leituras e as medidas, só no computador
writeFileSync(aqui('privado/duplas.txt'), emLinhas(duplas.sort((a, b) => alfabetica(a.split('/')[0], b.split('/')[0]))))
const paraLer = reconhecidas.filter((r) => r[0] !== '~' && !pedidaPor.has(chave(r.split('/')[0])))
const LOTES = 5
for (let i = 0; i < LOTES; i++) writeFileSync(aqui(`privado/ler-${i + 1}.txt`), emLinhas(paraLer.filter((_, j) => Math.floor((j * LOTES) / paraLer.length) === i)))
const porTamanho = (l) => [3, 4, 5, 6, 7].map((t) => `${t}: ${l.filter((x) => x.length === t).length}`).join(' · ')
console.log(`Pedidas ${pedidas.length} (${porTamanho(pedidas)})`)
for (const n of [5, 6, 7]) console.log(`Rodas de ${n} letras: ` + [3, 4, 6, 8, 12].filter((q) => q <= maisPalavras(n)).map((q) => `${q} palavras ${rodas.filter((r) => r.replace(/\d+/, '').length === n && Number(r.replace(/\D+/, '')) >= q).length}`).join(' · '))
const caladas = reconhecidas.filter((r) => r[0] === '~').length
const peso = (t) => `${(Buffer.byteLength(t) / 1024).toFixed(0)} KB (${(gzipSync(t).length / 1024).toFixed(0)} com gzip)`
console.log(`Reconhecidas ${reconhecidas.length}, ${caladas} caladas, ${duplas.length} com duas grafias à vista. ${peso(readFileSync(dados('reconhecidas.ts')))}`)
