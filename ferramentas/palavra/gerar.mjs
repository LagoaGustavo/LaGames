// Gera as duas listas de palavras do jogo: o que se pode tentar (aceitas) e o que pode ser a
// resposta (sorteáveis). Não usa dependência nenhuma. As fontes ficam fora do repositório: os
// endereços e as impressões digitais estão em fontes.json, e as licenças em CREDITOS.md.
//
//   node ferramentas/palavra/gerar.mjs <pasta das fontes>              grava as listas e relatorio.md
//   node ferramentas/palavra/gerar.mjs <pasta das fontes> --conferir   não grava: acusa diferença
//
// As listas vão direto para o jogo (src/games/palavra/palavras/): uma cópia só no repositório.
// A mesma entrada dá sempre a mesma saída, byte a byte.

import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { alfabetica, filtrarAceitas, filtrarSorteaveis, NUMEROS } from './criterios.mjs'
import { chave, lerFontes } from './fontes.mjs'
import { codificar, decodificar } from './formato.mjs'
import { lerListas } from './listas.mjs'
import { escreverRelatorio } from './relatorio.mjs'
import { moduloAceitas, moduloLeitor, moduloSorteaveis } from './modulos.mjs'

const [pasta, opcao] = process.argv.slice(2)
if (!pasta || (opcao && opcao !== '--conferir')) {
  console.error('Uso: node ferramentas/palavra/gerar.mjs <pasta das fontes> [--conferir]')
  process.exit(2)
}

const listas = lerListas()
const fontes = lerFontes(pasta, NUMEROS.tamanho)
const aceitas = filtrarAceitas(fontes, listas)
const sorteio = filtrarSorteaveis(aceitas.doVero, aceitas.d, listas)
const palavras = [...aceitas.aceitas.values()].sort(alfabetica)

/** O que não pode acontecer de jeito nenhum. Um erro só já impede de gravar. */
function conferir() {
  const erros = []
  const exigir = (ok, texto) => ok || erros.push(texto)
  const { sorteaveis } = sorteio
  const entre = (n, [min, max]) => n >= min && n <= max

  exigir(entre(palavras.length, NUMEROS.aceitas), `aceitas fora da faixa: ${palavras.length}`)
  exigir(entre(sorteaveis.length, NUMEROS.sorteaveis), `sorteáveis fora da faixa: ${sorteaveis.length}`)
  exigir(new Set(sorteaveis.map(chave)).size === sorteaveis.length, 'há sorteáveis com a mesma chave')
  for (const p of sorteaveis) {
    exigir(aceitas.aceitas.get(chave(p)) === p, `${p} é sorteável, mas não está nas aceitas`)
    exigir(!listas.evitar(chave(p)), `${p} é sorteável e está em evitar.txt`)
  }
  for (const k of listas.bloqueadas) exigir(!aceitas.aceitas.has(k), `${k} está bloqueada e entrou`)
  for (const p of aceitas.repetidas) erros.push(`${p} está em acrescentadas.txt sem precisar`)

  // Uma decisão que não muda nada é sinal de engano: palavra trocada ou critério que mudou.
  const caiuEm = new Map(sorteio.passos.flatMap((s) => s.cairam.map((p) => [chave(p), s.id])))
  for (const k of listas.saem.keys())
    exigir(caiuEm.get(k) === 'S10', `excecoes.txt tira ${k}, que já cai em ${caiuEm.get(k) ?? 'nenhum'}`)
  for (const [k, id] of listas.ficam)
    exigir(
      !caiuEm.has(k) && sorteio.passos.find((s) => s.id === id).perdoadas.some((p) => chave(p) === k),
      `excecoes.txt perdoa ${k} em ${id} sem efeito (cai em ${caiuEm.get(k) ?? 'nenhum'})`,
    )

  const grafias = new Set(palavras)
  const { canarios } = listas
  for (const p of canarios.sorteio) exigir(sorteaveis.includes(p), `canário: ${p} deveria ser sorteável`)
  for (const p of canarios.palpite) {
    exigir(aceitas.aceitas.has(chave(p)), `canário: ${p} deveria ser aceita`)
    exigir(!sorteaveis.some((s) => chave(s) === chave(p)), `canário: ${p} não podia ser sorteável`)
  }
  for (const p of canarios.fora)
    exigir(!grafias.has(p) && (p !== chave(p) || !aceitas.aceitas.has(p)), `canário: ${p} não podia ser aceita`)

  const volta = decodificar(codificar(palavras)).sort(alfabetica)
  exigir(volta.join() === palavras.join(), 'o formato compacto não devolve a mesma lista')
  return erros
}

const erros = conferir()
if (erros.length) {
  console.error(`Nada foi gravado. ${erros.length} problema(s):\n- ${erros.join('\n- ')}`)
  process.exit(1)
}

const modulos = {
  'aceitas.ts': moduloAceitas(codificar(palavras), palavras.length),
  'sorteaveis.ts': moduloSorteaveis(sorteio.sorteaveis),
  'leitor.ts': moduloLeitor(),
}
const pesos = Object.entries(modulos).map(([nome, texto]) => ({
  nome,
  bytes: Buffer.byteLength(texto),
  gzip: gzipSync(texto, { level: 9 }).length,
}))
const saidas = { ...modulos, 'relatorio.md': escreverRelatorio({ aceitas, sorteio, listas, palavras, pesos }) }

const LISTAS_DO_JOGO = '../../src/games/palavra/palavras/'
const onde = (nome) => new URL(nome in modulos ? LISTAS_DO_JOGO + nome : `./${nome}`, import.meta.url)
if (opcao === '--conferir') {
  const semCr = (t) => t.replaceAll('\r\n', '\n') // o git do Windows troca o fim de linha
  const mudou = Object.entries(saidas).filter(([nome, t]) => semCr(readFileSync(onde(nome), 'utf8')) !== t)
  console.log(mudou.length ? `Diferente do gravado: ${mudou.map(([n]) => n).join(', ')}` : 'Igual ao gravado.')
  process.exitCode = mudou.length ? 1 : 0
} else {
  for (const [nome, texto] of Object.entries(saidas)) writeFileSync(onde(nome), texto)
}
console.log(`${palavras.length} aceitas, ${sorteio.sorteaveis.length} sorteáveis.`)
for (const { nome, bytes, gzip } of pesos) console.log(`${nome}: ${bytes} bytes, ${gzip} com gzip`)
