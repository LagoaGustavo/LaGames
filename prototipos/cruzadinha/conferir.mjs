// Conferente independente: não conhece o gerador. Pinta as palavras numa grade, joga fora as posições e lê
// a grade de volta; o que se lê tem de ser exatamente a lista. Devolve a lista de problemas (vazia = boa).

const semAcento = (p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function conferir(fase, { colunas, linhas, acentos = true }) {
  const erros = []
  const g = Array.from({ length: fase.linhas }, () => Array(fase.colunas).fill(' '))
  for (const { p, x, y, v } of fase.palavras)
    [...(acentos ? p : semAcento(p))].forEach((l, i) => {
      const lin = g[y + (v ? i : 0)], c = x + (v ? 0 : i)
      if (!lin || c < 0 || c >= fase.colunas) return erros.push(`${p} sai da grade`)
      if (lin[c] !== ' ' && lin[c] !== l) erros.push(`${p} cruza com letra diferente`)
      lin[c] = l
    })
  if (fase.colunas > colunas || fase.linhas > linhas) erros.push('maior que a caixa')
  // 1. Toda sequência de 2 ou mais letras, nas duas direções, é uma palavra da lista, uma vez cada.
  const linhasTexto = g.map((l) => l.join(''))
  const colunasTexto = Array.from({ length: fase.colunas }, (_, c) => g.map((l) => l[c]).join(''))
  const lidas = [...linhasTexto, ...colunasTexto].flatMap((t) => t.split(/ +/)).filter((s) => s.length > 1).sort()
  const pedidas = fase.palavras.map((w) => (acentos ? w.p : semAcento(w.p))).sort()
  if (lidas.join() !== pedidas.join()) erros.push(`leu [${lidas}] e pediu [${pedidas}]`)
  if (new Set(pedidas.map(semAcento)).size !== pedidas.length) erros.push('palavra repetida')
  // 2. Tudo ligado: um balde de tinta numa casa alcança todas.
  const cheias = []
  g.forEach((l, y) => l.forEach((c, x) => c !== ' ' && cheias.push(y * 100 + x)))
  const falta = new Set(cheias), fila = [cheias[0]]
  falta.delete(cheias[0])
  while (fila.length) { const j = fila.pop(); for (const d of [1, -1, 100, -100]) if (falta.delete(j + d)) fila.push(j + d) }
  if (falta.size) erros.push('há pedaço solto')
  // 3. Cada palavra cabe nas letras da roda, contando repetidas.
  for (const { p } of fase.palavras) {
    let sobra = fase.letras
    for (const l of semAcento(p)) { if (!sobra.includes(l)) { erros.push(`${p} não cabe na roda`); break } sobra = sobra.replace(l, '') }
  }
  // 4. Uma palavra usa todas as letras.
  if (!fase.palavras.some((w) => w.p.length === fase.letras.length)) erros.push('sem a palavra grande')
  return erros
}
