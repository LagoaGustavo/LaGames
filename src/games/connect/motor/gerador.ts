/**
 * O gerador: cada casa começa sozinha; caminhos vizinhos se fundem pelas pontas, em ordem sorteada,
 * até sobrar o número de pares pedido. Guarda as pontas e pergunta ao cérebro se a solução é única
 * e qual é o nível. Não serve: sorteia outra. O limite é por tentativas, nunca por tempo.
 */
import { mulberry32, type Sorteio } from './aleatorio';
import { Cerebro } from './cerebro';
import { MENOR_CAMINHO, faseDe, vizinhasDe, type Tamanho } from './geometria';
import { CRITERIOS, PARES, nivelDaNota, type Nivel } from './niveis';

export interface Resultado {
  n: Tamanho;
  /** O nível de verdade (abaixo do pedido só se a busca bateu no teto de tentativas). */
  nivel: Nivel;
  nota: number;
  solucao: number[][];
  tentativas: number;
}

export interface Busca {
  /** Uma tentativa. null: não serviu; chame de novo. */
  tentar(): Resultado | null;
}

/** Tentativas em cada nível antes de aceitar um mais fácil do mesmo tamanho. */
export const TETO_DE_TENTATIVAS = 3000;
const VOLTAS = 60;

/** Cobre o tabuleiro com `pares` caminhos que não encostam neles mesmos, ou null. */
export function cobrir(n: number, pares: number, sorteio: Sorteio, menor = MENOR_CAMINHO): number[][] | null {
  const viz = vizinhasDe(n);
  const total = n * n;
  const dono = new Int16Array(total);
  const caminhos: (number[] | null)[] = [];
  for (let i = 0; i < total; i++) {
    dono[i] = i;
    caminhos.push([i]);
  }
  let quantos = total;

  const encostos = (casa: number, caminho: number) => {
    let soma = 0;
    for (const v of viz[casa]) if (dono[v] === caminho) soma++;
    return soma;
  };
  const fundir = (i: number, j: number) => {
    const a = dono[i];
    const b = dono[j];
    if (a === b) return;
    const ca = caminhos[a]!;
    const cb = caminhos[b]!;
    if ((ca[0] !== i && ca[ca.length - 1] !== i) || (cb[0] !== j && cb[cb.length - 1] !== j)) return;
    let soma = 0;
    for (const casa of cb) soma += encostos(casa, a);
    if (soma !== 1) return; // os dois só podem se encostar no ponto da emenda
    if (ca[ca.length - 1] !== i) ca.reverse();
    if (cb[0] !== j) cb.reverse();
    for (const casa of cb) {
      dono[casa] = a;
      ca.push(casa);
    }
    caminhos[b] = null;
    quantos--;
  };

  const divisas: [number, number][] = [];
  for (let i = 0; i < total; i++) for (const v of viz[i]) if (v > i) divisas.push([i, v]);
  const passada = () => {
    for (let i = divisas.length - 1; i > 0; i--) {
      const j = Math.floor(sorteio() * (i + 1));
      const t = divisas[i];
      divisas[i] = divisas[j];
      divisas[j] = t;
    }
    for (const [a, b] of divisas) {
      if (quantos <= pares) break;
      fundir(a, b);
    }
  };

  passada();
  for (let volta = 0; volta < VOLTAS; volta++) {
    if (quantos < pares) return null;
    if (quantos === pares && caminhos.every((c) => !c || c.length >= menor)) return caminhos.filter((c) => c !== null);
    // Empacou: passa pontas sorteadas para o caminho vizinho e tenta fundir de novo.
    for (let m = 0; m < total; m++) {
      const i = Math.floor(sorteio() * total);
      const a = dono[i];
      const ca = caminhos[a]!;
      const noComeco = ca[0] === i;
      if (!noComeco && ca[ca.length - 1] !== i) continue;
      const j = viz[i][Math.floor(sorteio() * viz[i].length)];
      const b = dono[j];
      if (b === a) continue;
      const cb = caminhos[b]!;
      const peloComeco = cb[0] === j;
      if ((!peloComeco && cb[cb.length - 1] !== j) || encostos(i, b) !== 1) continue;
      if (ca.length === 1) {
        caminhos[a] = null;
        quantos--;
      } else if (noComeco) ca.shift();
      else ca.pop();
      if (peloComeco) cb.unshift(i);
      else cb.push(i);
      dono[i] = b;
    }
    passada();
  }
  return null;
}

const cerebros = new Map<number, Cerebro>();
export function cerebroDe(n: number): Cerebro {
  let c = cerebros.get(n);
  if (!c) cerebros.set(n, (c = new Cerebro(n)));
  return c;
}

/** A busca com um sorteador já em andamento (o desafio do dia sorteia antes o tamanho e o nível). */
export function buscaComSorteio(n: Tamanho, pedido: Nivel, sorteio: Sorteio, teto = TETO_DE_TENTATIVAS): Busca {
  const [minimo, maximo] = PARES[n];
  let tentativas = 0;
  return {
    tentar() {
      // A cada `teto` tentativas sem sucesso, desce um nível; no Fácil, insiste.
      const nivel = Math.max(1, pedido - Math.floor(tentativas / teto)) as Nivel;
      tentativas++;
      const pares = minimo + Math.floor(sorteio() * (maximo - minimo + 1));
      const solucao = cobrir(n, pares, sorteio);
      if (!solucao) return null;
      const nota = cerebroDe(n).resolver(faseDe(n, solucao).pares, CRITERIOS[nivel].ate);
      if (nota === null || nivelDaNota(nota) !== nivel) return null;
      return { n, nivel, nota, solucao, tentativas };
    },
  };
}

export function criarBusca(n: Tamanho, nivel: Nivel, semente: number): Busca {
  return buscaComSorteio(n, nivel, mulberry32(semente));
}

export function terminarBusca(busca: Busca): Resultado {
  for (;;) {
    const r = busca.tentar();
    if (r) return r;
  }
}
