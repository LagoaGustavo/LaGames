import { describe, expect, it } from 'vitest';
import {
  DESLIZAR_PARA_JOGAR,
  MAO_BAIXADA,
  avancarMaoAVista,
  type EfeitoDaMaoAVista,
  type EventoDaMaoAVista,
  type MaoAVista,
  type RegrasDaMaoAVista,
} from './maoSemSegurar';

/**
 * "Mostrar a mão sem segurar" (design [18] e 6; plano da Fase 5, etapa 12): tocar levanta, tocar de
 * novo (ou Jogar) joga, deslizar para cima joga direto; coberta só na 2ª e 3ª vazas.
 */
const MINHA_VEZ: RegrasDaMaoAVista = { podeJogar: true, podeCobrir: false, cartas: [0, 1, 2] };
const SEGUNDA_VAZA: RegrasDaMaoAVista = { podeJogar: true, podeCobrir: true, cartas: [0, 2] };
const FORA_DA_VEZ: RegrasDaMaoAVista = { podeJogar: false, podeCobrir: false, cartas: [0, 1, 2] };

function rodar(eventos: EventoDaMaoAVista[], regras: RegrasDaMaoAVista = MINHA_VEZ, inicio: MaoAVista = MAO_BAIXADA): { mao: MaoAVista; efeitos: EfeitoDaMaoAVista[] } {
  let mao = inicio;
  const efeitos: EfeitoDaMaoAVista[] = [];
  for (const evento of eventos) {
    const passo = avancarMaoAVista(mao, evento, regras);
    mao = passo.mao;
    efeitos.push(...passo.efeitos);
  }
  return { mao, efeitos };
}

const tocar = (carta: number): EventoDaMaoAVista => ({ tipo: 'tocar', carta });
const apertar = (carta: number, x = 100, y = 700, dedo = 1, primario = true): EventoDaMaoAVista => ({ tipo: 'apertar', dedo, carta, x, y, primario });
const soltar = (x: number, y: number, dedo = 1): EventoDaMaoAVista => ({ tipo: 'soltar', dedo, x, y });

describe('tocar levanta, tocar de novo joga', () => {
  it('o 1º toque levanta a carta; o 2º, na mesma, joga (e a mão baixa)', () => {
    const levantou = rodar([tocar(1)]);
    expect(levantou.mao.levantada).toBe(1);
    expect(levantou.efeitos).toEqual([{ tipo: 'levantou', carta: 1 }]);
    const jogou = rodar([tocar(1), tocar(1)]);
    expect(jogou.mao.levantada).toBeNull();
    expect(jogou.efeitos).toEqual([
      { tipo: 'levantou', carta: 1 },
      { tipo: 'jogou', carta: 1, coberta: false },
    ]);
  });

  it('tocar em outra carta troca a levantada (nada sai)', () => {
    const { mao, efeitos } = rodar([tocar(0), tocar(2), tocar(1)]);
    expect(mao.levantada).toBe(1);
    expect(efeitos.map((e) => e.tipo)).toEqual(['levantou', 'levantou', 'levantou']);
    expect(rodar([tocar(0), tocar(2), tocar(2)]).efeitos.at(-1)).toEqual({ tipo: 'jogou', carta: 2, coberta: false });
  });

  it('o botão Jogar joga a levantada; sem carta levantada, não faz nada', () => {
    expect(rodar([{ tipo: 'jogar', coberta: false }]).efeitos).toEqual([]);
    const { mao, efeitos } = rodar([tocar(2), { tipo: 'jogar', coberta: false }]);
    expect(mao.levantada).toBeNull();
    expect(efeitos.at(-1)).toEqual({ tipo: 'jogou', carta: 2, coberta: false });
  });

  it('uma carta que não está na mão (já jogada) não levanta nem joga', () => {
    expect(rodar([tocar(1)], SEGUNDA_VAZA)).toEqual({ mao: MAO_BAIXADA, efeitos: [] });
  });
});

describe('fora da vez', () => {
  it('levanta para escolher; jogar é recusado e a carta fica levantada', () => {
    const { mao, efeitos } = rodar([tocar(0), tocar(0)], FORA_DA_VEZ);
    expect(mao.levantada).toBe(0);
    expect(efeitos).toEqual([{ tipo: 'levantou', carta: 0 }, { tipo: 'recusou' }]);
    expect(rodar([tocar(2), { tipo: 'jogar', coberta: false }], FORA_DA_VEZ).efeitos.at(-1)).toEqual({ tipo: 'recusou' });
  });

  it('a vez chega com a carta levantada: o próximo toque nela joga', () => {
    const levantada = rodar([tocar(1)], FORA_DA_VEZ).mao;
    expect(rodar([tocar(1)], MINHA_VEZ, levantada).efeitos).toEqual([{ tipo: 'jogou', carta: 1, coberta: false }]);
  });
});

describe('a coberta, só na 2ª e na 3ª vazas', () => {
  it('na 1ª vaza, Coberta não faz nada (a carta continua levantada)', () => {
    const { mao, efeitos } = rodar([tocar(1), { tipo: 'jogar', coberta: true }]);
    expect(mao.levantada).toBe(1);
    expect(efeitos).toEqual([{ tipo: 'levantou', carta: 1 }]);
  });

  it('na 2ª vaza, Coberta joga de costas', () => {
    const { mao, efeitos } = rodar([tocar(2), { tipo: 'jogar', coberta: true }], SEGUNDA_VAZA);
    expect(mao.levantada).toBeNull();
    expect(efeitos.at(-1)).toEqual({ tipo: 'jogou', carta: 2, coberta: true });
  });

  it('fora da vez, nem a Coberta existe', () => {
    expect(rodar([tocar(0), { tipo: 'jogar', coberta: true }], FORA_DA_VEZ).efeitos).toEqual([{ tipo: 'levantou', carta: 0 }]);
  });
});

describe('deslizar para cima joga', () => {
  it('o dedo que sobe a partir de uma carta joga ela direto, e o clique depois não conta', () => {
    expect(DESLIZAR_PARA_JOGAR).toBe(48);
    const { mao, efeitos } = rodar([apertar(0, 100, 700), soltar(104, 700 - DESLIZAR_PARA_JOGAR)]);
    expect(mao).toEqual(MAO_BAIXADA);
    expect(efeitos).toEqual([{ tipo: 'deslizou' }, { tipo: 'jogou', carta: 0, coberta: false }]);
  });

  it('subir pouco, ou andar mais para o lado do que para cima, não joga (o toque fica com o clique)', () => {
    expect(rodar([apertar(0), soltar(100, 700 - DESLIZAR_PARA_JOGAR + 1)]).efeitos).toEqual([]);
    expect(rodar([apertar(0), soltar(190, 640)]).efeitos).toEqual([]);
    expect(rodar([apertar(0), soltar(100, 760)]).efeitos).toEqual([]);
  });

  it('fora da vez, deslizar levanta a carta e recusa', () => {
    const { mao, efeitos } = rodar([apertar(2), soltar(100, 600)], FORA_DA_VEZ);
    expect(mao.levantada).toBe(2);
    expect(efeitos).toEqual([{ tipo: 'deslizou' }, { tipo: 'levantou', carta: 2 }, { tipo: 'recusou' }]);
    const deNovo = rodar([apertar(2), soltar(100, 600)], FORA_DA_VEZ, mao);
    expect(deNovo.efeitos).toEqual([{ tipo: 'deslizou' }, { tipo: 'recusou' }]);
  });

  it('só o primeiro dedo conta; o 2º dedo, o botão direito e o dedo cancelado não deslizam', () => {
    const segundo = rodar([apertar(0, 100, 700, 1), apertar(1, 200, 700, 2), soltar(200, 600, 2)]);
    expect(segundo.efeitos).toEqual([]);
    expect(segundo.mao.dedo).toEqual({ id: 1, carta: 0, x: 100, y: 700 });
    expect(rodar([apertar(0, 100, 700, 1, false), soltar(100, 600)]).efeitos).toEqual([]);
    expect(rodar([apertar(0), { tipo: 'cancelar' }, soltar(100, 600)]).efeitos).toEqual([]);
    expect(rodar([apertar(5)]).mao.dedo).toBeNull();
    expect(rodar([{ tipo: 'cancelar' }])).toEqual({ mao: MAO_BAIXADA, efeitos: [] });
  });
});

describe('baixar e a mão que muda', () => {
  it('baixar (Esc, o "voltar") desce a carta levantada; sem nada levantado, nada', () => {
    expect(rodar([tocar(1), { tipo: 'baixar' }])).toEqual({ mao: MAO_BAIXADA, efeitos: [{ tipo: 'levantou', carta: 1 }, { tipo: 'baixou' }] });
    expect(rodar([{ tipo: 'baixar' }]).efeitos).toEqual([]);
  });

  it('a carta levantada que saiu da mão (jogada, mão nova) baixa; as outras ficam', () => {
    const levantada = rodar([tocar(1)]).mao;
    expect(avancarMaoAVista(levantada, { tipo: 'conferir' }, SEGUNDA_VAZA)).toEqual({ mao: MAO_BAIXADA, efeitos: [{ tipo: 'baixou' }] });
    const outra = rodar([tocar(2)]).mao;
    expect(avancarMaoAVista(outra, { tipo: 'conferir' }, SEGUNDA_VAZA)).toEqual({ mao: outra, efeitos: [] });
    // O dedo numa carta que sumiu também sai (sem efeito).
    const comDedo = rodar([apertar(1)]).mao;
    expect(avancarMaoAVista(comDedo, { tipo: 'conferir' }, SEGUNDA_VAZA)).toEqual({ mao: MAO_BAIXADA, efeitos: [] });
  });
});
