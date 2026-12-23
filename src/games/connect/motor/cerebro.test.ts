import { describe, expect, it } from 'vitest';
import { embaralhar, mulberry32, type Sorteio } from './aleatorio';
import { ABERTA, Cerebro, FECHADA, PASSA, type Valor } from './cerebro';
import { TAMANHOS, faseDe, vizinhasDe, type Caminho, type Par, type Tamanho } from './geometria';
import { cobrir, criarBusca, terminarBusca } from './gerador';
import { PARES, niveisDe } from './niveis';

/** Rodadas longas só à mão: CONNECT_LONGO=1 npx vitest run src/games/connect/motor. */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.CONNECT_LONGO === '1';
/** Com a cobertura ligada fica várias vezes mais lento. */
const PESADO = { timeout: LONGO ? 1_800_000 : 60_000 };

/* ------------------------------------------------------------------ O contador independente */

/** A partir daqui o número é um fio solto; abaixo, é o fio de uma cor (1, 2…). */
const SOLTO = 64;

/**
 * Conta TODAS as soluções (casas todas cheias) sem usar nada do cérebro: programação dinâmica de
 * fronteira, casa por casa. O estado diz que fio desce em cada coluna e, na última posição, qual
 * segue para a direita. Veio de prototipos/ligar-pontos/contar.mjs.
 */
function contarSolucoes(n: number, pares: readonly Par[]): number {
  const peca = new Int32Array(n * n);
  pares.forEach((par, k) => par.forEach((casa) => (peca[casa] = k + 1)));
  const vazio = String.fromCharCode(...new Array<number>(n + 1).fill(0));
  let mapa = new Map([[vazio, 1]]);

  for (let casa = 0; casa < n * n; casa++) {
    const x = casa % n;
    const temDireita = x < n - 1;
    const temBaixo = casa < n * n - n;
    const daqui = peca[casa];
    const proximo = new Map<string, number>();

    for (const [texto, vezes] of mapa) {
      const fios = Array.from(texto, (letra) => letra.charCodeAt(0));
      const esquerda = fios[n];
      const cima = fios[x];
      const chega = esquerda || cima;
      fios[n] = 0;
      fios[x] = 0;

      const guardar = (paraDireita: number, paraBaixo: number) => {
        const estado = [...fios];
        estado[n] = paraDireita;
        estado[x] = paraBaixo;
        // Renumera os fios soltos na ordem em que aparecem: estados iguais ficam com o mesmo texto.
        const nomes = new Map<number, number>();
        const chave = estado.map((fio) => {
          if (fio < SOLTO) return fio;
          if (!nomes.has(fio)) nomes.set(fio, SOLTO + nomes.size);
          return nomes.get(fio)!;
        });
        const c = String.fromCharCode(...chave);
        proximo.set(c, (proximo.get(c) ?? 0) + vezes);
      };
      /** A outra ponta do fio solto passa a ser `novo`. */
      const trocar = (solto: number, novo: number) => {
        fios[fios.indexOf(solto)] = novo;
        guardar(0, 0);
      };

      if (daqui) {
        if (esquerda && cima) continue;
        if (!chega) {
          if (temDireita) guardar(daqui, 0);
          if (temBaixo) guardar(0, daqui);
        } else if (chega >= SOLTO) trocar(chega, daqui);
        else if (chega === daqui) guardar(0, 0);
      } else if (!chega) {
        if (temDireita && temBaixo) guardar(SOLTO + 63, SOLTO + 63);
      } else if (!esquerda || !cima) {
        if (temDireita) guardar(chega, 0);
        if (temBaixo) guardar(0, chega);
      } else if (esquerda < SOLTO && cima < SOLTO) {
        if (esquerda === cima) guardar(0, 0);
      } else if (esquerda < SOLTO) trocar(cima, esquerda);
      else if (cima < SOLTO) trocar(esquerda, cima);
      else if (esquerda !== cima) trocar(esquerda, cima); // iguais: fechariam um círculo
    }
    mapa = proximo;
  }
  return mapa.get(vazio) ?? 0;
}

/** Busca exaustiva e boba, só para tabuleiros pequenos: confere o contador. */
function contarNaForcaBruta(n: number, pares: readonly Par[]): number {
  const viz = vizinhasDe(n);
  const cheia = new Array<boolean>(n * n).fill(false);
  for (const par of pares) for (const casa of par) cheia[casa] = true;
  let total = 0;
  const andar = (k: number, casa: number) => {
    for (const v of viz[casa]) {
      if (v === pares[k][1]) {
        if (k + 1 < pares.length) andar(k + 1, pares[k + 1][0]);
        else if (cheia.every(Boolean)) total++;
      } else if (!cheia[v]) {
        cheia[v] = true;
        andar(k, v);
        cheia[v] = false;
      }
    }
  };
  andar(0, pares[0][0]);
  return total;
}

/* ------------------------------------------------------------------ Apoio */

function cobertura(n: number, pares: number, sorteio: Sorteio): number[][] {
  for (let i = 0; i < 1000; i++) {
    const solucao = cobrir(n, pares, sorteio);
    if (solucao) return solucao;
  }
  throw new Error(`Não dá para cobrir o ${n}×${n} com ${pares} caminhos.`);
}

const paresAoAcaso = (n: Tamanho, sorteio: Sorteio) => PARES[n][0] + Math.floor(sorteio() * (PARES[n][1] - PARES[n][0] + 1));

function ligacoesDe(cerebro: Cerebro, solucao: readonly Caminho[]): Set<number> {
  const certas = new Set<number>();
  for (const c of solucao) for (let j = 1; j < c.length; j++) certas.add(cerebro.ligacao(c[j - 1], c[j]));
  return certas;
}

/** Tudo o que o desfazer precisa devolver. */
function retrato(c: Cerebro): string {
  return [c.valor, c.falta, c.livre, c.outra, c.cor, [c.abertas]].map((lista) => lista.join()).join('|');
}

/** As 8 posições do tabuleiro: girar e espelhar. */
const POSICOES: readonly ((x: number, y: number, u: number) => [number, number])[] = [
  (x, y) => [x, y],
  (x, y, u) => [u - y, x],
  (x, y, u) => [u - x, u - y],
  (x, y, u) => [y, u - x],
  (x, y, u) => [u - x, y],
  (x, y, u) => [x, u - y],
  (x, y) => [y, x],
  (x, y, u) => [u - y, u - x],
];

function mudar(n: number, pares: readonly Par[], posicao: number, sorteio: Sorteio): Par[] {
  const nova = (casa: number) => {
    const [x, y] = POSICOES[posicao](casa % n, Math.floor(casa / n), n - 1);
    return y * n + x;
  };
  const mudados = pares.map(([a, b]): Par => (sorteio() < 0.5 ? [nova(a), nova(b)] : [nova(b), nova(a)]));
  return embaralhar(mudados, sorteio);
}

/* ------------------------------------------------------------------ Testes */

describe('o contador independente', () => {
  it('concorda com a força bruta em tabuleiros pequenos', PESADO, () => {
    const sorteio = mulberry32(31);
    const vistos = new Set<number>();
    for (const [n, minimo, maximo, vezes] of [[3, 2, 3, 60], [4, 3, 5, 150], [5, 3, 6, LONGO ? 1000 : 120]]) {
      for (let i = 0; i < vezes; i++) {
        const pares = minimo + Math.floor(sorteio() * (maximo - minimo + 1));
        const { pares: fase } = faseDe(n, cobertura(n, pares, sorteio));
        const total = contarNaForcaBruta(n, fase);
        expect(contarSolucoes(n, fase)).toBe(total);
        vistos.add(Math.min(total, 3));
      }
    }
    expect([...vistos].sort((a, b) => a - b)).toEqual([1, 2, 3]); // viu fases de 1, 2 e 3 ou mais soluções
  });

  it('também acerta quando não há solução', () => {
    const pares: Par[] = [[0, 8], [2, 6]]; // as diagonais se cruzam
    expect(contarNaForcaBruta(3, pares)).toBe(0);
    expect(contarSolucoes(3, pares)).toBe(0);
  });
});

describe('uma solução só', () => {
  const COMBINACOES = TAMANHOS.flatMap((n) => niveisDe(n).map((nivel) => [n, nivel] as const));

  it.each(COMBINACOES)('lado %i, nível %i: toda fase tem exatamente uma solução', PESADO, (n, nivel) => {
    for (let semente = 0; semente < (LONGO ? 300 : 4); semente++) {
      const { solucao } = terminarBusca(criarBusca(n, nivel, semente));
      expect(contarSolucoes(n, faseDe(n, solucao).pares), `semente ${semente}`).toBe(1);
    }
  });

  it('sem filtro: nenhuma fase com 2 ou mais soluções passa, nem sem teto', PESADO, () => {
    const sorteio = mulberry32(32);
    for (const n of TAMANHOS) {
      const cerebro = new Cerebro(n);
      let varias = 0;
      let aceitas = 0;
      for (let i = 0; i < (LONGO ? 3000 : n === 5 ? 200 : 60); i++) {
        const { pares } = faseDe(n, cobertura(n, paresAoAcaso(n, sorteio), sorteio));
        const total = contarSolucoes(n, pares);
        const nota = cerebro.resolver(pares, Infinity);
        if (total > 1) {
          varias++;
          expect(nota).toBeNull();
        }
        if (nota !== null) {
          aceitas++;
          expect(total).toBe(1);
        }
      }
      expect(varias).toBeGreaterThan(5);
      expect(aceitas).toBeGreaterThan(5);
    }
  });

  it('quando fecha, as ligações com caminho são as da solução', () => {
    const sorteio = mulberry32(33);
    const cerebro = new Cerebro(6);
    let fechou = 0;
    for (let i = 0; i < 60; i++) {
      const solucao = cobertura(6, 6, sorteio);
      if (cerebro.resolver(faseDe(6, solucao).pares, 6) === null) continue;
      const certas = ligacoesDe(cerebro, solucao);
      cerebro.valor.forEach((v, e) => expect(v).toBe(certas.has(e) ? PASSA : FECHADA));
      fechou++;
    }
    expect(fechou).toBeGreaterThan(10);
  });

  it('fase impossível não é aceita', () => {
    // As cores se cruzam: já nas regras diretas.
    expect(new Cerebro(3).resolver([[0, 8], [2, 6]], Infinity)).toBeNull();
    // Pintado de xadrez, sobra casa de uma cor só: nenhum caminho cobre.
    const cerebro = new Cerebro(4);
    let impossiveis = 0;
    const sorteio = mulberry32(34);
    for (let i = 0; i < 400; i++) {
      const casas = embaralhar(Array.from({ length: 16 }, (_, c) => c), sorteio);
      const pares: Par[] = [[casas[0], casas[1]], [casas[2], casas[3]]];
      if (contarSolucoes(4, pares) > 0) continue;
      impossiveis++;
      expect(cerebro.resolver(pares, Infinity)).toBeNull();
    }
    expect(impossiveis).toBeGreaterThan(100);
  });
});

describe('a nota', () => {
  it('não muda girando, espelhando, trocando a ordem das cores e as pontas', PESADO, () => {
    const sorteio = mulberry32(35);
    const notas = new Set<number | null>();
    for (const n of TAMANHOS) {
      const cerebro = new Cerebro(n);
      for (let i = 0; i < (LONGO ? 500 : 14); i++) {
        const { pares } = faseDe(n, cobertura(n, paresAoAcaso(n, sorteio), sorteio));
        const nota = cerebro.resolver(pares, 12);
        notas.add(nota);
        for (let posicao = 0; posicao < 8; posicao++) {
          expect(cerebro.resolver(mudar(n, pares, posicao, sorteio), 12), `${n}: ${JSON.stringify(pares)}, posição ${posicao}`).toBe(nota);
        }
      }
    }
    expect(notas.size).toBeGreaterThan(5);
  });

  it('é a menor com que a fase fecha: com um a menos de teto, não fecha', PESADO, () => {
    const sorteio = mulberry32(36);
    const cerebro = new Cerebro(6);
    let comNota = 0;
    for (let i = 0; i < 120; i++) {
      const { pares } = faseDe(6, cobertura(6, 5, sorteio));
      const nota = cerebro.resolver(pares, Infinity);
      if (!nota) continue;
      comNota++;
      expect(cerebro.resolver(pares, nota)).toBe(nota);
      expect(cerebro.resolver(pares, nota - 1)).toBeNull();
    }
    expect(comNota).toBeGreaterThan(20);
  });

  it('0 quando as regras diretas bastam', () => {
    const { pares } = faseDe(3, [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);
    expect(new Cerebro(3).resolver(pares, 0)).toBe(0);
  });
});

describe('as regras nunca concluem errado', () => {
  /**
   * Vale até para fases com várias soluções: a que serviu para montar a fase não pode ser negada
   * nem pelas regras diretas, nem por suposição, em nenhum ponto do caminho.
   */
  it('nada nega a solução que montou a fase, e supor não deixa rastro', PESADO, () => {
    const sorteio = mulberry32(37);
    for (const n of TAMANHOS) {
      const cerebro = new Cerebro(n);
      for (let i = 0; i < (LONGO ? 300 : 10); i++) {
        const solucao = cobertura(n, paresAoAcaso(n, sorteio), sorteio);
        const certas = ligacoesDe(cerebro, solucao);
        const certo = (e: number): Valor => (certas.has(e) ? PASSA : FECHADA);
        const errado = (e: number): Valor => (certas.has(e) ? FECHADA : PASSA);
        cerebro.preparar(faseDe(n, solucao).pares);
        expect(cerebro.concluir()).toBe(true);
        while (cerebro.abertas) {
          const antes = retrato(cerebro);
          const abertas: number[] = [];
          cerebro.valor.forEach((v, e) => {
            if (v !== ABERTA) expect(v).toBe(certo(e));
            else abertas.push(e);
          });
          for (const e of abertas) {
            expect(cerebro.supor(e, certo(e))).toBe(0);
            const sem = cerebro.supor(e, errado(e));
            for (const teto of [1, 2, 4]) expect(cerebro.supor(e, errado(e), teto)).toBe(sem <= teto ? sem : 0);
          }
          expect(retrato(cerebro)).toBe(antes);
          // Revela uma ligação certa e segue.
          const e = abertas[Math.floor(sorteio() * abertas.length)];
          expect(cerebro.marcar(e, certo(e))).toBe(true);
          expect(cerebro.concluir()).toBe(true);
        }
        expect(cerebro.falta.every((f) => f === 0)).toBe(true);
      }
    }
  });

  it('as contas de cada casa batem com as ligações marcadas', () => {
    const sorteio = mulberry32(38);
    const cerebro = new Cerebro(7);
    const { pares } = faseDe(7, cobertura(7, 6, sorteio));
    const pecas = new Map(pares.flatMap(([a, b], k) => [[a, k + 1], [b, k + 1]] as const));
    cerebro.preparar(pares);
    cerebro.concluir();
    for (let i = 0; i < cerebro.casas; i++) {
      const passam = cerebro.de[i].filter((e) => cerebro.valor[e] === PASSA).length;
      expect(cerebro.livre[i]).toBe(cerebro.de[i].filter((e) => cerebro.valor[e] === ABERTA).length);
      expect(cerebro.falta[i]).toBe((pecas.has(i) ? 1 : 2) - passam);
      if (cerebro.falta[i] === 0) continue;
      // Anda pelo trecho até a outra ponta: a cor e a "outra" têm de ser as de lá.
      let [veio, casa] = [-1, i];
      for (;;) {
        const segue = vizinhasDe(7)[casa].find((v) => v !== veio && cerebro.valor[cerebro.ligacao(casa, v)] === PASSA);
        if (segue === undefined) break;
        [veio, casa] = [casa, segue];
      }
      expect(cerebro.cor[i]).toBe(pecas.get(casa) ?? 0);
      expect(cerebro.outra[i]).toBe(pecas.has(casa) ? -1 : casa);
    }
    expect(cerebro.abertas).toBe(cerebro.valor.filter((v) => v === ABERTA).length);
  });
});

describe('marcar e supor, caso a caso', () => {
  const novo = (n: number, pares: readonly Par[]) => {
    const cerebro = new Cerebro(n);
    cerebro.preparar(pares);
    return cerebro;
  };

  it('repetir a marca vale; o contrário dela é trombada', () => {
    const c = novo(4, [[0, 15]]);
    const e = c.ligacao(5, 6);
    expect(c.marcar(e, PASSA)).toBe(true);
    expect(c.marcar(e, PASSA)).toBe(true);
    expect(c.marcar(e, FECHADA)).toBe(false);
    expect(c.tropeco).toEqual({ tipo: 'trombada', casa: 5 });
  });

  it('não junta duas cores, não fecha círculo e não passa de duas ligações', () => {
    const c = novo(4, [[0, 15], [1, 14]]);
    expect(c.marcar(c.ligacao(0, 1), PASSA)).toBe(false);
    for (const [a, b] of [[5, 6], [6, 10], [10, 9]]) expect(c.marcar(c.ligacao(a, b), PASSA)).toBe(true);
    expect(c.impossivel(c.ligacao(9, 5))).toBe(true); // o quadradinho
    expect(c.impossivel(c.ligacao(6, 7))).toBe(true); // a 6 já tem as duas
    expect(c.impossivel(c.ligacao(9, 8))).toBe(false);
  });

  it('diz por que deu errado: presa', () => {
    const c = novo(4, [[1, 15]]);
    expect(c.supor(c.ligacao(0, 4), FECHADA)).toBe(1); // o canto 0 fica com uma saída só
    expect(c.tropeco).toEqual({ tipo: 'presa', casa: 0 });
  });

  /** Uma parede no meio do 8×8, em pé ou deitada, menos a última passagem; devolve essa passagem. */
  const parede = (c: Cerebro, emPe: boolean) => {
    const passagens = Array.from({ length: 8 }, (_, i) => (emPe ? c.ligacao(i * 8 + 3, i * 8 + 4) : c.ligacao(24 + i, 32 + i)));
    const ultima = passagens.splice(4, 1)[0];
    for (const e of passagens) c.marcar(e, FECHADA);
    return ultima;
  };

  it('diz por que deu errado: separa um par, com a menor cor', () => {
    const c = novo(8, [[17, 18], [25, 30], [41, 46]]); // o primeiro par fica todo de um lado
    expect(c.supor(parede(c, true), FECHADA)).toBe(1);
    expect(c.tropeco).toEqual({ tipo: 'separa', cor: 1 });
  });

  it('diz por que deu errado: chão sem cor', () => {
    const c = novo(8, [[41, 46]]); // a metade de cima fica sem peça
    expect(c.supor(parede(c, false), FECHADA)).toBe(1);
    expect(c.tropeco).toEqual({ tipo: 'semCor', casa: 0 });
  });

  it('depois de um erro, a fase seguinte começa limpa', () => {
    const c = new Cerebro(3);
    const { pares } = faseDe(3, [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);
    c.resolver([[0, 8], [2, 6]], Infinity);
    expect(c.resolver(pares, 0)).toBe(0);
  });
});
