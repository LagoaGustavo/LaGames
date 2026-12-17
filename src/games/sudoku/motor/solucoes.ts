/**
 * Contar soluções e resolver, por tentativa e erro com máscaras de bits.
 *
 * Sempre ramifica na célula vazia com menos candidatos (MRV) e para ao chegar ao
 * limite: limite 2 basta para provar que a solução é única.
 */
import * as geo from './geometria';
import type { Grade } from './geometria';

// Cópias locais do que o laço quente usa: nos testes (Vitest), cada uso direto de um
// import vira acesso a propriedade e deixa a busca várias vezes mais lenta.
const { CAIXA, COLUNA, LINHA, TODOS, contarBits, digitoDoBit } = geo;

/**
 * Quantas soluções a grade tem, contando no máximo até `limite`.
 * Pistas em conflito dão 0. Se `saida` vier, recebe a primeira solução achada.
 * A grade recebida não muda.
 */
export function contarSolucoes(grade: Grade, limite = 2, saida?: Grade): number {
  const g = Int8Array.from(grade);
  const linhas = new Int32Array(9);
  const colunas = new Int32Array(9);
  const caixas = new Int32Array(9);
  const vazias = new Int32Array(81);
  let n = 0;
  for (let i = 0; i < 81; i++) {
    const v = g[i];
    if (!v) {
      vazias[n++] = i;
      continue;
    }
    const b = 1 << (v - 1);
    if ((linhas[LINHA[i]] | colunas[COLUNA[i]] | caixas[CAIXA[i]]) & b) return 0;
    linhas[LINHA[i]] |= b;
    colunas[COLUNA[i]] |= b;
    caixas[CAIXA[i]] |= b;
  }
  let total = 0;

  function procurar(k: number): void {
    if (k === n) {
      total++;
      if (saida && total === 1) saida.set(g);
      return;
    }
    // MRV: a célula com menos candidatos entre vazias[k..n)
    let melhorK = k;
    let melhorMascara = 0;
    let melhorQtd = 10;
    for (let t = k; t < n; t++) {
      const i = vazias[t];
      const m = TODOS & ~(linhas[LINHA[i]] | colunas[COLUNA[i]] | caixas[CAIXA[i]]);
      const qtd = contarBits(m);
      if (qtd < melhorQtd) {
        melhorQtd = qtd;
        melhorK = t;
        melhorMascara = m;
        if (qtd <= 1) break;
      }
    }
    if (melhorQtd === 0) return; // beco sem saída
    const troca = vazias[k];
    vazias[k] = vazias[melhorK];
    vazias[melhorK] = troca;
    const i = vazias[k];
    const l = LINHA[i];
    const c = COLUNA[i];
    const cx = CAIXA[i];
    let m = melhorMascara;
    while (m) {
      const b = m & -m;
      m ^= b;
      g[i] = digitoDoBit(b);
      linhas[l] |= b;
      colunas[c] |= b;
      caixas[cx] |= b;
      procurar(k + 1);
      linhas[l] ^= b;
      colunas[c] ^= b;
      caixas[cx] ^= b;
      if (total >= limite) break;
    }
    g[i] = 0;
    vazias[melhorK] = vazias[k];
    vazias[k] = troca;
  }

  procurar(0);
  return total;
}

/** A solução da grade, se ela for única; null se não tiver solução ou tiver mais de uma. */
export function resolver(grade: Grade): Grade | null {
  const solucao = new Int8Array(81);
  return contarSolucoes(grade, 2, solucao) === 1 ? solucao : null;
}
