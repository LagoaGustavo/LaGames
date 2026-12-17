/**
 * Avaliador: resolve o puzzle como uma pessoa, um passo por vez, sempre com a técnica mais
 * simples que avança (a ordem de TECNICAS), e mede a dificuldade (estudo 4.1):
 * - teto: a técnica mais difícil que foi necessária (define o nível);
 * - pontos: soma por passo, no estilo do HoDoKu, com a primeira vez de cada técnica em dobro;
 * - folga: quantas jogadas simples havia, em média, nos primeiros passos.
 *
 * Quem não fecha com as técnicas que conhecemos sai com nivel null (o gerador descarta).
 */
import * as geo from './geometria';
import type { Grade } from './geometria';
import * as tecnicas from './tecnicas';
import type { Estado, IdDaTecnica, Nivel, Passo, Tecnica } from './tecnicas';

// Cópias locais do que os laços quentes usam (o porquê está em solucoes.ts).
const { UNIDADES, VIZINHOS, bit, contarBits } = geo;
const { TECNICAS, criarEstado } = tecnicas;

/** A folga é medida nos primeiros 25 passos (Pelánek usa de 20 a 30; estudo 4.1). */
export const PASSOS_DA_FOLGA = 25;

export interface Avaliacao {
  /** Fechou só com as técnicas. */
  resolvido: boolean;
  /** O nível da técnica mais difícil usada; null se não fechou. Grade já cheia: 1. */
  nivel: Nivel | null;
  /** A técnica mais difícil usada (null se nenhum passo). */
  teto: IdDaTecnica | null;
  passos: number;
  pontos: number;
  /** Média de células com um único disponível (nu ou escondido) nos primeiros passos. */
  folga: number;
  /** Quantas vezes cada técnica foi usada. */
  usos: Partial<Record<IdDaTecnica, number>>;
}

export interface OpcoesDaAvaliacao {
  /** As técnicas permitidas, na ordem de tentativa (padrão: todas). */
  tecnicas?: readonly Tecnica[];
  /** Chamada a cada passo, ANTES de aplicá-lo, com o estado em que ele foi achado. */
  aoPassar?: (passo: Passo, estado: Estado) => void;
}

/** Aplica o passo: coloca o número (tirando-o dos vizinhos) e risca as eliminações. */
export function aplicarPasso(estado: Estado, passo: Passo): void {
  if (passo.colocar) {
    const { celula, digito } = passo.colocar;
    estado.valores[celula] = digito;
    estado.candidatos[celula] = 0;
    estado.vazias--;
    const fora = ~bit(digito);
    for (const v of VIZINHOS[celula]) estado.candidatos[v] &= fora;
  }
  if (passo.eliminar) {
    for (const { celula, mascara } of passo.eliminar) estado.candidatos[celula] &= ~mascara;
  }
}

/** Quantas células têm agora um único (nu ou escondido): a folga de um momento. */
function jogadasSimples(estado: Estado): number {
  const contadas = new Uint8Array(81);
  let n = 0;
  for (let i = 0; i < 81; i++) {
    if (contarBits(estado.candidatos[i]) === 1) {
      contadas[i] = 1;
      n++;
    }
  }
  for (const unidade of UNIDADES) {
    let uma = 0;
    let duas = 0;
    for (const i of unidade) {
      duas |= uma & estado.candidatos[i];
      uma |= estado.candidatos[i];
    }
    const unicos = uma & ~duas;
    if (!unicos) continue;
    for (const i of unidade) {
      if (!contadas[i] && estado.candidatos[i] & unicos) {
        contadas[i] = 1;
        n++;
      }
    }
  }
  return n;
}

/**
 * Avalia um puzzle (a grade não muda). Feito para puzzles de solução única: o retângulo
 * único só vale com ela.
 */
export function avaliar(pistas: Grade, opcoes: OpcoesDaAvaliacao = {}): Avaliacao {
  const lista = opcoes.tecnicas ?? TECNICAS;
  const estado = criarEstado(pistas);
  const usos: Partial<Record<IdDaTecnica, number>> = {};
  let passos = 0;
  let pontos = 0;
  let ordemDoTeto = -1;
  let somaDaFolga = 0;
  let medidas = 0;

  while (estado.vazias > 0) {
    if (medidas < PASSOS_DA_FOLGA) {
      somaDaFolga += jogadasSimples(estado);
      medidas++;
    }
    let k = 0;
    let passo: Passo | null = null;
    for (; k < lista.length && !passo; k++) passo = lista[k].buscar(estado);
    if (!passo) break;
    k--; // o laço avançou um a mais depois de achar
    opcoes.aoPassar?.(passo, estado);
    aplicarPasso(estado, passo);
    const t = lista[k];
    const vezes = usos[t.id] ?? 0;
    usos[t.id] = vezes + 1;
    pontos += vezes ? t.pontos : 2 * t.pontos;
    passos++;
    // O teto é a de maior nível; no mesmo nível, a que vem depois na lista. Assim o nível
    // fica certo mesmo com uma lista fora da ordem por nível.
    if (ordemDoTeto < 0 || t.nivel > lista[ordemDoTeto].nivel || (t.nivel === lista[ordemDoTeto].nivel && k > ordemDoTeto)) {
      ordemDoTeto = k;
    }
  }

  const resolvido = estado.vazias === 0;
  const teto = ordemDoTeto >= 0 ? lista[ordemDoTeto] : null;
  return {
    resolvido,
    nivel: resolvido ? (teto?.nivel ?? 1) : null,
    teto: teto?.id ?? null,
    passos,
    pontos,
    folga: medidas ? somaDaFolga / medidas : 0,
    usos,
  };
}
