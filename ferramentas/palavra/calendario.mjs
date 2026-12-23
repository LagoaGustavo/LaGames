// O calendário da palavra do dia: onde ele fica, como se lê, os módulos que saem dele, a impressão
// digital dos dias que já passaram e o que impede um deploy. O arquivo verdadeiro fica FORA do git,
// porque o repositório é público; a cópia é a do OneDrive. Nada aqui mostra palavra do calendário.

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dataValida, diasEntre, posicaoDoDia, somarDias } from '../../src/games/palavra/motor/dia.ts'
import { chave } from './fontes.mjs'

export const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const ARQUIVO = 'ferramentas/palavra/privado/calendario.txt'

/** Quantas palavras do dia no calendário de hoje e o mínimo de cada conjunto (dia e livre). */
export const PALAVRAS_DO_DIA = 500
export const MINIMO = 400

/**
 * A pasta principal do repositório. Uma cópia de trabalho (`git worktree`, em .claude/worktrees/) não
 * tem o que está fora do git, mas sabe onde mora o `.git` de todas. Sem git: a própria pasta.
 */
export function pastaPrincipal(raiz = RAIZ) {
  try {
    const opcoes = { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    return dirname(resolve(raiz, execFileSync('git', ['rev-parse', '--git-common-dir'], opcoes).trim()))
  } catch {
    return resolve(raiz)
  }
}

export const caminhoDoCalendario = (raiz = RAIZ) => join(pastaPrincipal(raiz), ARQUIVO)

/* ---------------------------------------------------------------- Ler e escrever */

export const escreverCalendario = ({ primeiroDia, palavras }) => `# Palavra do dia do Letras: SEGREDO, fora do git. A cópia é a do OneDrive.
# A 1ª palavra é a do primeiro dia, a 2ª a do dia seguinte, e assim por diante. Ao acabar, recomeça.
# NUNCA mude a ordem nem apague linha. Palavra nova só no fim. Palavra ruim: troque na mesma linha.
primeiro dia: ${primeiroDia}
${palavras.join('\n')}
`

/** Lê o calendário e confere tudo o que o app precisa. Lança um erro que diz a linha e o conserto. */
export function lerCalendario(texto, sorteaveis) {
  const conhecidas = new Set(sorteaveis)
  const vistas = new Map()
  let primeiroDia = null
  texto.split(/\r?\n/).forEach((bruta, i) => {
    const linha = bruta.trim()
    const erro = (motivo) => new Error(`calendario.txt, linha ${i + 1}: ${motivo}`)
    if (!linha || linha.startsWith('#')) return
    if (primeiroDia === null) {
      const data = linha.match(/^primeiro dia: (.+)$/)?.[1]
      if (!dataValida(data)) throw erro('esperava "primeiro dia: AAAA-MM-DD".')
      primeiroDia = data
      return
    }
    const palavra = linha.normalize('NFC')
    // Uma cópia de trabalho atrasada também cai aqui, e o arquivo é um só para todas: trocar a palavra por
    // causa dela mudaria o dia de todo mundo.
    if (!conhecidas.has(palavra))
      throw erro('a palavra não está em sorteaveis.ts. Cópia do projeto atrasada? Traga o `main`. Senão, troque nesta mesma linha.')
    if (vistas.has(palavra)) throw erro(`repete a linha ${vistas.get(palavra)}.`)
    vistas.set(palavra, i + 1)
  })
  if (primeiroDia === null) throw new Error('calendario.txt está vazio.')
  const palavras = [...vistas.keys()]
  const livres = sorteaveis.length - palavras.length
  if (palavras.length < MINIMO || livres < MINIMO)
    throw new Error(`calendario.txt: ${palavras.length} do dia e ${livres} livres; o mínimo é ${MINIMO} de cada.`)
  return { tipo: 'oficial', primeiroDia, palavras }
}

/** Embaralha uma cópia. `sorteio(n)` devolve um inteiro de 0 a n − 1. */
export function embaralhar(lista, sorteio) {
  const l = [...lista]
  for (let i = l.length - 1; i > 0; i--) {
    const j = sorteio(i + 1)
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}

/** Para quem não tem o arquivo (uma cópia baixada do repositório): serve para jogar, não para publicar. */
export function calendarioDeExemplo(sorteaveis) {
  let s = 2026
  const sorteio = (n) => (s = (s * 48271) % 2147483647) % n
  return { tipo: 'exemplo', primeiroDia: '2026-01-01', palavras: embaralhar(sorteaveis, sorteio).slice(0, PALAVRAS_DO_DIA) }
}

/** O calendário deste computador, ou o de exemplo. */
export function carregarCalendario(sorteaveis, raiz = RAIZ) {
  const caminho = caminhoDoCalendario(raiz)
  return existsSync(caminho) ? lerCalendario(readFileSync(caminho, 'utf8'), sorteaveis) : calendarioDeExemplo(sorteaveis)
}

/* ---------------------------------------------------------------- Os módulos do app */

const AVISO = `// GERADO por \`npm run palavra:dia\` e FORA DO GIT: não edite, não publique no repositório.
// Vem de ${ARQUIVO} (docs/jogos/palavra-design.md, 9.5).
`

/** Quebra os números em linhas de até 100 letras. */
function emLinhas(numeros) {
  const linhas = ['']
  for (const n of numeros)
    if (linhas.at(-1).length + String(n).length + 2 > 100) linhas.push(`${n},`)
    else linhas[linhas.length - 1] += `${linhas.at(-1) ? ' ' : ''}${n},`
  return linhas.map((l) => `  ${l}`).join('\n')
}

/** `dia.ts` e `livre.ts`. Só números e marcas: ninguém lê a palavra de amanhã sem querer. */
export function montarModulos({ tipo, primeiroDia, palavras }, sorteaveis) {
  const posicao = new Map(sorteaveis.map((p, i) => [p, i]))
  const doDia = new Set(palavras)
  const marcas = sorteaveis.map((p) => (doDia.has(p) ? '0' : '1')).join('')
  return {
    'dia.ts': `${AVISO}
/** 'exemplo': sem o calendário verdadeiro. O deploy é recusado. */
export const CALENDARIO: 'oficial' | 'exemplo' = '${tipo}';
export const PRIMEIRO_DIA = '${primeiroDia}';

/** A palavra de cada dia, como posição em SORTEAVEIS (sorteaveis.ts). */
export const DIA: readonly number[] = [
${emLinhas(palavras.map((p) => posicao.get(p)))}
];
`,
    'livre.ts': `${AVISO}import { SORTEAVEIS } from './sorteaveis';

// Uma marca para cada sorteável, na ordem da lista: 1 é do jogo livre e da corrida; 0 é do dia.
const MARCAS =
  '${marcas}';

export const LIVRE: readonly string[] = SORTEAVEIS.filter((_, i) => MARCAS[i] === '1');
`,
  }
}

/* ---------------------------------------------------------------- A impressão digital */

/** Resume as palavras dos primeiros `dias` dias. Só entram dias que já passaram: não entrega nada. */
export function impressaoDigital({ primeiroDia, palavras }, dias) {
  const hash = createHash('sha256').update(primeiroDia)
  for (let d = 0; d < dias; d++)
    hash.update(` ${chave(palavras[posicaoDoDia(somarDias(primeiroDia, d), primeiroDia, palavras.length)])}`)
  return { primeiroDia, dias, sha256: hash.digest('hex') }
}

/** Quantos dias do calendário já passaram: o de hoje ainda não conta. */
export const diasPassados = ({ primeiroDia }, hoje) => Math.max(0, diasEntre(primeiroDia, hoje))

/* ---------------------------------------------------------------- A trava do deploy */

/** A impressão vai para o git: guardar a cada deploy só criaria conflito entre ramos. */
const DIAS_PARA_GRAVAR_DE_NOVO = 30

/** Por que não publicar, em frases; lista vazia: pode. `modulos`: os que estão no projeto agora. */
export function motivosParaNaoPublicar({ calendario, modulos, guardada, sorteaveis }) {
  if (calendario.tipo !== 'oficial')
    return ['falta ferramentas/palavra/privado/calendario.txt: com o de exemplo, a palavra do dia mudaria para todo mundo.']
  const motivos = []
  for (const [nome, texto] of Object.entries(montarModulos(calendario, sorteaveis)))
    if (modulos[nome] !== texto) motivos.push(`${nome} não saiu do calendário de agora: rode \`npm run build\` de novo.`)
  if (guardada && impressaoDigital(calendario, guardada.dias).sha256 !== guardada.sha256)
    motivos.push(
      `os ${guardada.dias} primeiros dias não são os que já foram ao ar: o calendario.txt foi trocado ou mexido. ` +
        'Traga de volta o certo (histórico de versões do OneDrive). Se a troca foi de propósito: `npm run palavra:trava -- --refazer`.',
    )
  return motivos
}

/** A impressão a guardar depois de um deploy, ou null se a guardada ainda serve. */
export function impressaoNova(calendario, guardada, hoje) {
  const dias = diasPassados(calendario, hoje)
  const desde = guardada ? guardada.dias + DIAS_PARA_GRAVAR_DE_NOVO : 1
  return dias >= desde ? impressaoDigital(calendario, dias) : null
}
