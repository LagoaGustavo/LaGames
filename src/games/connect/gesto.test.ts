/**
 * As regras do gesto: a tabela da seção 6.1 do estudo, a da seção 5 do design e movimentos ao acaso.
 */
import { describe, expect, it } from 'vitest';
import {
  atravessa,
  atual,
  comecar,
  cortando,
  efeitoDe,
  foiToque,
  interromper,
  ligado,
  mesmosCaminhos,
  mover,
  pecasDe,
  pontaDe,
  situacao,
  tocar,
  type Gesto,
} from './gesto';
import { mulberry32 } from './motor/aleatorio';
import { cobrir } from './motor/gerador';
import { continuo, faseDe, type Caminho, type Fase } from './motor/geometria';

const LONGO = import.meta.env.CONNECT_LONGO === '1';

/*
 * 4×4:   0  1  2  3      Telha (0) nas casas 0 e 3; Anil (1) em 4 e 7; Mostarda (2) em 8 e 15.
 *        4  5  6  7
 *        8  9 10 11
 *       12 13 14 15
 */
const FASE: Fase = { n: 4, pares: [[0, 3], [4, 7], [8, 15]] };
const VAZIO: readonly Caminho[] = [[], [], []];
const ANIL_LIGADO: readonly Caminho[] = [[], [4, 5, 6, 7], []];

/** Leva o dedo ao meio de cada casa, uma depois da outra. */
function ir(g: Gesto, ...casas: number[]): void {
  const { n } = g.fase;
  for (const casa of casas) mover(g, (casa % n) + 0.5, Math.floor(casa / n) + 0.5);
}

function pegar(caminhos: readonly Caminho[], casa: number, bloquear = false, fase = FASE): Gesto {
  const g = comecar(fase, caminhos, casa, { bloquear });
  if (!g) throw new Error(`nada para pegar na casa ${casa}`);
  return g;
}

describe('a situação do tabuleiro', () => {
  it('sabe de quem é cada peça', () => {
    expect([...pecasDe(FASE)].sort(([a], [b]) => a - b)).toEqual([[0, 0], [3, 0], [4, 1], [7, 1], [8, 2], [15, 2]]);
  });

  it('ligado vai de uma peça à outra, em qualquer sentido', () => {
    expect(ligado(FASE, 0, [0, 1, 2, 3])).toBe(true);
    expect(ligado(FASE, 0, [3, 2, 1, 0])).toBe(true);
    expect(ligado(FASE, 0, [0, 1, 2])).toBe(false);
    expect(ligado(FASE, 0, [3, 2])).toBe(false);
    expect(ligado(FASE, 0, [0])).toBe(false);
    expect(ligado(FASE, 0, [])).toBe(false);
  });

  it('as peças já contam como casas cheias', () => {
    const s = situacao(FASE, VAZIO);
    expect(s).toMatchObject({ cheias: 6, ligados: 0, pronto: false, sobrou: false });
    expect(s.vazias).toEqual([1, 2, 5, 6, 9, 10, 11, 12, 13, 14]);
  });

  it('avisa quando ligou tudo e sobrou chão', () => {
    const s = situacao(FASE, [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11, 15]]);
    expect(s).toEqual({ cheias: 13, vazias: [12, 13, 14], ligados: 3, pronto: false, sobrou: true });
  });

  it('pronto: tudo ligado e nenhuma casa vazia', () => {
    const fase = faseDe(3, [[0, 1, 2], [3, 4, 5, 8, 7, 6]]);
    expect(situacao(fase, [[0, 1, 2], [3, 4, 5, 8, 7, 6]])).toMatchObject({ pronto: true, sobrou: false });
    // Cheio, mas um caminho para antes da peça.
    expect(situacao(fase, [[0, 1, 2], [3, 4, 5, 8, 7]])).toMatchObject({ vazias: [], pronto: false, sobrou: false });
  });

  it('compara tabuleiros pelo que está riscado', () => {
    expect(mesmosCaminhos(ANIL_LIGADO, [[], [4, 5, 6, 7], []])).toBe(true);
    expect(mesmosCaminhos(ANIL_LIGADO, ANIL_LIGADO)).toBe(true);
    expect(mesmosCaminhos(ANIL_LIGADO, [[], [7, 6, 5, 4], []])).toBe(false);
    expect(mesmosCaminhos(ANIL_LIGADO, VAZIO)).toBe(false);
    expect(mesmosCaminhos(ANIL_LIGADO, [[]])).toBe(false);
  });
});

describe('o gesto (estudo, 6.1)', () => {
  it('só tocar, ou tremer o dedo na casa, não muda nada', () => {
    const cs = [[0, 1, 2, 3], [], []];
    for (const casa of [0, 1, 2, 3]) {
      const g = pegar(cs, casa);
      expect(atual(g)).toBe(cs);
      expect(mover(g, (casa % 4) + 0.9, 0.9)).toBe(false);
      expect(mover(g, (casa % 4) + 0.05, 0.05)).toBe(false);
      expect(atual(g)).toBe(cs);
    }
  });

  it('casa vazia não começa nada', () => {
    expect(comecar(FASE, VAZIO, 5)).toBeNull();
  });

  it('arrastar de uma peça começa o caminho e liga', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 1, 2);
    expect(atual(g)).toEqual([[0, 1, 2], [], []]);
    ir(g, 3);
    expect(ligado(FASE, 0, atual(g)[0])).toBe(true);
  });

  it('o caminho antigo da cor só sai quando o dedo entra em outra casa', () => {
    const cs = [[0, 1, 2], [], []];
    const g = pegar(cs, 3);
    expect(atual(g)).toBe(cs);
    ir(g, 7); // parede: não entrou em lugar nenhum
    expect(atual(g)).toBe(cs);
    ir(g, 3, 2);
    expect(atual(g)[0]).toEqual([3, 2]);
    ir(g, 3);
    expect(atual(g)).toBe(cs);
  });

  it('arrastar da ponta continua', () => {
    const g = pegar([[0, 1], [], []], 1);
    ir(g, 5);
    expect(atual(g)[0]).toEqual([0, 1, 5]);
  });

  it('arrastar do meio fica com o pedaço da peça de onde saiu', () => {
    const cs = [[0, 1, 2, 3], [], []];
    const g = pegar(cs, 2);
    ir(g, 6);
    expect(atual(g)[0]).toEqual([0, 1, 2, 6]);
    ir(g, 2);
    expect(atual(g)).toBe(cs);
  });

  it('voltar por cima recua, até sobrar só a peça', () => {
    const g = pegar([[0, 1, 2], [], []], 2);
    ir(g, 1);
    expect(atual(g)[0]).toEqual([0, 1]);
    ir(g, 0);
    expect(atual(g)[0]).toEqual([]);
  });

  it('cruzar o próprio caminho recua até o cruzamento', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 1, 2, 6, 5, 1);
    expect(atual(g)[0]).toEqual([0, 1]);
  });

  it('passar sobre outra cor corta; recuar devolve', () => {
    const cs = [[], [4, 5, 6], []];
    const g = pegar(cs, 0);
    ir(g, 1);
    expect(cortando(g)).toBe(false);
    ir(g, 2, 6);
    expect(atual(g)).toEqual([[0, 1, 2, 6], [4, 5], []]);
    expect(cortando(g)).toBe(true);
    ir(g, 2);
    expect(atual(g)).toEqual([[0, 1, 2], [4, 5, 6], []]);
    ir(g, 0);
    expect(atual(g)).toBe(cs);
  });

  it('cortar logo depois da peça não deixa um caminho de uma casa só', () => {
    const g = pegar([[], [4, 5, 6], []], 0);
    ir(g, 1, 5);
    expect(atual(g)[1]).toEqual([]);
  });

  it('num par ligado fica o pedaço mais comprido, preso à sua peça', () => {
    const g = pegar(ANIL_LIGADO, 0);
    ir(g, 1, 5);
    expect(atual(g)[1]).toEqual([7, 6]);
    ir(g, 6);
    expect(atual(g)[1]).toEqual([]);
    const outro = pegar(ANIL_LIGADO, 3);
    ir(outro, 2, 6);
    expect(atual(outro)[1]).toEqual([4, 5]);
  });

  it('a peça de outra cor é parede', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 4);
    expect(atual(g)).toBe(VAZIO);
  });

  it('soltar no meio guarda o que foi feito', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 1);
    const cs = atual(g);
    ir(pegar(cs, 1), 2);
    expect(cs).toEqual([[0, 1], [], []]);
  });

  it('interrompido: o traço fica, mas as outras cores voltam', () => {
    const g = pegar(ANIL_LIGADO, 0);
    ir(g, 1, 5, 9);
    expect(atual(g)[1]).toEqual([7, 6]);
    expect(interromper(g)).toEqual([[0, 1], [4, 5, 6, 7], []]);
  });

  it('interrompido sem ter cortado ninguém: fica tudo', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 1, 5);
    expect(interromper(g)[0]).toEqual([0, 1, 5]);
  });

  it('interrompido quando já saiu da peça cortando: volta tudo', () => {
    const cs = [[0, 1, 2, 3], [], [8, 9, 5, 6]];
    const g = pegar(cs, 7); // Anil
    ir(g, 6);
    expect(atual(g)[2]).toEqual([8, 9, 5]);
    expect(interromper(g)).toBe(cs);
  });

  it('com "bloquear", a outra cor vira parede', () => {
    const g = pegar(ANIL_LIGADO, 0, true);
    ir(g, 1, 5);
    expect(atual(g)).toEqual([[0, 1], [4, 5, 6, 7], []]);
  });

  it('com "bloquear", o próprio caminho antigo não atrapalha', () => {
    const g = pegar([[0, 1, 2], [], []], 3, true);
    ir(g, 2, 1);
    expect(atual(g)[0]).toEqual([3, 2, 1]);
  });
});

describe('o gesto (design, 5)', () => {
  it('só troca de casa depois de 12% além da divisa, na ida e na volta', () => {
    const g = pegar(VAZIO, 0);
    expect(mover(g, 1.11, 0.5)).toBe(false);
    expect(mover(g, 1.13, 0.5)).toBe(true);
    expect(mover(g, 0.89, 0.5)).toBe(false);
    expect(atual(g)[0]).toEqual([0, 1]);
    expect(mover(g, 0.87, 0.5)).toBe(true);
    expect(atual(g)).toBe(VAZIO);
  });

  it('a folga vale também na vertical', () => {
    const g = pegar([[0, 1], [], []], 1);
    expect(mover(g, 1.5, 1.11)).toBe(false);
    expect(mover(g, 1.5, 1.13)).toBe(true);
    expect(mover(g, 1.5, 0.89)).toBe(false);
    expect(mover(g, 1.5, 0.87)).toBe(true);
  });

  it('dedo rápido passa por todas as casas do meio', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 3);
    expect(atual(g)[0]).toEqual([0, 1, 2, 3]);
  });

  it('a reta do dedo anda sempre em ângulo reto', () => {
    expect(atravessa(4, 0.5, 0.5, 3.5, 0.5)).toEqual([1, 2, 3]);
    expect(atravessa(4, 3.5, 3.5, 3.5, 1.5)).toEqual([11, 7]);
    expect(atravessa(4, 0.5, 0.5, 2.5, 1.5)).toEqual([1, 5, 6]);
    expect(atravessa(4, 2.5, 1.5, 0.5, 0.5)).toEqual([5, 1, 0]);
    expect(atravessa(4, 1.2, 1.2, 1.8, 1.8)).toEqual([]);
  });

  it('na esquina escolhe o lado que não corta ninguém', () => {
    // Do canto de baixo da casa 1 até a 6, a reta passa pela 5, que é do Anil: o caminho vai pela 2.
    const g = comecar(FASE, [[0, 1], [4, 5], []], 1, { ponto: [1.1, 0.9] })!;
    mover(g, 2.3, 1.3);
    expect(atual(g)).toEqual([[0, 1, 2, 6], [4, 5], []]);
  });

  it('na esquina com os dois lados ocupados, segue a reta e corta', () => {
    const fase: Fase = { n: 4, pares: [[0, 15], [3, 12], [8, 13]] };
    const g = pegar([[], [3, 2, 1], [8, 4]], 0, false, fase);
    mover(g, 1.6, 1.5);
    expect(atual(g)[0]).toEqual([0, 1, 5]);
    expect(atual(g)[1]).toEqual([3, 2]);
    expect(atual(g)[2]).toEqual([8, 4]);
  });

  it('depois de contornar uma parede, a ponta alcança o dedo por casas vazias', () => {
    const fase: Fase = { n: 4, pares: [[0, 3], [1, 15]] };
    const g = pegar([[], []], 0, false, fase);
    ir(g, 1);
    expect(atual(g)[0]).toEqual([]);
    ir(g, 5);
    expect(atual(g)[0]).toEqual([0, 4, 5]);
  });

  it('mais de 3 casas para trás, a ponta espera', () => {
    const fase: Fase = { n: 4, pares: [[0, 3], [1, 15]] };
    const g = pegar([[], []], 0, false, fase);
    ir(g, 2);
    expect(atual(g)[0]).toEqual([]);
  });

  it('o atalho não passa por cima de ninguém', () => {
    const fase: Fase = { n: 4, pares: [[0, 3], [1, 15], [8, 11]] };
    const cs = [[], [], [8, 4]];
    const g = pegar(cs, 0, false, fase);
    ir(g, 1, 5);
    expect(atual(g)).toBe(cs);
  });

  it('par ligado não passa da peça; recuar o reabre', () => {
    const g = pegar(VAZIO, 0);
    ir(g, 3, 7, 11);
    expect(atual(g)[0]).toEqual([0, 1, 2, 3]);
    ir(g, 2);
    expect(atual(g)[0]).toEqual([0, 1, 2]);
  });

  it('dedo fora do tabuleiro conta na borda', () => {
    const g = pegar(VAZIO, 0);
    mover(g, 1.5, -3);
    expect(atual(g)[0]).toEqual([0, 1]);
    mover(g, 40, -3);
    expect(atual(g)[0]).toEqual([0, 1, 2, 3]);
  });

  it('usa o ponto em que o dedo encostou', () => {
    // Do canto de baixo da casa 1, a reta até 6 passa pela 5; do canto de cima, pela 2.
    const cs = [[0, 1], [], []];
    const baixo = comecar(FASE, cs, 1, { ponto: [1.1, 0.9] })!;
    mover(baixo, 2.3, 1.3);
    expect(atual(baixo)[0]).toEqual([0, 1, 5, 6]);
    const cima = comecar(FASE, cs, 1, { ponto: [1.9, 0.1] })!;
    mover(cima, 2.3, 1.3);
    expect(atual(cima)[0]).toEqual([0, 1, 2, 6]);
  });

  it('medida impossível (quadro sem tamanho) é ignorada', () => {
    const g = pegar(VAZIO, 0);
    expect(mover(g, NaN, 0.5)).toBe(false);
    expect(mover(g, 0.5, Infinity)).toBe(false);
    expect(atual(g)).toBe(VAZIO);
  });
});

describe('o que cada movimento fez', () => {
  const efeito = (g: Gesto, casa: number) => {
    const antes = atual(g);
    const passos = g.traco.length;
    ir(g, casa);
    return efeitoDe(g, antes, passos);
  };

  it('andar, cortar, recuar e ligar', () => {
    const g = pegar(ANIL_LIGADO, 0);
    expect(efeito(g, 1)).toBe('casa');
    expect(efeito(g, 5)).toBe('cortou');
    expect(efeito(g, 1)).toBe('recuou');
    expect(efeito(g, 3)).toBe('ligou');
    expect(efeito(g, 2)).toBe('recuou');
  });

  it('voltar ao começo de um par ligado não é ligar de novo', () => {
    const g = pegar([[0, 1, 2, 3], [], []], 2);
    expect(efeito(g, 6)).toBe('casa');
    expect(efeito(g, 2)).toBe('recuou');
  });

  it('toque é soltar perto de onde encostou', () => {
    expect(foiToque(4, 5, 1.5, 1.5)).toBe(true);
    expect(foiToque(4, 5, 0.6, 2.4)).toBe(true);
    expect(foiToque(4, 5, 2.6, 1.5)).toBe(false);
    expect(foiToque(4, 5, 1.5, 0.4)).toBe(false);
  });
});

describe('só com toques', () => {
  it('vai da peça até uma casa em linha reta, ou até o par', () => {
    expect(tocar(FASE, VAZIO, 0, 0, 2)).toEqual([[0, 1, 2], [], []]);
    expect(tocar(FASE, VAZIO, 0, 0, 3)).toEqual([[0, 1, 2, 3], [], []]);
    expect(tocar(FASE, VAZIO, 0, 3, 1)).toEqual([[3, 2, 1], [], []]);
    expect(tocar(FASE, [[0, 1], [], []], 0, 1, 13)).toEqual([[0, 1, 5, 9, 13], [], []]);
    expect(tocar(FASE, [[], [], [8, 9, 13]], 2, 13, 5)).toBeNull(); // para cima, já está ocupado por ele mesmo
  });

  it('fora da reta, ocupada ou com alguém no meio: não dá', () => {
    expect(tocar(FASE, VAZIO, 0, 0, 5)).toBeNull();
    expect(tocar(FASE, VAZIO, 0, 0, 4)).toBeNull();
    expect(tocar(FASE, VAZIO, 0, 0, 12)).toBeNull();
    expect(tocar(FASE, VAZIO, 0, 0, 0)).toBeNull();
    expect(tocar(FASE, [[], [4, 5, 6], []], 0, 0, 5)).toBeNull();
  });

  it('nunca apaga: par ligado, meio do caminho ou a outra peça não servem de saída', () => {
    const ligada = [[0, 1, 2, 3], [], []];
    const fase: Fase = { n: 4, pares: [[0, 3], [12, 13], [8, 15]] };
    expect(tocar(fase, ligada, 0, 3, 7)).toBeNull();
    expect(tocar(FASE, [[0, 1, 2], [], []], 0, 1, 5)).toBeNull();
    expect(tocar(FASE, [[0, 1], [], []], 0, 3, 2)).toBeNull();
    expect(tocar(FASE, VAZIO, 0, 1, 2)).toBeNull();
  });

  it('sai da ponta do caminho ou, sem caminho, da peça tocada', () => {
    expect(pontaDe([[0, 1], [], []], 0, 3)).toBe(1);
    expect(pontaDe(VAZIO, 0, 3)).toBe(3);
  });
});

/** Os caminhos valem: cada um sai de uma peça sua, anda por vizinhas, não divide casa nem pisa em peça alheia. */
function defeito(fase: Fase, caminhos: readonly Caminho[]): string | null {
  const pecas = pecasDe(fase);
  const vistas = new Set<number>();
  for (const [cor, c] of caminhos.entries()) {
    if (c.length === 1) return 'caminho de uma casa só';
    if (c.length && !fase.pares[cor].includes(c[0])) return 'não começa na peça';
    if (!continuo(fase.n, c)) return 'salto';
    for (const casa of c) {
      if (vistas.has(casa)) return 'casa dividida';
      if ((pecas.get(casa) ?? cor) !== cor) return 'pisou em peça alheia';
      vistas.add(casa);
    }
  }
  return null;
}

describe('movimentos ao acaso', () => {
  const sorteio = mulberry32(5);
  const faseAoAcaso = (n: number) => {
    for (;;) {
      const solucao = cobrir(n, n, sorteio);
      if (solucao) return { fase: faseDe(n, solucao), solucao };
    }
  };

  it('nunca deixam um caminho inválido, e voltar ao começo devolve tudo', { timeout: 60_000 }, () => {
    let movimentos = 0;
    let voltas = 0;
    let interrompidosCortando = 0;
    for (let rodada = 0; rodada < (LONGO ? 3000 : 400); rodada++) {
      const n = 5 + Math.floor(sorteio() * 5);
      const { fase } = faseAoAcaso(n);
      let caminhos: readonly Caminho[] = fase.pares.map(() => []);
      for (let h = 0; h < 12; h++) {
        const bloquear = sorteio() < 0.3;
        const g = comecar(fase, caminhos, Math.floor(sorteio() * n * n), { bloquear });
        if (!g) continue;
        for (let m = 0; m < 8; m++) {
          const alcance = sorteio() < 0.2 ? n : 1.5;
          const vistoAntes = atual(g);
          const mudou = mover(g, g.x + (sorteio() - 0.5) * 2 * alcance, g.y + (sorteio() - 0.5) * 2 * alcance);
          movimentos++;
          const visto = atual(g);
          expect(defeito(fase, visto)).toBeNull();
          if (!mudou) expect(visto).toEqual(vistoAntes);
          if (bloquear) visto.forEach((c, cor) => cor !== g.cor && expect(c).toBe(caminhos[cor]));
        }
        const solto = atual(g);
        if (sorteio() < 0.15) {
          if (cortando(g)) interrompidosCortando++;
          const depois = interromper(g);
          expect(defeito(fase, depois)).toBeNull();
          depois.forEach((c, cor) => cor !== g.cor && expect(c).toBe(caminhos[cor]));
          caminhos = depois;
          continue;
        }
        // Volta por cima do próprio traço, da ponta até onde o dedo encostou.
        if (g.inicio.every((casa, j) => g.traco[j] === casa)) {
          const deVolta = [...g.traco].reverse().slice(0, g.traco.length - g.inicio.length + 1);
          Object.assign(g, { casa: deVolta[0], x: (deVolta[0] % n) + 0.5, y: Math.floor(deVolta[0] / n) + 0.5 });
          ir(g, ...deVolta);
          expect(atual(g)).toBe(caminhos);
          voltas++;
        }
        caminhos = solto;
      }
    }
    // Garante que o sorteio exercitou de verdade cada caso.
    expect(movimentos).toBeGreaterThan(3000);
    expect(voltas).toBeGreaterThan(100);
    expect(interrompidosCortando).toBeGreaterThan(10);
  });

  it('só com toques, também nada se apaga', () => {
    let riscos = 0;
    for (let rodada = 0; rodada < (LONGO ? 1000 : 60); rodada++) {
      const n = 5 + (rodada % 5);
      const { fase } = faseAoAcaso(n);
      let caminhos: readonly Caminho[] = fase.pares.map(() => []);
      for (let h = 0; h < 60; h++) {
        const cor = Math.floor(sorteio() * n);
        const de = pontaDe(caminhos, cor, fase.pares[cor][Math.floor(sorteio() * 2)]);
        const depois = tocar(fase, caminhos, cor, de, Math.floor(sorteio() * n * n));
        if (!depois) continue;
        riscos++;
        expect(defeito(fase, depois)).toBeNull();
        depois.forEach((c, k) => expect(c.slice(0, caminhos[k].length)).toEqual(caminhos[k]));
        caminhos = depois;
      }
    }
    expect(riscos).toBeGreaterThan(200);
  });

  it('traçar a solução com o dedo, meio torto, resolve a fase', () => {
    for (let rodada = 0; rodada < (LONGO ? 1000 : 60); rodada++) {
      const n = 5 + (rodada % 5);
      const { fase, solucao } = faseAoAcaso(n);
      let caminhos: readonly Caminho[] = fase.pares.map(() => []);
      for (const c of solucao) {
        const g = comecar(fase, caminhos, c[0])!;
        for (const casa of c.slice(1)) mover(g, (casa % n) + 0.2 + sorteio() * 0.6, Math.floor(casa / n) + 0.2 + sorteio() * 0.6);
        caminhos = atual(g);
      }
      expect(situacao(fase, caminhos).pronto).toBe(true);
    }
  });
});
