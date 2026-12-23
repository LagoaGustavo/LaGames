import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { SORTEAVEIS } from '../../src/games/palavra/palavras/sorteaveis.ts'
import {
  calendarioDeExemplo,
  caminhoDoCalendario,
  carregarCalendario,
  diasPassados,
  escreverCalendario,
  impressaoDigital,
  impressaoNova,
  lerCalendario,
  montarModulos,
  motivosParaNaoPublicar,
  pastaPrincipal,
} from './calendario.mjs'

// Nenhum teste lê o calendário verdadeiro: aqui ele é sempre inventado, e as falhas podem ir para a tela.
const inventado = (mudar = (l) => l, primeiroDia = '2026-12-22') =>
  lerCalendario(escreverCalendario({ primeiroDia, palavras: mudar(SORTEAVEIS.slice(100, 600)) }), SORTEAVEIS)
const trocar = (lista, i, j) => lista.with(i, lista[j]).with(j, lista[i])

const pastas = []
const pastaNova = () => pastas[pastas.push(realpathSync(mkdtempSync(join(tmpdir(), 'letras-')))) - 1]
afterAll(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true })))

describe('ler o calendário', () => {
  it('o que se escreve é o que se lê, também com o fim de linha do Windows', () => {
    const dados = { primeiroDia: '2026-12-22', palavras: SORTEAVEIS.slice(0, 500) }
    const texto = escreverCalendario(dados)
    expect(lerCalendario(texto, SORTEAVEIS)).toEqual({ tipo: 'oficial', ...dados })
    expect(lerCalendario(texto.replaceAll('\n', '\r\n'), SORTEAVEIS)).toEqual({ tipo: 'oficial', ...dados })
  })

  it('para com a linha e o motivo quando algo não serve', () => {
    const palavras = SORTEAVEIS.slice(0, 500)
    const ler = (p, primeiroDia = '2026-12-22') => lerCalendario(escreverCalendario({ primeiroDia, palavras: p }), SORTEAVEIS)
    expect(() => lerCalendario('', SORTEAVEIS)).toThrow('vazio')
    expect(() => lerCalendario(palavras.join('\n'), SORTEAVEIS)).toThrow('linha 1: esperava "primeiro dia')
    expect(() => ler(palavras, '2026-02-30')).toThrow('esperava "primeiro dia')
    expect(() => ler(palavras.with(2, 'gatos'))).toThrow('linha 7: a palavra não está em sorteaveis.ts')
    // Numa cópia atrasada a palavra ainda vale: o erro não a mostra, e o primeiro conselho é atualizar a cópia.
    expect(() => ler(palavras.with(2, 'gatos'))).not.toThrow('gatos')
    expect(() => ler(palavras.with(2, 'gatos'))).toThrow('Traga o `main`')
    expect(() => ler(palavras.with(2, palavras[0]))).toThrow('linha 7: repete a linha 5')
    expect(() => ler(palavras.slice(0, 399))).toThrow('399 do dia')
    expect(() => ler(SORTEAVEIS.slice(0, SORTEAVEIS.length - 399))).toThrow('399 livres')
  })
})

describe('os módulos do app', () => {
  /** Roda o módulo gerado sem o TypeScript: basta tirar os tipos e o import. */
  const abrir = (modulos) =>
    new Function(
      'SORTEAVEIS',
      `${Object.values(modulos).join('\n').replace(/^import .*$/gm, '').replaceAll('export ', '').replace(/: (readonly \w+\[\]|'oficial' \| 'exemplo')/g, '')}
      return { CALENDARIO, PRIMEIRO_DIA, DIA, LIVRE }`,
    )(SORTEAVEIS)

  it('DIA guarda posições, na ordem do calendário; LIVRE é o resto, em ordem alfabética', () => {
    const calendario = inventado((l) => l.toReversed())
    const m = abrir(montarModulos(calendario, SORTEAVEIS))
    expect(m.CALENDARIO).toBe('oficial')
    expect(m.PRIMEIRO_DIA).toBe('2026-12-22')
    expect(m.DIA.map((i) => SORTEAVEIS[i])).toEqual(calendario.palavras)
    expect(m.LIVRE).toEqual([...SORTEAVEIS.slice(0, 100), ...SORTEAVEIS.slice(600)])
  })

  it('nenhuma palavra do dia aparece escrita', () => {
    const texto = Object.values(montarModulos(inventado(), SORTEAVEIS)).join('')
    const escritas = new Set(texto.toLowerCase().match(/[a-zà-ÿ]+/g))
    expect(SORTEAVEIS.slice(100, 600).filter((p) => escritas.has(p))).toEqual([])
  })

  it('a lista pode crescer sem trocar o dia de ninguém', () => {
    const calendario = inventado()
    const maior = ['aaaaa', ...SORTEAVEIS]
    expect(abrir(montarModulos(calendario, maior)).DIA.map((i) => maior[i])).toEqual(calendario.palavras)
  })

  it('o de exemplo é sempre o mesmo, com 400 ou mais de cada lado', () => {
    const exemplo = calendarioDeExemplo(SORTEAVEIS)
    expect(exemplo).toEqual(calendarioDeExemplo(SORTEAVEIS))
    expect(exemplo.tipo).toBe('exemplo')
    expect(new Set(exemplo.palavras).size).toBe(500)
  })

  it('as listas todas pesam até 30 KB com gzip', () => {
    const noJogo = (nome) => readFileSync(new URL(`../../src/games/palavra/palavras/${nome}`, import.meta.url))
    const gerados = Object.values(montarModulos(calendarioDeExemplo(SORTEAVEIS), SORTEAVEIS))
    const textos = [noJogo('aceitas.ts'), noJogo('sorteaveis.ts'), noJogo('leitor.ts'), ...gerados]
    expect(textos.reduce((soma, t) => soma + gzipSync(t, { level: 9 }).length, 0)).toBeLessThanOrEqual(30 * 1024)
  })
})

describe('a pasta principal', () => {
  const git = (pasta, ...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: pasta, stdio: 'pipe' })

  it('numa cópia de trabalho do repositório, acha o mesmo calendário', () => {
    const principal = pastaNova()
    const copia = join(pastaNova(), 'copia')
    git(principal, 'init', '-q')
    git(principal, 'commit', '-q', '--allow-empty', '-m', 'inicio')
    git(principal, 'worktree', 'add', '-q', copia)
    expect(realpathSync(pastaPrincipal(copia))).toBe(principal)
    expect(realpathSync(pastaPrincipal(principal))).toBe(principal)
    expect(carregarCalendario(SORTEAVEIS, copia).tipo).toBe('exemplo')

    const caminho = caminhoDoCalendario(principal)
    mkdirSync(dirname(caminho), { recursive: true })
    writeFileSync(caminho, escreverCalendario(inventado()))
    expect(carregarCalendario(SORTEAVEIS, copia)).toEqual(inventado())
    expect(carregarCalendario(SORTEAVEIS, principal)).toEqual(inventado())
    // Abre o git várias vezes: num computador ocupado, passa dos 5 s que o Vitest espera.
  }, 60_000)

  it('fora do git, é a própria pasta', () => {
    const solta = pastaNova()
    expect(pastaPrincipal(solta)).toBe(solta)
  })
})

describe('a impressão digital', () => {
  it('muda se um dia que já passou mudar; não olha os que ainda vêm', () => {
    const guardada = impressaoDigital(inventado(), 40)
    const depois = (mudar) => impressaoDigital(inventado(mudar), 40).sha256 === guardada.sha256
    expect(depois((l) => l)).toBe(true)
    expect(depois((l) => trocar(l, 40, 41))).toBe(true)
    expect(depois((l) => [...l, SORTEAVEIS[0]])).toBe(true)
    expect(depois((l) => trocar(l, 38, 39))).toBe(false)
    expect(depois((l) => l.with(0, SORTEAVEIS[0]))).toBe(false)
    expect(impressaoDigital(inventado(undefined, '2026-12-23'), 40).sha256).not.toBe(guardada.sha256)
  })

  it('depois da volta completa, acrescentar palavra trocaria dias que já passaram', () => {
    const guardada = impressaoDigital(inventado(), 501)
    expect(impressaoDigital(inventado(), 501)).toEqual(guardada)
    expect(impressaoDigital(inventado((l) => [...l, SORTEAVEIS[0]]), 501).sha256).not.toBe(guardada.sha256)
  })

  it('só conta os dias que já passaram, e se renova de mês em mês', () => {
    const calendario = inventado()
    expect(diasPassados(calendario, '2026-12-01')).toBe(0)
    expect(diasPassados(calendario, '2026-12-22')).toBe(0)
    expect(impressaoNova(calendario, null, '2026-12-22')).toBeNull()
    const primeira = impressaoNova(calendario, null, '2026-12-23')
    expect(primeira.dias).toBe(1)
    expect(impressaoNova(calendario, primeira, '2027-01-21')).toBeNull()
    expect(impressaoNova(calendario, primeira, '2027-01-22').dias).toBe(31)
    expect(impressaoNova(calendario, impressaoDigital(calendario, 60), '2027-01-01')).toBeNull() // relógio atrasado
  })
})

describe('a trava do deploy', () => {
  const pedir = (calendario, resto = {}) =>
    motivosParaNaoPublicar({ calendario, modulos: montarModulos(calendario, SORTEAVEIS), guardada: null, sorteaveis: SORTEAVEIS, ...resto })

  it('com o calendário certo, deixa passar', () => {
    const calendario = inventado()
    expect(pedir(calendario)).toEqual([])
    expect(pedir(calendario, { guardada: impressaoDigital(calendario, 90) })).toEqual([])
    expect(pedir(inventado((l) => trocar(l, 200, 201)), { guardada: impressaoDigital(calendario, 90) })).toEqual([])
  })

  it('recusa com o de exemplo', () => {
    expect(pedir(calendarioDeExemplo(SORTEAVEIS))).toEqual([expect.stringContaining('falta ferramentas/palavra/privado/calendario.txt')])
  })

  it('recusa módulo que não veio do calendário de agora, e módulo que falta', () => {
    const calendario = inventado()
    const deExemplo = montarModulos(calendarioDeExemplo(SORTEAVEIS), SORTEAVEIS)
    expect(pedir(calendario, { modulos: deExemplo })).toHaveLength(2)
    expect(pedir(calendario, { modulos: { ...montarModulos(calendario, SORTEAVEIS), 'dia.ts': null } })).toEqual([expect.stringContaining('dia.ts')])
  })

  it('recusa um calendário sorteado de novo ou fora de ordem', () => {
    const guardada = impressaoDigital(inventado(), 10)
    expect(pedir(inventado((l) => l.toReversed()), { guardada })).toEqual([expect.stringContaining('os 10 primeiros dias')])
    expect(pedir(inventado((l) => trocar(l, 3, 300)), { guardada })).toHaveLength(1)
  })
})
