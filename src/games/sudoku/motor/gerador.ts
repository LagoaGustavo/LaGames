/**
 * Gerador: uma grade completa sorteada e, dela, um puzzle com solução única.
 *
 * Determinístico: o mesmo sorteador (mesma semente) dá sempre o mesmo resultado, e
 * a ordem dos sorteios é a do protótipo (prototipos/sudoku/generator.mjs), que deu
 * os números medidos no estudo. Mudar essa ordem muda os puzzles: sobe o ALGORITMO.
 *
 * criarBusca acha um puzzle de um nível (niveis.ts), uma tentativa por chamada: o Worker
 * chama em laço e a tela, se precisar, uma por vez, com o mesmo resultado (design 7.6).
 */
import * as aleatorio from './aleatorio';
import type { Sorteio } from './aleatorio';
import { avaliar } from './avaliador';
import * as geo from './geometria';
import type { Grade } from './geometria';
import { CRITERIOS, serveParaONivel } from './niveis';
import * as solucoes from './solucoes';
import type { IdDaTecnica, Nivel } from './tecnicas';

// Cópias locais do que os laços quentes usam (o porquê está em solucoes.ts).
const { CAIXA, COLUNA, LINHA, TODOS, contarBits, contarPistas, digitoDoBit, textoDaGrade } = geo;
const { embaralhar, mulberry32 } = aleatorio;
const { contarSolucoes } = solucoes;

/** Uma grade 9×9 completa e válida, sorteada. */
export function gerarGrade(sorteio: Sorteio): Grade {
  const g = new Int8Array(81);
  const linhas = new Int32Array(9);
  const colunas = new Int32Array(9);
  const caixas = new Int32Array(9);
  const vazias = new Int32Array(81);
  for (let i = 0; i < 81; i++) vazias[i] = i;

  function preencher(k: number): boolean {
    if (k === 81) return true;
    // MRV com desempate sorteado, para não favorecer sempre as mesmas células
    let melhorK = k;
    let melhorMascara = 0;
    let melhorQtd = 10;
    for (let t = k; t < 81; t++) {
      const i = vazias[t];
      const m = TODOS & ~(linhas[LINHA[i]] | colunas[COLUNA[i]] | caixas[CAIXA[i]]);
      const qtd = contarBits(m);
      if (qtd < melhorQtd || (qtd === melhorQtd && sorteio() < 0.5)) {
        melhorQtd = qtd;
        melhorK = t;
        melhorMascara = m;
        if (qtd === 0) return false;
      }
    }
    const troca = vazias[k];
    vazias[k] = vazias[melhorK];
    vazias[melhorK] = troca;
    const i = vazias[k];
    const l = LINHA[i];
    const c = COLUNA[i];
    const cx = CAIXA[i];
    // os candidatos em ordem sorteada
    const candidatos: number[] = [];
    for (let m = melhorMascara; m; m &= m - 1) candidatos.push(m & -m);
    embaralhar(candidatos, sorteio);
    for (const b of candidatos) {
      g[i] = digitoDoBit(b);
      linhas[l] |= b;
      colunas[c] |= b;
      caixas[cx] |= b;
      if (preencher(k + 1)) return true;
      linhas[l] ^= b;
      colunas[c] ^= b;
      caixas[cx] ^= b;
    }
    g[i] = 0;
    vazias[melhorK] = vazias[k];
    vazias[k] = troca;
    return false;
  }

  // Uma grade vazia sempre se completa: o "false" acima só desfaz ramos sem saída.
  preencher(0);
  return g;
}

export interface OpcoesDePistas {
  /** Simetria de 180°: as células i e 80 − i saem juntas (a 40, o centro, sai sozinha). */
  simetria: boolean;
  /** Para de tirar ao chegar a este número de pistas (sem alvo, o puzzle fica mínimo). */
  alvo?: number;
}

export interface PuzzleGerado {
  pistas: Grade;
  /** Quantas vezes a unicidade foi conferida (medida de custo). */
  checagens: number;
}

/**
 * Tira pistas da solução em ordem sorteada; cada retirada só fica se a solução
 * continuar única. Sem alvo, o resultado é mínimo: nenhuma pista (ou par simétrico,
 * com simetria) pode sair sem abrir uma segunda solução. A solução recebida não muda.
 */
export function tirarPistas(solucao: Grade, sorteio: Sorteio, opcoes: OpcoesDePistas): PuzzleGerado {
  const pistas = Int8Array.from(solucao);
  const grupos: number[][] = [];
  if (opcoes.simetria) {
    for (let i = 0; i <= 40; i++) grupos.push(i === 40 ? [40] : [i, 80 - i]);
  } else {
    for (let i = 0; i < 81; i++) grupos.push([i]);
  }
  embaralhar(grupos, sorteio);
  const alvo = opcoes.alvo ?? 0;
  let restantes = contarPistas(pistas);
  let checagens = 0;
  for (const grupo of grupos) {
    if (alvo && restantes - grupo.length < alvo) continue;
    for (const i of grupo) pistas[i] = 0;
    checagens++;
    if (contarSolucoes(pistas, 2) !== 1) {
      for (const i of grupo) pistas[i] = solucao[i];
    } else {
      restantes -= grupo.length;
      if (alvo && restantes <= alvo) break;
    }
  }
  return { pistas, checagens };
}

/* ------------------------------------------------------ Busca por nível */

/**
 * Quantas tentativas cada nível tem (o pior caso medido, em 500 buscas por nível, foi 179,
 * no Difícil). Ao chegar aqui, a busca
 * continua no nível de baixo com a mesma sequência de sorteios; no Fácil ela segue até achar.
 * Contado em tentativas, não em tempo: todo celular chega ao mesmo ponto (design 7.6).
 */
export const TETO_DE_TENTATIVAS = 2000;

export interface Metricas {
  /** Quantas tentativas a busca fez, somando os níveis. */
  tentativas: number;
  pistas: number;
  /** Quantas vezes a unicidade foi conferida no puzzle aceito. */
  checagens: number;
  /** A técnica mais difícil usada. */
  teto: IdDaTecnica | null;
  passos: number;
  pontos: number;
  folga: number;
}

/** Um puzzle pronto, em texto de 81 caracteres ('.' nos vazios), pronto para o save. */
export interface Resultado {
  pistas: string;
  solucao: string;
  /** O nível do puzzle: o pedido, ou um abaixo dele se o teto de tentativas foi atingido. */
  nivel: Nivel;
  metricas: Metricas;
}

export interface Busca {
  /** Faz uma tentativa: o puzzle, se ela serviu; senão null. Depois de achar, devolve sempre o mesmo. */
  tentar(): Resultado | null;
}

/**
 * A busca de um puzzle do nível, com um sorteador já começado (o puzzle do dia sorteia o
 * nível antes). O teto só muda nos testes.
 */
export function buscaComSorteio(nivel: Nivel, sorteio: Sorteio, teto = TETO_DE_TENTATIVAS): Busca {
  let atual = nivel;
  let noNivel = 0;
  let tentativas = 0;
  let achado: Resultado | null = null;
  return {
    tentar() {
      if (achado) return achado;
      if (noNivel >= teto && atual > 1) {
        atual = (atual - 1) as Nivel;
        noNivel = 0;
      }
      noNivel++;
      tentativas++;
      const criterio = CRITERIOS[atual];
      const solucao = gerarGrade(sorteio);
      const { pistas, checagens } = tirarPistas(solucao, sorteio, { simetria: true, alvo: criterio.alvoDePistas });
      const avaliacao = avaliar(pistas, { tecnicas: criterio.permitidas });
      const n = contarPistas(pistas);
      if (!serveParaONivel(atual, avaliacao, n)) return null;
      const { teto: maisDificil, passos, pontos, folga } = avaliacao;
      achado = {
        pistas: textoDaGrade(pistas),
        solucao: textoDaGrade(solucao),
        nivel: atual,
        metricas: { tentativas, pistas: n, checagens, teto: maisDificil, passos, pontos, folga },
      };
      return achado;
    },
  };
}

/** A busca de um puzzle do nível pela semente (a da partida livre ou a do dia). */
export function criarBusca(nivel: Nivel, semente: number, teto = TETO_DE_TENTATIVAS): Busca {
  return buscaComSorteio(nivel, mulberry32(semente), teto);
}

/** Tenta até achar (no Worker, ou nos testes). */
export function terminarBusca(busca: Busca): Resultado {
  for (;;) {
    const r = busca.tentar();
    if (r) return r;
  }
}

/** O puzzle do nível para a semente, de uma vez. */
export function gerarPuzzle(nivel: Nivel, semente: number): Resultado {
  return terminarBusca(criarBusca(nivel, semente));
}
