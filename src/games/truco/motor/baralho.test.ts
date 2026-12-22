import { describe, expect, it } from 'vitest';
import { BARALHO } from './cartas';
import { baralhoEmbaralhado, dar, embaralhar, mulberry32 } from './baralho';

describe('mulberry32', () => {
  it('é o mesmo do motor do Sudoku (sequência congelada)', () => {
    const sorteio = mulberry32(1);
    expect([sorteio(), sorteio(), sorteio()]).toEqual([0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  });

  it('mesma semente, mesma sequência; sempre em [0, 1)', () => {
    const a = mulberry32(2026);
    const b = mulberry32(2026);
    for (let k = 0; k < 1000; k++) {
      const x = a();
      expect(b()).toBe(x);
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});

describe('embaralhar', () => {
  it('Fisher–Yates de trás para frente: com o sorteio sempre 0, a ordem é conhecida', () => {
    // i = 2, j = 0: [c, b, a]; i = 1, j = 0: [b, c, a]
    expect(embaralhar(['a', 'b', 'c'], () => 0)).toEqual(['b', 'c', 'a']);
  });

  it('com o sorteio quase 1, cada um troca consigo mesmo', () => {
    expect(embaralhar(['a', 'b', 'c', 'd'], () => 0.9999999)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('devolve uma cópia: a lista recebida não muda', () => {
    const lista = Object.freeze([1, 2, 3, 4, 5]);
    const nova = embaralhar(lista, mulberry32(3));
    expect(nova).not.toBe(lista);
    expect([...nova].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5]);
  });

  it('listas de 0 e 1 item não sorteiam nada', () => {
    let chamadas = 0;
    const contar = () => {
      chamadas++;
      return 0.5;
    };
    expect(embaralhar([], contar)).toEqual([]);
    expect(embaralhar(['x'], contar)).toEqual(['x']);
    expect(chamadas).toBe(0);
  });

  it('uniforme: as 6 ordens de 3 cartas em 60.000 embaralhadas, cada uma a ±3% de 1/6', () => {
    const sorteio = mulberry32(20261220);
    const contagem = new Map<string, number>();
    const total = 60_000;
    for (let k = 0; k < total; k++) {
      const ordem = embaralhar(['4o', '7c', 'Kp'], sorteio).join(' ');
      contagem.set(ordem, (contagem.get(ordem) ?? 0) + 1);
    }
    expect(contagem.size).toBe(6);
    for (const vezes of contagem.values()) {
      expect(Math.abs(vezes - total / 6) / (total / 6)).toBeLessThanOrEqual(0.03);
    }
  });
});

describe('baralhoEmbaralhado', () => {
  it('as 40 cartas, nenhuma repetida ou perdida', () => {
    const baralho = baralhoEmbaralhado(mulberry32(7));
    expect(baralho).toHaveLength(40);
    expect(new Set(baralho)).toEqual(new Set(BARALHO));
    expect(baralho).not.toEqual(BARALHO);
  });

  it('com o mesmo aleatório, sempre o mesmo baralho', () => {
    expect(baralhoEmbaralhado(mulberry32(99))).toEqual(baralhoEmbaralhado(mulberry32(99)));
    expect(baralhoEmbaralhado(mulberry32(99))).not.toEqual(baralhoEmbaralhado(mulberry32(100)));
  });
});

describe('dar', () => {
  it('uma carta de cada vez a partir do primeiro; a vira é a seguinte', () => {
    const { maos, vira, monte } = dar(BARALHO, 0);
    expect(maos[0]).toEqual([BARALHO[0], BARALHO[4], BARALHO[8]]);
    expect(maos[1]).toEqual([BARALHO[1], BARALHO[5], BARALHO[9]]);
    expect(maos[2]).toEqual([BARALHO[2], BARALHO[6], BARALHO[10]]);
    expect(maos[3]).toEqual([BARALHO[3], BARALHO[7], BARALHO[11]]);
    expect(vira).toBe(BARALHO[12]);
    expect(monte).toEqual(BARALHO.slice(13));
  });

  it('começando pelo lugar 2, a 1ª carta é dele e a 3ª vai para o lugar 0', () => {
    const { maos } = dar(BARALHO, 2);
    expect(maos[2]).toEqual([BARALHO[0], BARALHO[4], BARALHO[8]]);
    expect(maos[3]).toEqual([BARALHO[1], BARALHO[5], BARALHO[9]]);
    expect(maos[0]).toEqual([BARALHO[2], BARALHO[6], BARALHO[10]]);
    expect(maos[1]).toEqual([BARALHO[3], BARALHO[7], BARALHO[11]]);
  });

  it('nenhuma carta some nem repete: mãos + vira + monte = o baralho', () => {
    const baralho = baralhoEmbaralhado(mulberry32(5));
    const { maos, vira, monte } = dar(baralho, 3);
    const todas = [...maos.flat(), vira, ...monte];
    expect(todas).toHaveLength(40);
    expect(new Set(todas)).toEqual(new Set(BARALHO));
    expect(monte).toHaveLength(27);
  });
});
