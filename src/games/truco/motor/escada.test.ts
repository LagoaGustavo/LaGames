import { describe, expect, it } from 'vitest';
import { BARALHO } from './cartas';
import { duplaPodePedir, pedidoInutil, proximoValor, valorAoCorrer } from './escada';
import { aumentoDisponivel, jogar, novaMao, pedidoDisponivel, pedir, responder, type Mao } from './mao';
import type { Placar } from './placar';
import type { Variante } from './variante';

describe('valores da escada', () => {
  it('1 → TRUCO (3) → SEIS → NOVE → DOZE → nada', () => {
    expect([1, 3, 6, 9, 12].map((v) => proximoValor(v))).toEqual([3, 6, 9, 12, null]);
  });

  it('correr dá o valor anterior: TRUCO 1, SEIS 3, NOVE 6, DOZE 9', () => {
    expect([3, 6, 9, 12].map((v) => valorAoCorrer(v))).toEqual([1, 3, 6, 9]);
  });

  it('valor fora da escada é erro de programa', () => {
    expect(() => proximoValor(2)).toThrow('fora da escada');
    expect(() => valorAoCorrer(5)).toThrow('fora da escada');
    expect(() => valorAoCorrer(1)).toThrow('não é pedido');
  });

  it('recebe a escada da variante (base do Mineiro)', () => {
    const deDois: Variante = { nome: 'de dois', manilhas: () => [], escada: [2, 4, 8, 10, 12] };
    expect(proximoValor(4, deDois)).toBe(8);
    expect(proximoValor(12, deDois)).toBeNull();
    expect(valorAoCorrer(10, deDois)).toBe(8);
  });
});

describe('alternância', () => {
  it('ninguém aceitou nada: as duas duplas podem pedir', () => {
    expect(duplaPodePedir(null, 0)).toBe(true);
    expect(duplaPodePedir(null, 1)).toBe(true);
  });

  it('depois de um aceito, só a dupla que aceitou sobe', () => {
    expect(duplaPodePedir(1, 1)).toBe(true);
    expect(duplaPodePedir(1, 0)).toBe(false);
    expect(duplaPodePedir(0, 0)).toBe(true);
    expect(duplaPodePedir(0, 1)).toBe(false);
  });
});

describe('pedido inútil: as duas leituras', () => {
  /**
   * A VALENDO (design 7.3): `placar + valorSeGanhar ≥ 12`, com `mao.valor` pedindo na vez e
   * `pedido.valor` respondendo. A restritiva (`placar + valor novo ≥ 12`, em que quem tem 9 nunca
   * trucaria) fica registrada aqui, para trocar com uma linha se a mesa reclamar.
   */
  const TABELA = [
    // pedindo na vez: vale se ganhar = mao.valor
    { momento: 'com 8 pedindo TRUCO', tentos: 8, valendo: 1, novo: 3, inutil: false, restritiva: false },
    { momento: 'com 9 pedindo TRUCO', tentos: 9, valendo: 1, novo: 3, inutil: false, restritiva: true },
    { momento: 'com 10 pedindo TRUCO', tentos: 10, valendo: 1, novo: 3, inutil: false, restritiva: true },
    { momento: 'com 8 pedindo SEIS', tentos: 8, valendo: 3, novo: 6, inutil: false, restritiva: true },
    { momento: 'com 9 pedindo SEIS', tentos: 9, valendo: 3, novo: 6, inutil: true, restritiva: true },
    { momento: 'com 5 pedindo NOVE', tentos: 5, valendo: 6, novo: 9, inutil: false, restritiva: true },
    { momento: 'com 7 pedindo NOVE (7 a 4 com o seis aceito)', tentos: 7, valendo: 6, novo: 9, inutil: true, restritiva: true },
    { momento: 'com 2 pedindo DOZE', tentos: 2, valendo: 9, novo: 12, inutil: false, restritiva: true },
    { momento: 'com 3 pedindo DOZE', tentos: 3, valendo: 9, novo: 12, inutil: true, restritiva: true },
    // respondendo: vale se ganhar = pedido.valor
    { momento: 'com 0 respondendo a TRUCO: o SEIS!', tentos: 0, valendo: 3, novo: 6, inutil: false, restritiva: false },
    { momento: 'com 8 respondendo a TRUCO: o SEIS!', tentos: 8, valendo: 3, novo: 6, inutil: false, restritiva: true },
    { momento: 'com 9 respondendo a TRUCO: o SEIS!', tentos: 9, valendo: 3, novo: 6, inutil: true, restritiva: true },
    { momento: 'com 5 respondendo a SEIS: o NOVE!', tentos: 5, valendo: 6, novo: 9, inutil: false, restritiva: true },
  ];

  it.each(TABELA)('$momento: inútil $inutil (a valendo); restritiva $restritiva', ({ tentos, valendo, novo, inutil, restritiva }) => {
    expect(pedidoInutil([tentos, 0], 0, valendo)).toBe(inutil);
    expect(pedidoInutil([0, tentos], 1, valendo)).toBe(inutil);
    expect(pedidoInutil([tentos, 0], 0, novo)).toBe(restritiva);
  });

  it('só conta o placar de quem pede', () => {
    expect(pedidoInutil([0, 11], 0, 3)).toBe(false);
    expect(pedidoInutil([11, 0], 0, 1)).toBe(true);
  });
});

describe('o valor certo em cada momento, na mão', () => {
  function mao(placar: Placar, mudar: Partial<Mao> = {}): Mao {
    return { ...novaMao(BARALHO, 0, placar), ...mudar };
  }

  it('9 pontos respondendo a TRUCO: o SEIS! some (com 8, aparece)', () => {
    const comNove = pedir(mao([0, 9]), 0, [0, 9]);
    expect(aumentoDisponivel(comNove, 1, [0, 9])).toBeNull();
    expect(aumentoDisponivel(comNove, 3, [0, 9])).toBeNull();
    expect(() => responder(comNove, 1, 'aumentar', [0, 9])).toThrow('Subir não muda nada');
    // aceitar e correr continuam valendo
    expect(responder(comNove, 1, 'aceito', [0, 9]).valor).toBe(3);

    const comOito = pedir(mao([0, 8]), 0, [0, 8]);
    expect(aumentoDisponivel(comOito, 1, [0, 8])).toBe(6);
  });

  it('7 a 4 com o seis aceito: o NOVE não aparece para quem tem 7 (para quem tem 4, sim)', () => {
    // a dupla 0 (7 tentos) aceitou o SEIS: pode subir, mas 7 + 6 ≥ 12
    const seisAceito = mao([7, 4], { valor: 6, podeAumentar: 0 });
    expect(pedidoDisponivel(seisAceito, 0, [7, 4])).toBeNull();
    expect(() => pedir(seisAceito, 0, [7, 4])).toThrow('Esse pedido não muda nada');
    // se quem aceitou foi a dupla 1 (4 tentos), o NOVE aparece na vez dela
    const daDupla1 = jogar(mao([7, 4], { valor: 6, podeAumentar: 1 }), 0, 0, false);
    expect(pedidoDisponivel(daDupla1, 1, [7, 4])).toBe(9);
  });

  it('com 9 pontos, pedir TRUCO na vez pode (vale 1 se ganhar); com 9 e o truco aceito, o SEIS não', () => {
    expect(pedidoDisponivel(mao([9, 0]), 0, [9, 0])).toBe(3);
    expect(pedidoDisponivel(mao([9, 0], { valor: 3, podeAumentar: 0 }), 0, [9, 0])).toBeNull();
  });
});
