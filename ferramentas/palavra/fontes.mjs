// Lê as fontes baixadas. Elas ficam FORA do repositório; aqui só há endereço, tamanho e impressão
// digital de cada uma. Se um arquivo mudar, o script para: outra versão da fonte daria outra lista.

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandir, lerRaizes, lerRegras } from './hunspell.mjs'

export const FONTES = JSON.parse(readFileSync(new URL('./fontes.json', import.meta.url), 'utf8'))

/** Chave: a palavra sem acento e com ç = c. É o que se digita e o que se compara. */
export const chave = (p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** As letras que uma palavra do jogo pode ter. Fora à, ü, hífen, ponto, número e maiúscula. */
export const LETRAS = /^[a-záâãéêíóôõúç]+$/

function lerArquivo(pasta, nome) {
  const { sha256 } = FONTES.arquivos.find((a) => a.arquivo === nome)
  const dados = readFileSync(join(pasta, nome))
  const achado = createHash('sha256').update(dados).digest('hex')
  if (achado !== sha256)
    throw new Error(`${nome} não é o arquivo registrado em fontes.json (SHA-256 ${achado}).`)
  return dados.toString('utf8')
}

/** "palavra 123" por linha. Devolve uma função: usos a cada milhão de palavras de legenda. */
function lerFrequencia(texto) {
  const usos = new Map()
  let total = 0
  for (const linha of texto.split('\n')) {
    const corte = linha.lastIndexOf(' ')
    if (corte < 0) continue
    const n = Number(linha.slice(corte + 1))
    const p = linha.slice(0, corte).normalize('NFC')
    total += n
    if (p.length === 5) usos.set(p, (usos.get(p) ?? 0) + n)
  }
  return { usos, porMilhao: (n) => (n / total) * 1e6 }
}

const CLASSES = {
  Q1084: 'substantivo',
  Q34698: 'adjetivo',
  Q24905: 'verbo',
  Q380057: 'advérbio',
  Q63116: 'numeral',
}

/** Palavras-base do Wikidata: palavra → classes. Nome próprio e afixo não entram. */
function lerWikidata(texto) {
  const lemas = new Map()
  for (const linha of texto.split(/\r?\n/).slice(1)) {
    const [, palavra, classe] = linha.split(',')
    const nome = CLASSES[classe?.split('/').pop()]
    if (!nome) continue
    if (!lemas.has(palavra)) lemas.set(palavra, new Set())
    lemas.get(palavra).add(nome)
  }
  return lemas
}

/**
 * Pedaço de verbo que só existe antes do hífen: "cantá(-lo)", "vendê(-la)", "repô(-los)",
 * "amamo(-nos)". O VERO os aceita soltos porque o corretor separa a palavra no hífen.
 * As exceções são terceiras pessoas de verdade: está, dá, lê, crê, vê e os derivados.
 */
function soComHifen(raiz, { suf, tira, poe }) {
  if (!/^[a-z]$/.test(suf)) return false
  if (poe.endsWith('mo')) return true
  if (tira === 'or' && poe === 'ô') return true
  if (tira === 'ar' && poe === 'á') return !/^(est|d)ar$/.test(raiz)
  if (tira === 'er' && poe === 'ê') return !/(^|[^a])(ler|crer|ver)$/.test(raiz) || suf === 'a'
  return false
}

/** Acento que a ortografia atual não usa e o VERO deixa passar: CORÔA, GARÔA, DEPÔR, EXPÔR. */
const GRAFIA_ANTIGA = /ôa$|.pôr$/

/** Expande o VERO inteiro e devolve, para cada forma de `tamanho` letras, de onde ela veio. */
function lerVero(aff, dic, tamanho) {
  const regras = lerRegras(aff)
  const { NOSUGGEST, FORBIDDENWORD, WARN } = regras.especiais
  const raizes = lerRaizes(dic)
  const formas = new Map()
  const nomes = new Set()
  const singulares = new Set() // toda raiz e toda forma uma letra menor: servem para achar plurais
  const descartadas = { maiuscula: new Set(), sinais: new Set(), hifen: new Set(), marcada: new Set(), antiga: new Set() }

  for (const r of raizes) {
    if (r.raiz === r.raiz.toLowerCase()) singulares.add(r.raiz)
    for (const x of expandir(r, regras, tamanho - 1))
      if (LETRAS.test(x.forma) && !soComHifen(r.raiz, x)) singulares.add(x.forma)
    const proibida = r.marcas.includes(FORBIDDENWORD) || r.marcas.includes(WARN)
    for (const x of expandir(r, regras, tamanho)) {
      const minuscula = x.forma === x.forma.toLowerCase()
      if (!minuscula) {
        descartadas.maiuscula.add(x.forma)
        if (/^\p{Lu}\p{Ll}+$/u.test(x.forma)) nomes.add(chave(x.forma.toLowerCase()))
      } else if (!LETRAS.test(x.forma)) descartadas.sinais.add(x.forma)
      else if (proibida) descartadas.marcada.add(x.forma)
      else if (soComHifen(r.raiz, x)) descartadas.hifen.add(x.forma)
      else if (GRAFIA_ANTIGA.test(x.forma)) descartadas.antiga.add(x.forma)
      else {
        if (!formas.has(x.forma)) formas.set(x.forma, [])
        formas.get(x.forma).push({ raiz: r.raiz, ...x, discreta: r.marcas.includes(NOSUGGEST) })
      }
    }
  }
  for (const tipo of ['hifen', 'marcada'])
    for (const f of descartadas[tipo]) if (formas.has(f)) descartadas[tipo].delete(f)
  return { formas, nomes, singulares, descartadas, raizes: raizes.length, regras: regras.total }
}

export function lerFontes(pasta, tamanho) {
  const ler = (nome) => lerArquivo(pasta, nome)
  return {
    vero: lerVero(ler('vero/pt_BR.aff'), ler('vero/pt_BR.dic'), tamanho),
    frequencia: lerFrequencia(ler('frequencia/pt_br_full.txt')),
    wikidata: lerWikidata(ler('wikidata/lemas.csv')),
  }
}
