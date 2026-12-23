// Os critérios do filtro, em ordem. Nada aqui conhece arquivos: recebe as fontes lidas e as listas
// de criterios/*.txt, e devolve quem ficou, quem caiu e em qual critério.

import { chave } from './fontes.mjs'

/** Os números do filtro. São nossos: o relatório pode mostrá-los; os da fonte, não. */
export const NUMEROS = {
  tamanho: 5,
  /** Usos a cada milhão de palavras de legenda para uma candidata ser considerada conhecida. */
  usoMinimo: 0.3,
  /** Uma segunda grafia COM acento (CARNE/CARNÊ) concorre a partir deste uso. */
  usoOutraComAcento: 0.03,
  /** SEM acento (VÍCIO/VICIO), precisa disto E passar da taxa normal de acento esquecido. */
  usoOutraSemAcento: 0.1,
  taxaDeAcentoEsquecido: 0.055,
  /** No máximo quantas sorteáveis podem diferir só na mesma casa (_ENTE). */
  familia: 6,
  /** Fora desta faixa, o total de aceitas é sinal de erro, não de língua. */
  aceitas: [6000, 25000],
  sorteaveis: [800, 1600],
}

const VERBAL = /^[a-z]$/
const NOMINAL = /^[A-Z0-9]$/

/** Junta tudo o que se sabe de cada forma do VERO. */
function analisar({ vero, frequencia, wikidata }) {
  const usos = (p) => frequencia.usos.get(p) ?? 0
  const porChave = new Map()
  for (const p of vero.formas.keys()) {
    const k = chave(p)
    if (!porChave.has(k)) porChave.set(k, [])
    porChave.get(k).push(p)
  }

  // Quem escreve legenda esquece acento: "voce" conta como "você". Soma-se à grafia mais comum.
  const soltas = new Map()
  for (const [p, n] of frequencia.usos)
    if (!vero.formas.has(p)) soltas.set(chave(p), (soltas.get(chave(p)) ?? 0) + n)

  const raizPropria = (p) =>
    (vero.formas.get(p) ?? []).some((o) => o.raiz === p && !o.suf && !o.pre && !o.discreta)

  /** Da grafia mais comum para a menos comum; no empate, verbete antes, menos acento, alfabeto. */
  const acentos = (p) => p.normalize('NFD').length - p.length
  const ordem = (a, b) =>
    usos(b) - usos(a) ||
    Number(raizPropria(b)) - Number(raizPropria(a)) ||
    acentos(a) - acentos(b) ||
    (a < b ? -1 : 1)
  for (const irmas of porChave.values()) irmas.sort(ordem)

  const uso = (p) => {
    const k = chave(p)
    const extra = porChave.get(k)?.[0] === p ? (soltas.get(k) ?? 0) : 0
    return frequencia.porMilhao(usos(p) + extra)
  }

  return {
    porChave,
    uso,
    origens: (p) => vero.formas.get(p) ?? [],
    raizPropria,
    classes: (p) => wikidata.get(p) ?? new Set(),
    verbete: (p) => raizPropria(p) || wikidata.has(p),
    singular: (p) => vero.singulares.has(p) || wikidata.has(p),
    nomeProprio: (k) => vero.nomes.has(k),
  }
}

/** Monta as aceitas: uma grafia por chave. `doVero` são as que podem ir para o sorteio. */
export function filtrarAceitas(fontes, listas) {
  const d = analisar(fontes)
  const { descartadas } = fontes.vero
  const passos = [
    { id: 'A1', nome: 'raiz com maiúscula: nome próprio ou sigla', cairam: [...descartadas.maiuscula] },
    { id: 'A2', nome: 'hífen, apóstrofo, ponto, número ou letra de fora (à, ü, è, µ)', cairam: [...descartadas.sinais] },
    { id: 'A3', nome: 'pedaço de verbo que só existe antes do hífen (CANTÁ-LO)', cairam: [...descartadas.hifen] },
    { id: 'A4', nome: 'grafia antiga ou marcada como incorreta no próprio VERO (CORÔA, EXPÔR)', cairam: [...descartadas.marcada, ...descartadas.antiga] },
  ]

  const formas = fontes.vero.formas.size
  const aceitas = new Map()
  const bloqueadas = []
  const irmas = []
  for (const [k, grafias] of d.porChave) {
    if (listas.bloqueadas.has(k)) bloqueadas.push(...grafias)
    else {
      aceitas.set(k, grafias[0])
      irmas.push(...grafias.slice(1))
    }
  }
  passos.push({ id: 'A5', nome: 'insulto contra grupos (bloqueadas.txt)', cairam: bloqueadas })
  passos.push({ id: 'A6', nome: 'mesma chave de uma grafia mais comum (fica uma por chave)', cairam: irmas })

  const doVero = [...aceitas.values()]
  const entraram = []
  const repetidas = []
  for (const p of listas.acrescentadas)
    if (aceitas.has(chave(p)) || listas.bloqueadas.has(chave(p))) repetidas.push(p)
    else {
      aceitas.set(chave(p), p)
      entraram.push(p)
    }
  return { d, passos, formas, aceitas, doVero, entraram, repetidas, vero: fontes.vero }
}

/** O singular de que a palavra parece ser plural, se ele for verbete. */
function singularDe(p, d) {
  const tentativas = []
  if (p.endsWith('s')) tentativas.push(p.slice(0, -1))
  if (/[aeiou](r|z|s)es$/.test(p)) tentativas.push(p.slice(0, -2))
  if (p.endsWith('is')) tentativas.push(p.slice(0, -2) + 'l', p.slice(0, -1) + 'l')
  if (/[éáó]is$/.test(p)) tentativas.push(chave(p.slice(0, -2)) + 'l')
  if (p.endsWith('ns')) tentativas.push(p.slice(0, -2) + 'm')
  if (/(ões|ães)$/.test(p)) tentativas.push(p.slice(0, -3) + 'ão')
  return tentativas.find((t) => t.length > 1 && d.singular(t))
}

const ESTRANGEIRA = /[kwy]|sh|th|ck|ph|ee|oo|([bcdfglmnptvz])\1|[bcdfghjkpqtv]$/

/** Uma palavra do sorteio: passa por S1 a S12 e cai no primeiro que não cumpre. */
const CRITERIOS = [
  {
    id: 'S1',
    nome: 'plural de outra palavra (GATOS)',
    cai: (p, d) =>
      Boolean(p.endsWith('s') && singularDe(p, d)) ||
      (!d.verbete(p) && d.origens(p).every((o) => NOMINAL.test(o.suf) && o.poe.endsWith('s'))),
  },
  {
    id: 'S2',
    nome: 'conjugação sem verbete próprio (SENTE)',
    cai: (p, d) => !d.verbete(p) && d.origens(p).some((o) => VERBAL.test(o.suf)),
  },
  {
    id: 'S3',
    nome: 'feminino, diminutivo ou derivada sem verbete próprio (CLARA)',
    cai: (p, d) => !d.verbete(p) && !d.origens(p).some((o) => VERBAL.test(o.suf)),
  },
  { id: 'S4', nome: 'palavra de ligação, pronome ou contração (funcionais.txt)', cai: (p, d, l) => l.funcionais.has(chave(p)) },
  { id: 'S5', nome: 'também é nome próprio no VERO ou em nomes.txt (PORTO)', cai: (p, d, l) => d.nomeProprio(chave(p)) || l.nomes.has(chave(p)) },
  { id: 'S6', nome: 'cara de estrangeira: k, w, y, sh, th, consoante dobrada, final raro (PIZZA)', cai: (p) => ESTRANGEIRA.test(p) },
  { id: 'S7', nome: 'tema que não entra: ofensa, violência, morte, doença, sexo, droga (evitar.txt)', cai: (p, d, l) => l.evitar(chave(p)) },
  { id: 'S8', nome: 'outra grafia conhecida que só muda no acento (SÁBIA/SABIÁ)', cai: (p, d) => outraGrafia(p, d) !== undefined },
  { id: 'S9', nome: 'pouco usada no Brasil', cai: (p, d) => d.uso(p) < NUMEROS.usoMinimo },
  { id: 'S10', nome: 'retirada na conferência, palavra por palavra (excecoes.txt)', cai: (p, d, l) => l.saem.has(chave(p)) },
]

/** Outra palavra de verdade com a mesma chave. Acento esquecido em legenda não conta. */
export function outraGrafia(p, d) {
  const outras = (d.porChave.get(chave(p)) ?? []).filter((o) => o !== p)
  return outras.find((o) => {
    const uso = d.uso(o)
    if (o !== chave(o)) return uso >= NUMEROS.usoOutraComAcento
    return uso >= NUMEROS.usoOutraSemAcento && uso > NUMEROS.taxaDeAcentoEsquecido * d.uso(p)
  })
}

/** Escolhe as sorteáveis entre as aceitas que vieram do VERO. */
export function filtrarSorteaveis(doVero, d, listas) {
  const passos = CRITERIOS.map(({ id, nome }) => ({ id, nome, cairam: [], perdoadas: [] }))
  let ficam = []
  for (const p of doVero) {
    const i = CRITERIOS.findIndex((c, n) => {
      if (!c.cai(p, d, listas)) return false
      if (listas.ficam.get(chave(p)) !== c.id) return true
      passos[n].perdoadas.push(p)
      return false
    })
    if (i < 0) ficam.push(p)
    else passos[i].cairam.push(p)
  }

  // Família: palavras que só mudam uma letra, sempre na mesma casa. Ficam as mais comuns.
  const demais = new Set()
  for (let casa = 0; casa < NUMEROS.tamanho; casa++) {
    const familias = new Map()
    for (const p of ficam) {
      const k = chave(p)
      const f = k.slice(0, casa) + '_' + k.slice(casa + 1)
      if (!familias.has(f)) familias.set(f, [])
      familias.get(f).push(p)
    }
    for (const f of familias.values())
      f.sort((a, b) => d.uso(b) - d.uso(a) || (a < b ? -1 : 1))
        .slice(NUMEROS.familia)
        .forEach((p) => demais.add(p))
  }
  passos.push({
    id: 'S11',
    nome: `família de mais de ${NUMEROS.familia} que só mudam uma letra na mesma casa (_ENTE)`,
    cairam: [...demais],
    perdoadas: [],
  })
  ficam = ficam.filter((p) => !demais.has(p))
  return { passos, sorteaveis: ficam.sort(alfabetica) }
}

export const alfabetica = (a, b) => (chave(a) < chave(b) ? -1 : chave(a) > chave(b) ? 1 : a < b ? -1 : 1)
