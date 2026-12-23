// `npm run palavra:dia`: escreve palavras/dia.ts e palavras/livre.ts a partir do calendário. Roda
// sozinho antes de dev, test, cobertura e checar (e, por eles, de build, previa e deploy).

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { SORTEAVEIS } from '../../src/games/palavra/palavras/sorteaveis.ts'
import { caminhoDoCalendario, carregarCalendario, montarModulos } from './calendario.mjs'

const calendario = carregarCalendario(SORTEAVEIS)
for (const [nome, texto] of Object.entries(montarModulos(calendario, SORTEAVEIS))) {
  const arquivo = new URL(`../../src/games/palavra/palavras/${nome}`, import.meta.url)
  // Só grava o que mudou: não acorda o vite nem o OneDrive à toa.
  if (!existsSync(arquivo) || readFileSync(arquivo, 'utf8') !== texto) writeFileSync(arquivo, texto)
}

const { tipo, palavras } = calendario
console.log(`Letras: calendário ${tipo}, ${palavras.length} palavras do dia e ${SORTEAVEIS.length - palavras.length} livres.`)
if (tipo === 'exemplo') console.log(`Não achei ${caminhoDoCalendario()}. Dá para jogar e testar; o deploy vai ser recusado.`)
