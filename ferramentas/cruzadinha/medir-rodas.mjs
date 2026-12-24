// Um pedaço da tabela de rodas (gerar.mjs): gera de verdade, com 3 sementes, até a roda não aguentar mais.
import { parentPort, workerData } from 'node:worker_threads'
import { MENOS_PALAVRAS, abrirAcervo, dispor, gerar, maisPalavras } from './privado/motor.mjs'

const acervo = abrirAcervo(workerData.acervo)
parentPort.postMessage(workerData.letras.map((l) => {
  const roda = acervo.roda(l)
  let max = 0
  if (dispor(roda, 7717)) for (let q = MENOS_PALAVRAS; q <= maisPalavras(l.length); q++) { if ([1, 2, 3].every((s) => gerar(roda, q, s * 7717))) max = q; else break }
  return [l, max]
}))
