// `npm run palavra:trava`: a conferência entre o build e o `wrangler deploy`. Sem ela, um computador
// sem o calendário, ou com outro no lugar, trocaria a palavra do dia de todo mundo.
//
//   npm run palavra:trava                  confere; se algo não bate, o deploy para aqui
//   npm run palavra:trava -- --gravar      depois do deploy: guarda a impressão digital dos dias passados
//   npm run palavra:trava -- --refazer     guarda de novo, depois de trocar DE PROPÓSITO um dia que já passou

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dataLocal } from '../../src/core/data.ts'
import { SORTEAVEIS } from '../../src/games/palavra/palavras/sorteaveis.ts'
import { carregarCalendario, impressaoNova, motivosParaNaoPublicar } from './calendario.mjs'

const opcao = process.argv[2]
const arquivo = new URL('./impressao.json', import.meta.url)
const ler = (url) => (existsSync(url) ? readFileSync(url, 'utf8') : null)
const noJogo = (nome) => ler(new URL(`../../src/games/palavra/palavras/${nome}`, import.meta.url))
const calendario = carregarCalendario(SORTEAVEIS)
const guardada = opcao === '--refazer' ? null : JSON.parse(ler(arquivo) ?? 'null')
const modulos = { 'dia.ts': noJogo('dia.ts'), 'livre.ts': noJogo('livre.ts') }

const motivos = motivosParaNaoPublicar({ calendario, modulos, guardada, sorteaveis: SORTEAVEIS })
if (motivos.length) {
  console.error(`DEPLOY RECUSADO (Letras):\n- ${motivos.join('\n- ')}`)
  process.exit(1)
}
if (opcao === '--gravar' || opcao === '--refazer') {
  const nova = impressaoNova(calendario, guardada, dataLocal(new Date()))
  if (nova) writeFileSync(arquivo, `${JSON.stringify(nova, null, 2)}\n`)
  if (nova) console.log(`Letras: impressão de ${nova.dias} dias guardada em impressao.json. Leve no próximo commit.`)
  else console.log(guardada ? 'Letras: a impressão guardada ainda serve.' : 'Letras: nenhum dia do calendário passou ainda; a impressão digital fica para o próximo deploy.')
} else console.log(`Letras: calendário oficial conferido (${guardada?.dias ?? 0} dias com impressão guardada).`)
