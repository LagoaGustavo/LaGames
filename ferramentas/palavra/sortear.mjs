// Sorteia o calendário da palavra do dia. É para rodar UMA vez na vida do jogo: se o arquivo já existe,
// recusa. Outro sorteio trocaria a palavra do dia de todo mundo. Não mostra nenhuma palavra.
//
//   node ferramentas/palavra/sortear.mjs AAAA-MM-DD     (o primeiro dia)

import { randomInt } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { dataValida } from '../../src/games/palavra/motor/dia.ts'
import { SORTEAVEIS } from '../../src/games/palavra/palavras/sorteaveis.ts'
import { caminhoDoCalendario, embaralhar, escreverCalendario, lerCalendario, PALAVRAS_DO_DIA } from './calendario.mjs'

const [primeiroDia] = process.argv.slice(2)
if (!dataValida(primeiroDia)) {
  console.error('Uso: node ferramentas/palavra/sortear.mjs AAAA-MM-DD')
  process.exit(2)
}

const caminho = caminhoDoCalendario()
const texto = escreverCalendario({ primeiroDia, palavras: embaralhar(SORTEAVEIS, randomInt).slice(0, PALAVRAS_DO_DIA) })
lerCalendario(texto, SORTEAVEIS)
mkdirSync(dirname(caminho), { recursive: true })
try {
  writeFileSync(caminho, texto, { flag: 'wx' }) // wx: falha se já existe
} catch (erro) {
  if (erro.code !== 'EEXIST') throw erro
  console.error(`${caminho} já existe. O calendário é sorteado uma vez só: nada foi mudado.`)
  process.exit(1)
}
console.log(`${PALAVRAS_DO_DIA} palavras do dia sorteadas a partir de ${primeiroDia}, em ${caminho}`)
