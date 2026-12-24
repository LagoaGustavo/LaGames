// Junta o que a conferência aprovou, tira o que as revisões reprovaram e fecha as listas. Mede as duas.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { chave, gerar, irmas, rodas } from './gerador.mjs'
const aqui = (n) => new URL(n, import.meta.url), ler = (n) => readFileSync(aqui(n), 'utf8')
const linhas = (n) => ler(n).split(/\r?\n/).filter((l) => l && !l.startsWith('#'))
const saem = new Set([1, 2].flatMap((i) => ler(`privado/conferir/reprovadas-${i}.txt`).split(/\r?\n/).flatMap((l) => l.slice(l.indexOf(':') + 1).trim().split(/\s+/))))
const nossas = { '-': [], '+': [], '~': [], '!': [] }
for (const l of linhas('criterios.txt')) nossas[l[0]].push(...l.slice(2).split(/\s+/))
nossas['-'].forEach((x) => saem.add(x))
const casa = (lista) => { const i = new Set(lista.filter((x) => !x.endsWith('*')).map((x) => x)), r = lista.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1)); return (p) => i.has(p) || r.some((x) => chave(p).startsWith(x)) }
const calada = casa(nossas['~']), proibida = casa(nossas['!'])

const uso = JSON.parse(ler('privado/uso.json')), porChave = new Map()
const lidas = [1, 2, 3, 4, 5].flatMap((i) => ler(`privado/conferir/aprovadas-${i}.txt`).split(/\s+/)).filter(Boolean)
for (const a of [...lidas, ...nossas['+']]) {
  if (saem.has(a) || calada(a)) continue
  const b = porChave.get(chave(a))
  if (!b || (uso[a] ?? 0) > (uso[b] ?? 0)) porChave.set(chave(a), a)
}
let grade = [...porChave.values()].sort((a, b) => (chave(a) < chave(b) ? -1 : 1))
// Rodas que formariam palavra que não queremos ver nem de longe (SUPORTE tem as letras de uma delas).
const grafias = ler('privado/grafias.txt').split('\n').map((l) => l.split(' '))
const cabe = (k, letras) => { let s = letras; for (const l of k) { if (!s.includes(l)) return false; s = s.replace(l, '') } return true }
const ruins = grafias.flat().filter(proibida).map(chave)
const t0 = performance.now(), todas = rodas(grade), ms = performance.now() - t0
const boas = todas.filter((r) => !ruins.some((k) => cabe(k, r.letras)))
const nasRodas = new Set(boas.flatMap((r) => r.palavras))
const tam = (l) => [3, 4, 5, 6, 7].map((t) => `${t}: ${l.filter((x) => x.length === t).length}`).join(' · ')
const lista = grade.length
grade = grade.filter((p) => nasRodas.has(p))
writeFileSync(aqui('privado/grade-final.txt'), grade.join('\n'))
console.log(`Lidas e aprovadas ${lidas.length}. Na lista ${lista}; cabem em alguma roda ${grade.length} (${tam(grade)})`)
console.log(`Rodas: ${todas.length}, montadas em ${ms.toFixed(0)} ms; tiradas por formar palavra proibida: ${todas.filter((r) => !boas.includes(r)).map((r) => r.palavras.find((p) => p.length === r.letras.length)).join(' ') || 'nenhuma'}`)

// Que medidas cada roda aguenta: gera de verdade, com 3 sementes. Vira tabela pronta no jogo.
const MEDIDAS = { 5: [3, 4, 5, 6, 7, 8], 6: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 7: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }
const tabela = {}
for (const r of boas) {
  let max = 0
  for (const q of MEDIDAS[r.letras.length]) { if ([1, 2, 3].every((s) => gerar(r, q, s * 7717))) max = q; else break }
  if (max) tabela[r.letras] = max
}
writeFileSync(aqui('privado/rodas.json'), JSON.stringify(tabela))
for (const n of [5, 6, 7]) console.log(`${n} letras: rodas que aguentam ` + MEDIDAS[n].map((q) => `${q} palavras: ${Object.entries(tabela).filter(([l, m]) => l.length === n && m >= q).length}`).join(' · '))
const pedidas = new Set(todas.filter((r) => (tabela[r.letras] ?? 0) >= { 5: 4, 6: 6, 7: 8 }[r.letras.length]).flatMap((r) => r.palavras))
console.log(`Palavras que aparecem nas medidas-padrão (5/4, 6/6, 7/8): ${pedidas.size}`)

// Reconhecidas: todas as grafias conhecidas; a calada some se houver outra (COCO, não COCÔ).
const bits = (k) => { const c = Array(26).fill(0); for (const l of k) c[l.charCodeAt(0) - 97]++; return c }
const mapa = new Map(grafias.map((g) => [chave(g[0]), g]))
let novas = 0
for (const p of linhas('acrescentadas.txt').join(' ').split(/\s+/)) if (!mapa.has(chave(p)) && p.length > 2 && p.length < 8) { mapa.set(chave(p), [p]); novas++ }
for (const p of grade) { const g = mapa.get(chave(p)) ?? []; mapa.set(chave(p), [p, ...g.filter((x) => x !== p)].slice(0, 2)) }
const rs = Object.keys(tabela).map((l) => ({ n: l.length, c: bits(l), t: 0 }))
const serve = []
for (const [k, g] of mapa) {
  if (g.some(proibida)) continue
  const c = bits(k); let ok = false
  for (const r of rs) if (k.length <= r.n && c.every((x, i) => x <= r.c[i])) { r.t++; ok = true }
  if (!ok) continue
  const limpas = g.filter((x) => !calada(x) && x !== 'louca')
  serve.push(limpas.length ? limpas.slice(0, 2) : [`~${g[0]}`])
}
// Daqui saem as páginas públicas: tudo em ordem alfabética, até as duas grafias, para não mostrar qual é a mais usada.
const letra = (p) => p.replace('~', ''), alfa = (a, b) => (chave(letra(a)) < chave(letra(b)) ? -1 : chave(letra(a)) > chave(letra(b)) ? 1 : letra(a) < letra(b) ? -1 : 1)
for (const g of serve) g.sort(alfa)
serve.sort((a, b) => alfa(a[0], b[0]))
writeFileSync(aqui('privado/vale-final.txt'), serve.map((g) => g.join(' ')).join('\n'))
const caladas = serve.filter((g) => g[0][0] === '~').length, texto = Buffer.from(serve.map((g) => g.join('/')).join(' '))
console.log(`Reconhecidas: ${serve.length} (${serve.length - grade.length} fora da grade), ${serve.filter((g) => g.length > 1).length} com duas grafias, ${caladas} caladas, ${novas} novas escritas por nós. ${(texto.length / 1024).toFixed(0)} KB no disco, ${(gzipSync(texto).length / 1024).toFixed(0)} KB com gzip`)
for (const k of ['faca', 'coco', 'avo', 'louca', 'marco', 'cocos', 'morte', 'pix', 'branco']) console.log(' ', k, '→', (serve.find((g) => chave(g[0].replace('~', '')) === k) ?? ['não vale']).join(' / '))
