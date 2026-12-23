// Leitor pequeno de dicionários do Hunspell (.aff + .dic), sem dependências.
//
// O .dic guarda raízes ("gato/DOP") e o .aff guarda regras ("D: troca -o por -as"). Filtrar só as
// linhas de 5 letras perderia palavras básicas; por isso cada raiz é expandida com todos os sufixos
// e prefixos que ela aceita. Só interessam resultados de um tamanho, e isso corta quase todo o
// trabalho: as regras ficam agrupadas pela diferença de tamanho que causam.
//
// O que NÃO é tratado, porque o VERO não usa: afixo sobre afixo, palavras compostas e FULLSTRIP.

/** Transforma "[^ã]o" numa expressão ancorada no fim (sufixo) ou no começo (prefixo). */
function condicao(texto, tipo) {
  if (texto === '.' || texto === undefined) return null
  return new RegExp(tipo === 'SFX' ? `${texto}$` : `^${texto}`, 'u')
}

/** Lê o .aff e devolve as regras por letra de marca, agrupadas por quanto mudam o tamanho. */
export function lerRegras(texto) {
  const sufixos = new Map()
  const prefixos = new Map()
  const especiais = {}
  let total = 0

  for (const linha of texto.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const p = linha.trim().split(/\s+/)
    if (['NOSUGGEST', 'FORBIDDENWORD', 'WARN'].includes(p[0])) especiais[p[0]] = p[1]
    if (['COMPOUNDFLAG', 'COMPOUNDRULE', 'FULLSTRIP', 'NEEDAFFIX', 'CIRCUMFIX'].includes(p[0]))
      throw new Error(`O .aff usa ${p[0]}, que este leitor não trata.`)
    if (p[0] !== 'SFX' && p[0] !== 'PFX') continue
    if (p.length < 5 && (p[2] === 'Y' || p[2] === 'N')) continue // cabeçalho do grupo
    const [tipo, marca, tira, poeEMarca, cond] = p
    const [poe, continua] = poeEMarca.split('/')
    // Só os 26 nomes de estados têm continuação no VERO, e ela é a marca "não sugerir".
    if (continua && continua !== especiais.NOSUGGEST)
      throw new Error(`Afixo sobre afixo não é tratado: ${linha}`)
    const regra = {
      tira: tira === '0' ? '' : tira,
      poe: poe === '0' ? '' : poe,
      cond: condicao(cond, tipo),
    }
    const mapa = tipo === 'SFX' ? sufixos : prefixos
    const delta = regra.poe.length - regra.tira.length
    if (!mapa.has(marca)) mapa.set(marca, new Map())
    const porDelta = mapa.get(marca)
    if (!porDelta.has(delta)) porDelta.set(delta, [])
    porDelta.get(delta).push(regra)
    total++
  }
  return { sufixos, prefixos, especiais, total }
}

/** Lê o .dic: uma raiz por linha, com as marcas depois da barra. */
export function lerRaizes(texto) {
  const raizes = []
  for (const linha of texto.replace(/^\uFEFF/, '').split(/\r?\n/).slice(1)) {
    const limpa = linha.split('\t')[0].trim()
    if (!limpa) continue
    const barra = limpa.indexOf('/')
    raizes.push(
      barra < 0
        ? { raiz: limpa.normalize('NFC'), marcas: [] }
        : { raiz: limpa.slice(0, barra).normalize('NFC'), marcas: [...limpa.slice(barra + 1)] },
    )
  }
  return raizes
}

const aplicaSufixo = (raiz, r) =>
  raiz.length > r.tira.length && raiz.endsWith(r.tira) && (!r.cond || r.cond.test(raiz))
    ? raiz.slice(0, raiz.length - r.tira.length) + r.poe
    : null

const aplicaPrefixo = (raiz, forma, r) =>
  forma.length > r.tira.length && forma.startsWith(r.tira) && (!r.cond || r.cond.test(raiz))
    ? r.poe + forma.slice(r.tira.length)
    : null

/**
 * Todas as formas de uma raiz com exatamente `tamanho` letras.
 * Cada uma diz de que marcas veio (`suf` e `pre` são '' quando é a própria raiz) e o que o sufixo
 * trocou (`tira` e `poe`), para quem chama saber se é plural, conjugação ou só pedaço de verbo.
 */
export function* expandir({ raiz, marcas }, regras, tamanho) {
  if (raiz.length === tamanho) yield { forma: raiz, suf: '', pre: '', tira: '', poe: '' }

  const doTipo = (mapa) => marcas.filter((m) => mapa.has(m)).map((m) => [m, mapa.get(m)])
  const sufs = doTipo(regras.sufixos)
  const pres = doTipo(regras.prefixos)
  const falta = tamanho - raiz.length

  for (const [suf, porDelta] of sufs)
    for (const r of porDelta.get(falta) ?? []) {
      const forma = aplicaSufixo(raiz, r)
      if (forma) yield { forma, suf, pre: '', tira: r.tira, poe: r.poe }
    }

  for (const [pre, prefPorDelta] of pres)
    for (const [dp, prefs] of prefPorDelta)
      for (const rp of prefs) {
        if (dp === falta) {
          const forma = aplicaPrefixo(raiz, raiz, rp)
          if (forma) yield { forma, suf: '', pre, tira: '', poe: '' }
        }
        for (const [suf, porDelta] of sufs)
          for (const rs of porDelta.get(falta - dp) ?? []) {
            const meio = aplicaSufixo(raiz, rs)
            const forma = meio && aplicaPrefixo(raiz, meio, rp)
            if (forma) yield { forma, suf, pre, tira: rs.tira, poe: rs.poe }
          }
      }
}
