// Escreve relatorio.md. Nenhum número da fonte de frequência aparece aqui, nem ordem de uso: as
// amostras saem sempre em ordem alfabética (ver CREDITOS.md).

import { alfabetica, NUMEROS } from './criterios.mjs'
import { chave, FONTES } from './fontes.mjs'
import { MOTIVOS } from './listas.mjs'

const AMOSTRA = 30
const numero = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.')
const decimal = (n) => String(n).replace('.', ',')
const porcento = (n, total) => `${Math.round((n / total) * 100)}%`

/** Sorteio com semente fixa (mulberry32): a amostra é ao acaso, mas é sempre a mesma. */
function aoAcaso(lista, quantas, semente) {
  let s = semente
  const proximo = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const copia = [...lista].sort(alfabetica)
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(proximo() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia.slice(0, quantas).sort(alfabetica)
}

function tabelaDeFunil(passos, chegaram, comPerdao) {
  let restam = chegaram
  const linhas = passos.map((p) => {
    const antes = restam
    restam -= p.cairam.length
    const perdao = comPerdao ? ` ${p.perdoadas.length || ''} |` : ''
    return `| ${p.id} | ${p.nome} | ${numero(antes)} | ${numero(p.cairam.length)} | ${numero(restam)} |${perdao}`
  })
  const cabeca = comPerdao
    ? '| # | Cai quem… | Chegaram | Caíram | Sobraram | Perdoadas |\n|---|---|--:|--:|--:|--:|'
    : '| # | Cai quem… | Chegaram | Caíram | Sobraram |\n|---|---|--:|--:|--:|'
  return `${cabeca}\n${linhas.join('\n')}`
}

/** Famílias: palavras que só mudam uma letra na mesma casa. */
function familias(palavras) {
  const grupos = new Map()
  for (const p of palavras)
    for (let casa = 0; casa < NUMEROS.tamanho; casa++) {
      const k = chave(p)
      const f = `${k.slice(0, casa)}_${k.slice(casa + 1)}`.toUpperCase()
      grupos.set(f, [...(grupos.get(f) ?? []), p])
    }
  return [...grupos].filter(([, l]) => l.length > 1)
}

export function escreverRelatorio({ aceitas, sorteio, listas, palavras, pesos }) {
  const { d } = aceitas
  const { sorteaveis } = sorteio
  const total = sorteaveis.length
  const ESCONDIDAS = new Set(['A5', 'S7'])

  const geradas = aceitas.formas + aceitas.passos.slice(0, 4).reduce((n, p) => n + p.cairam.length, 0)
  const lidas = total + listas.saem.size + sorteio.passos.at(-1).cairam.length
  const repetida = sorteaveis.filter((p) => new Set(chave(p)).size < NUMEROS.tamanho)
  const comAcento = sorteaveis.filter((p) => chave(p) !== p)
  const iniciais = new Map()
  for (const p of sorteaveis) iniciais.set(chave(p)[0], (iniciais.get(chave(p)[0]) ?? 0) + 1)
  const grupos = familias(sorteaveis)
  const maiores = grupos.filter(([, l]) => l.length >= NUMEROS.familia - 1).sort(([a], [b]) => (a < b ? -1 : 1))

  const motivos = Object.entries(MOTIVOS).map(([m, nome]) => [nome, [...listas.saem.values()].filter((v) => v === m).length])
  const comIrma = sorteaveis.filter((p) => d.porChave.get(chave(p)).length > 1)
  const amostras = (p, i) => {
    if (!p.cairam.length) return null
    if (ESCONDIDAS.has(p.id)) return `**${p.id}.** Sem amostra aqui: a lista está em \`criterios/\`.`
    const sorteadas = aoAcaso(p.cairam, AMOSTRA, 1000 + i)
    const comuns = p.id.startsWith('S') && p.id !== 'S10' && p.id !== 'S11'
      ? [...p.cairam].sort((a, b) => d.uso(b) - d.uso(a) || (a < b ? -1 : 1)).slice(0, AMOSTRA).sort(alfabetica)
      : []
    const texto = [`**${p.id}, ao acaso:** ${sorteadas.join(' ')}`]
    if (comuns.length) texto.push(`**${p.id}, entre as mais conhecidas:** ${comuns.join(' ')}`)
    return texto.join('\\\n')
  }

  return `# Palavras do jogo: relatório do filtro

Escrito por \`gerar.mjs\`. **Não edite:** mude os critérios e gere de novo. O porquê de cada regra está em
[docs/jogos/palavra-design.md](../../docs/jogos/palavra-design.md) (seção 9), e os créditos, em
[CREDITOS.md](CREDITOS.md).

**Resultado: ${numero(palavras.length)} aceitas e ${numero(total)} sorteáveis.**

## 1. Fontes

Baixadas em ${FONTES.baixadas.split('-').reverse().join('/')}, fora do repositório. Se um arquivo mudar, o script para.

| Arquivo | Bytes | SHA-256 |
|---|--:|---|
${FONTES.arquivos.map((a) => `| [${a.arquivo}](${a.url}) | ${numero(a.bytes)} | \`${a.sha256}\` |`).join('\n')}

O \`lemas.csv\` é a resposta desta consulta ao Wikidata: \`${FONTES.arquivos.find((a) => a.consulta).consulta.replaceAll('|', '\\|')}\`

## 2. Aceitas (valem como palpite)

O VERO tem ${numero(aceitas.vero.raizes)} raízes e ${numero(aceitas.vero.regras)} regras. Expandido, dá ${numero(geradas)} formas de ${NUMEROS.tamanho} letras.

${tabelaDeFunil(aceitas.passos, geradas, false)}

Depois **entram ${aceitas.entraram.length}** escritas por nós (\`acrescentadas.txt\`): ${[...aceitas.entraram].sort(alfabetica).join(' ')}.
Total: **${numero(palavras.length)}**.

## 3. Sorteáveis (podem ser a resposta)

Partem das ${numero(aceitas.doVero.length)} que vieram do VERO. Cada palavra cai no **primeiro** critério que não cumpre. "Perdoadas" são as
que \`excecoes.txt\` deixa passar por aquele critério, com o motivo escrito lá.

${tabelaDeFunil(sorteio.passos, aceitas.doVero.length, true)}

**Números do filtro:** pouco usada é quem aparece menos de ${decimal(NUMEROS.usoMinimo)} vez a cada milhão de palavras de legenda. Outra
grafia concorre a partir de ${decimal(NUMEROS.usoOutraComAcento)} (com acento, como CARNÊ) ou ${decimal(NUMEROS.usoOutraSemAcento)} (sem acento, como VICIO, se passar de ${decimal(NUMEROS.taxaDeAcentoEsquecido * 100)}%
do uso da principal: abaixo disso é acento esquecido na legenda, não outra palavra).

**Conferência palavra por palavra (S10):** ${numero(lidas)} passaram pelos critérios automáticos e foram lidas uma por
uma, em três leituras (alfabética, alfabética de novo e por terminação; quem saiu numa não voltou). Na
revisão final, uma quarta leitura passou pelas que restavam. Saíram ${listas.saem.size}:
${motivos.map(([m, n]) => `${n} por ${m}`).join('; ')}.

## 4. O que passou

| | |
|---|---|
| Total | ${numero(total)} |
| Com letra repetida | ${numero(repetida.length)} (${porcento(repetida.length, total)}) |
| Com acento ou cedilha | ${numero(comAcento.length)} (${porcento(comAcento.length, total)}) |
| Com outra grafia no VERO, quase sem uso (SÉRIE/SERIE) | ${numero(comIrma.length)}. O acerto vale pela chave, seja qual for a grafia |
| Por letra inicial | ${[...iniciais].sort().map(([l, n]) => `${l.toUpperCase()} ${n}`).join(' · ')} |
| Maior família (só muda uma letra na mesma casa) | ${Math.max(...grupos.map(([, l]) => l.length))}, de no máximo ${NUMEROS.familia} |

Famílias com ${NUMEROS.familia - 1} ou mais: ${maiores.map(([f, l]) => `\`${f}\` (${l.length})`).join(' · ') || 'nenhuma'}.

**60 ao acaso** (semente fixa): ${aoAcaso(sorteaveis, 60, 2026).join(' ')}

## 5. Tamanho dos módulos

Ficam em \`src/games/palavra/palavras/\`.

| Arquivo | Bytes | Com gzip |
|---|--:|--:|
${pesos.map((p) => `| \`${p.nome}\` | ${numero(p.bytes)} | ${numero(p.gzip)} |`).join('\n')}

## 6. Amostras do que caiu

Em ordem alfabética. Servem para ver se um critério corta o que não devia.

${[...aceitas.passos, ...sorteio.passos].map(amostras).filter(Boolean).join('\n\n')}
`
}

