/**
 * Sorteio criptográfico da sala (docs/jogos/truco-design.md, 7.7, mudança 1): o
 * `aleatorio` que o servidor entrega às regras, no lugar de `Math.random`. Mesma
 * forma, `() => number` em [0, 1): as regras não mudam.
 *
 * Roda no Worker e no Node dos testes (os dois têm `crypto.getRandomValues`).
 */

/** Quantos `Uint32` cada chamada a `preencher` sorteia de uma vez (2 por número: 128 números). */
const TAMANHO_DO_LOTE = 256;
const DOIS_A_26 = 2 ** 26;
const DOIS_A_53 = 2 ** 53;

/**
 * Cria um sorteador com o seu próprio lote guardado. Cada número junta 53 bits de
 * dois `Uint32` (27 do primeiro, 26 do segundo), a precisão inteira de um `number`:
 * `((a >>> 5) × 2²⁶ + (b >>> 6)) / 2⁵³`, sempre em [0, 1).
 * `preencher` enche o lote com sorteios; trocado só nos testes.
 */
export function criarAleatorioSeguro(
  preencher: (lote: Uint32Array<ArrayBuffer>) => void = (lote) => crypto.getRandomValues(lote),
): () => number {
  const lote = new Uint32Array(TAMANHO_DO_LOTE);
  let proximo = TAMANHO_DO_LOTE; // vazio: o primeiro número enche o lote
  return () => {
    if (proximo >= TAMANHO_DO_LOTE) {
      preencher(lote);
      proximo = 0;
    }
    const a = lote[proximo] >>> 5;
    const b = lote[proximo + 1] >>> 6;
    proximo += 2;
    return (a * DOIS_A_26 + b) / DOIS_A_53;
  };
}

/** O sorteio da sala: o Worker passa este onde antes passava `Math.random`. */
export const aleatorioSeguro = criarAleatorioSeguro();
