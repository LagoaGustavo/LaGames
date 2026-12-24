// Tira das fontes as duas listas da cruzadinha: GRADE (o que o jogo pede) e VALE (o que ele reconhece).
// Uso: node palavras.mjs <pasta das fontes>. Saída em privado/ (fora do git): são listas derivadas.
// Reusa só o leitor de Hunspell do Letras; o filtro dele é preso a 5 letras.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandir, lerRaizes, lerRegras } from '../../ferramentas/palavra/hunspell.mjs'

export const MIN = 3
export const MAX = 7
/** Usos por milhão de palavras de legenda para uma palavra poder ser pedida na grade. */
const USO_MINIMO = 1
const USO_OUTRA_COM_ACENTO = 0.03
const USO_OUTRA_SEM_ACENTO = 0.1
const TAXA_ACENTO_ESQUECIDO = 0.055

export const chave = (p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const LETRAS = /^[a-záâãéêíóôõúç]+$/
const aqui = (n) => new URL(n, import.meta.url)
const criterio = (n) =>
  readFileSync(aqui(`../../ferramentas/palavra/criterios/${n}.txt`), 'utf8')
    .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))

const fontes = process.argv[2]
if (!fontes) throw new Error('Falta a pasta das fontes')
const ler = (n) => readFileSync(join(fontes, n), 'utf8')

// ---- critérios do Letras que valem para qualquer tamanho
const bloqueadas = new Set(criterio('bloqueadas').flatMap((l) => l.split(/\s+/)))
const funcionais = new Set(criterio('funcionais').flatMap((l) => l.split(/\s+/)))
const nomes = new Set(criterio('nomes').flatMap((l) => l.split(/\s+/)))
const evitarInteiras = new Set(), evitarRadicais = []
for (const l of criterio('evitar'))
  for (const i of l.slice(l.indexOf(':') + 1).trim().split(/\s+/))
    i.endsWith('*') ? evitarRadicais.push(i.slice(0, -1)) : evitarInteiras.add(i)
const saem = new Set(), ficam = new Set()
for (const l of criterio('excecoes')) {
  const [, s, , resto] = l.match(/^([-+]) (\w+): (.+)$/)
  for (const p of resto.split(/\s+/)) (s === '-' ? saem : ficam).add(chave(p))
}
// ---- frequência
const usos = new Map()
let total = 0
for (const l of ler('frequencia/pt_br_full.txt').split('\n')) {
  const c = l.lastIndexOf(' ')
  if (c < 0) continue
  const n = Number(l.slice(c + 1)), p = l.slice(0, c).normalize('NFC')
  total += n
  if (p.length >= MIN && p.length <= MAX) usos.set(p, (usos.get(p) ?? 0) + n)
}
const pm = (n) => (n / total) * 1e6

// ---- VERO expandido
const regras = lerRegras(ler('vero/pt_BR.aff'))
const raizes = lerRaizes(ler('vero/pt_BR.dic'))
const { FORBIDDENWORD, WARN } = regras.especiais
const formas = new Map() // forma → { propria, verbal, nominal }
const proprios = new Set()
const todasRaizes = new Set(raizes.map((r) => r.raiz))
const soComHifen = (raiz, { suf, tira, poe }) => {
  if (!/^[a-z]$/.test(suf)) return false
  if (poe.endsWith('mo')) return true
  if (tira === 'or' && poe === 'ô') return true
  if (tira === 'ar' && poe === 'á') return !/^(est|d)ar$/.test(raiz)
  if (tira === 'er' && poe === 'ê') return !/(^|[^a])(ler|crer|ver)$/.test(raiz) || suf === 'a'
  if (tira === 'ir' && poe === 'í') return true
  return false
}
for (const r of raizes) {
  const proibida = r.marcas.includes(FORBIDDENWORD) || r.marcas.includes(WARN)
  for (let t = MIN; t <= MAX; t++)
    for (const x of expandir(r, regras, t)) {
      if (x.forma !== x.forma.toLowerCase()) {
        if (/^\p{Lu}\p{Ll}+$/u.test(x.forma)) proprios.add(chave(x.forma.toLowerCase()))
        continue
      }
      if (!LETRAS.test(x.forma) || proibida || soComHifen(r.raiz, x)) continue
      if (/ôa$|.pôr$/.test(x.forma)) continue
      if (!/[aeiouáâãéêíóôõú]/.test(x.forma)) continue // siglas e abreviaturas
      const f = formas.get(x.forma) ?? { propria: false, verbal: false, raizes: new Set() }
      if (!x.suf && !x.pre) f.propria = true
      if (/^[a-z]$/.test(x.suf)) f.verbal = true
      f.raizes.add(r.raiz)
      formas.set(x.forma, f)
    }
}

const porChave = new Map()
for (const p of formas.keys()) {
  const k = chave(p)
  if (!porChave.has(k)) porChave.set(k, [])
  porChave.get(k).push(p)
}
const u = (p) => usos.get(p) ?? 0
for (const g of porChave.values())
  g.sort((a, b) => u(b) - u(a) || Number(formas.get(b).propria) - Number(formas.get(a).propria) || (a < b ? -1 : 1))
const soltas = new Map()
for (const [p, n] of usos) if (!formas.has(p)) soltas.set(chave(p), (soltas.get(chave(p)) ?? 0) + n)
const uso = (p) => pm(u(p) + (porChave.get(chave(p))[0] === p ? (soltas.get(chave(p)) ?? 0) : 0))

const singular = (p) => {
  const t = []
  if (p.endsWith('s')) t.push(p.slice(0, -1))
  if (/[aeiou](r|z|s)es$/.test(p)) t.push(p.slice(0, -2))
  if (p.endsWith('is')) t.push(p.slice(0, -2) + 'l', p.slice(0, -1) + 'l')
  if (/[éáó]is$/.test(p)) t.push(chave(p.slice(0, -2)) + 'l')
  if (p.endsWith('ns')) t.push(p.slice(0, -2) + 'm')
  if (/(ões|ães)$/.test(p)) t.push(p.slice(0, -3) + 'ão')
  return t.find((x) => x.length > 1 && (todasRaizes.has(x) || formas.has(x)))
}
const ESTRANGEIRA = /[kwy]|sh|th|ck|ph|ee|oo|([bcdfglmnptvz])\1|[bcdfghjkpqtv]$/
const evitar = (k) => evitarInteiras.has(k) || evitarRadicais.some((r) => k.startsWith(r))
const outra = (p) =>
  porChave.get(chave(p)).filter((o) => o !== p).find((o) =>
    o !== chave(o) ? uso(o) >= USO_OUTRA_COM_ACENTO : uso(o) >= USO_OUTRA_SEM_ACENTO && uso(o) > TAXA_ACENTO_ESQUECIDO * uso(p))

const PASSOS = [
  ['G1', 'pouco usada no Brasil', (p, k) => uso(p) < USO_MINIMO && !ficam.has(k)],
  ['G2', 'sem verbete próprio (conjugação, plural, derivada)', (p, k) => !formas.get(p).propria && !ficam.has(k)],
  ['G3', 'plural de outra palavra', (p, k) => p.endsWith('s') && singular(p) && !ficam.has(k)],
  ['G4', 'palavra de ligação ou pronome', (p, k) => funcionais.has(k)],
  ['G5', 'também é nome próprio', (p, k) => (proprios.has(k) || nomes.has(k)) && !ficam.has(k)],
  ['G6', 'cara de estrangeira', (p) => ESTRANGEIRA.test(p)],
  ['G7', 'tema a evitar', (p, k) => evitar(k)],
  ['G8', 'outra grafia conhecida que só muda no acento', (p) => outra(p) !== undefined],
  ['G9', 'retirada na conferência', (p, k) => saem.has(k)],
]
const vale = new Map(), cai = Object.fromEntries(PASSOS.map(([id]) => [id, []]))
const grade = []
for (const [k, g] of porChave) {
  if (bloqueadas.has(k)) continue
  vale.set(k, g[0])
  const passo = PASSOS.find(([, , f]) => f(g[0], k))
  passo ? cai[passo[0]].push(g[0]) : grade.push(g[0])
}
const alfa = (a, b) => (chave(a) < chave(b) ? -1 : 1)
grade.sort(alfa)
mkdirSync(aqui('privado/'), { recursive: true })
writeFileSync(aqui('privado/grade.txt'), grade.join('\n'))
// Todas as grafias conhecidas de cada chave (AVÓ e AVÔ, FACA e FAÇA), da mais usada para a menos usada.
const grafias = [...vale.keys()].map((k) => porChave.get(k).filter((p, i) => !i || outra(p) || (uso(p) >= 2 && uso(p) > 0.05 * uso(porChave.get(k)[0])) || (p !== k && uso(p) >= 2)).slice(0, 3))
writeFileSync(aqui('privado/grafias.txt'), grafias.map((g) => g.join(' ')).sort().join('\n'))
writeFileSync(aqui('privado/vale.txt'), [...vale.values()].sort(alfa).join('\n'))
// Só para medir no PC: nunca publicar (é a contagem da fonte).
writeFileSync(aqui('privado/uso.json'), JSON.stringify(Object.fromEntries([...vale.values()].map((p) => [p, +uso(p).toFixed(3)]))))
writeFileSync(aqui('privado/caiu.json'), JSON.stringify(cai))

const porTam = (l) => Object.fromEntries([3, 4, 5, 6, 7].map((t) => [t, l.filter((p) => p.length === t).length]))
console.log('formas', formas.size, '· chaves que valem', vale.size, porTam([...vale.values()]))
for (const [id, nome] of PASSOS) console.log(id, nome, cai[id].length)
console.log('GRADE', grade.length, porTam(grade))
