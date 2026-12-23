// Lê criterios/*.txt: as listas escritas por nós. Linha com # é comentário.

import { readFileSync } from 'node:fs'
import { chave, LETRAS } from './fontes.mjs'

const CRITERIOS_QUE_PERDOAM = ['S1', 'S2', 'S3', 'S5', 'S6', 'S9']
/** Os motivos aceitos em excecoes.txt e como aparecem no relatório. */
export const MOTIVOS = {
  obscura: 'obscura',
  sensivel: 'sensível',
  nome: 'nome próprio',
  estrangeira: 'estrangeira',
  forma: 'feminino, plural ou conjugação',
  grafia: 'grafia duvidosa',
  regional: 'regional',
  dubia: 'dúbia',
}

const linhas = (nome) =>
  readFileSync(new URL(`./criterios/${nome}.txt`, import.meta.url), 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))

const palavras = (nome) => linhas(nome).flatMap((l) => l.split(/\s+/))

/** "tema: item item*" → função que diz se a chave é de um tema a evitar. */
function lerEvitar() {
  const inteiras = new Set()
  const radicais = []
  for (const l of linhas('evitar'))
    for (const item of l.slice(l.indexOf(':') + 1).trim().split(/\s+/))
      if (item.endsWith('*')) radicais.push(item.slice(0, -1))
      else inteiras.add(item)
  return (k) => inteiras.has(k) || radicais.some((r) => k.startsWith(r))
}

/** "- motivo: palavra palavra" tira do sorteio; "+ S9: palavra" perdoa aquele critério. */
function lerExcecoes() {
  const saem = new Map()
  const ficam = new Map()
  for (const l of linhas('excecoes')) {
    const m = l.match(/^([-+]) (\w+): (.+)$/)
    if (!m) throw new Error(`excecoes.txt: não entendi a linha "${l}"`)
    const [, sinal, rotulo, resto] = m
    const validos = sinal === '-' ? Object.keys(MOTIVOS) : CRITERIOS_QUE_PERDOAM
    if (!validos.includes(rotulo)) throw new Error(`excecoes.txt: "${rotulo}" não existe`)
    for (const p of resto.split(/\s+/)) {
      if (!LETRAS.test(p) || p.length !== 5) throw new Error(`excecoes.txt: "${p}" não tem 5 letras`)
      const k = chave(p)
      if (saem.has(k) || ficam.has(k)) throw new Error(`excecoes.txt: "${p}" aparece duas vezes`)
      ;(sinal === '-' ? saem : ficam).set(k, rotulo)
    }
  }
  return { saem, ficam }
}

/** Palavras com destino conhecido: { sorteio: [...], palpite: [...], fora: [...] }. */
function lerCanarios() {
  const destinos = { sorteio: [], palpite: [], fora: [] }
  for (const l of linhas('canarios')) {
    const [destino, resto] = l.split(':')
    destinos[destino].push(...resto.trim().split(/\s+/))
  }
  return destinos
}

export function lerListas() {
  return {
    bloqueadas: new Set(palavras('bloqueadas')),
    acrescentadas: palavras('acrescentadas'),
    funcionais: new Set(palavras('funcionais')),
    nomes: new Set(palavras('nomes')),
    evitar: lerEvitar(),
    canarios: lerCanarios(),
    ...lerExcecoes(),
  }
}
