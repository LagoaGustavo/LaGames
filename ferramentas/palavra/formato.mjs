// Formato compacto das aceitas: agrupa as palavras pelas 3 últimas letras. "nto cacepi" quer dizer
// CANTO, CENTO, PINTO. Pesa menos da metade da lista aberta e se lê em cinco linhas (leitor.ts, no jogo).

const FINAL = 3
const LARGURA = 100

export function codificar(palavras) {
  const grupos = new Map()
  for (const p of [...palavras].sort()) {
    const final = p.slice(-FINAL)
    grupos.set(final, (grupos.get(final) ?? '') + p.slice(0, -FINAL))
  }
  const linhas = ['']
  for (const [final, comecos] of [...grupos].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const pedaco = `${final}${comecos}`
    const atual = linhas.at(-1)
    if (atual && atual.length + 1 + pedaco.length > LARGURA) linhas.push(pedaco)
    else linhas[linhas.length - 1] = atual ? `${atual} ${pedaco}` : pedaco
  }
  return linhas.join('\n')
}

export function decodificar(texto, tamanho = 5) {
  const comeco = tamanho - FINAL
  return texto.split(/\s+/).flatMap((grupo) => {
    const final = grupo.slice(0, FINAL)
    const palavras = []
    for (let i = FINAL; i < grupo.length; i += comeco) palavras.push(grupo.slice(i, i + comeco) + final)
    return palavras
  })
}
