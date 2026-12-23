import { describe, expect, it } from 'vitest';
import { criarPartidaLocal } from '../../../core/partida-local';
import { AcaoInvalida } from '../../../core/sala/contrato';
import { LIVRES, palavraDoDia } from '../palavras/secretas';
import { JA_TENTOU, NAO_CONHECO } from '../textos';
import { aplicar, lancesDe, lerAcao, lerPartida, novaDoDia, novaLivre, regrasDoSolo, tipoDaPartida, type Partida } from './regras';

const canto: Partida = { id: 'l:1:canto', secreta: 'canto', palpites: [], exigente: false, fim: null };

/** Joga os palpites em ordem e devolve a partida e o recado de cada um (null: aceito). */
function jogar(partida: Partida, ...palpites: string[]) {
  const local = criarPartidaLocal(regrasDoSolo, { retomar: partida });
  const recados = palpites.map((letras) => {
    local.enviar({ tipo: 'palpite', letras });
    return local.atual.aviso?.mensagem ?? null;
  });
  return { partida: local.atual.estado, recados };
}

describe('a partida', () => {
  it('acerta na 3ª', () => {
    const { partida, recados } = jogar(canto, 'senta', 'tanto', 'canto');
    expect(recados).toEqual([null, null, null]);
    expect(partida).toMatchObject({ palpites: ['senta', 'tanto', 'canto'], fim: 'acertou' });
    expect(lancesDe(partida).map((l) => l.dicas)).toEqual([[0, 0, 2, 2, 1], [0, 2, 2, 2, 2], [2, 2, 2, 2, 2]]);
  });

  it('na 6ª ainda acerta; sem acertar, acaba', () => {
    const cinco = ['senta', 'tanto', 'navio', 'casal', 'monte'];
    expect(jogar(canto, ...cinco, 'canto').partida.fim).toBe('acertou');
    const { partida, recados } = jogar(canto, ...cinco, 'cento', 'canto');
    expect(partida.palpites).toHaveLength(6);
    expect(partida.fim).toBe('naoDeu');
    expect(recados.at(-1)).toBe('A partida acabou.');
  });

  it('acento, cedilha e maiúscula viram a letra simples', () => {
    expect(jogar({ ...canto, secreta: 'macas' }, 'MAÇÃS').partida.fim).toBe('acertou');
    expect(jogar(canto, 'LÁPIS').partida.palpites).toEqual(['lapis']);
  });

  it('recusa não gasta: curta, desconhecida e repetida', () => {
    const { partida, recados } = jogar(canto, 'cant', 'can', '', 'abcde', 'senta', 'senta');
    expect(recados).toEqual(['Falta 1 letra', 'Faltam 2 letras', 'Faltam 5 letras', NAO_CONHECO, null, JA_TENTOU]);
    expect(partida.palpites).toEqual(['senta']);
  });

  it('a secreta vale mesmo que a lista não a conheça mais', () => {
    expect(jogar({ ...canto, secreta: 'zzzzz' }, 'zzzzz').partida.fim).toBe('acertou');
  });

  it('modo exigente: obriga a usar as dicas, sem gastar', () => {
    const { partida, recados } = jogar({ ...canto, exigente: true }, 'senta', 'navio', 'sonho', 'manto', 'canto');
    expect(recados).toEqual([null, 'Use o N na 3ª casa', 'Use o T na 4ª casa', null, null]);
    expect(partida.palpites).toEqual(['senta', 'manto', 'canto']);
    expect(jogar(canto, 'senta', 'navio').recados).toEqual([null, null]);
  });

  it('só entende palpite de até 5 letras', () => {
    for (const ruim of [null, undefined, 7, {}, { tipo: 'pular' }, { tipo: 'palpite' }, { tipo: 'palpite', letras: 'cantos' }, { tipo: 'palpite', letras: 'can-o' }, { tipo: 'palpite', letras: 3 }]) {
      expect(() => lerAcao(ruim)).toThrow(AcaoInvalida);
    }
    expect(() => aplicar(regrasDoSolo.inicial(), { tipo: 'palpite', letras: 'canto' })).toThrow('Nenhuma partida aberta.');
  });
});

describe('partida nova', () => {
  it('a do dia vem da data, e é a mesma em todo celular', () => {
    const partida = novaDoDia('2026-12-22', true);
    expect(partida).toEqual(novaDoDia('2026-12-22', true));
    expect(partida.secreta === palavraDoDia('2026-12-22')).toBe(true);
    expect(partida).toMatchObject({ id: 'd:2026-12-22', data: '2026-12-22', palpites: [], exigente: true, fim: null });
    expect(tipoDaPartida(partida)).toBe('dia');
  });

  it('a livre vem do sorteio, fora das que já saíram', () => {
    const partida = novaLivre({ jogadas: [LIVRES[0]], exigente: false, agora: 1000, aleatorio: () => 0 });
    expect(partida).toEqual({ id: `l:1000:${LIVRES[1]}`, secreta: LIVRES[1], palpites: [], exigente: false, fim: null });
    expect(tipoDaPartida(partida)).toBe('livre');
  });
});

describe('ler uma partida guardada', () => {
  const ida = (partida: unknown) => lerPartida(JSON.parse(JSON.stringify(partida)));

  it('volta igual, no meio ou no fim', () => {
    for (const partida of [canto, novaDoDia('2026-12-22', true), jogar(canto, 'senta').partida, jogar(canto, 'senta', 'canto').partida]) {
      expect(ida(partida)).toEqual(partida);
    }
  });

  it('recusa a que não faz sentido', () => {
    const dia = novaDoDia('2026-12-22', false);
    const ruins: unknown[] = [
      null,
      'canto',
      { ...canto, id: 7 },
      { ...canto, id: 'd:2026-12-22' },
      { ...dia, id: 'd:2026-12-21' },
      { ...dia, data: '2026-02-30', id: 'd:2026-02-30' },
      { ...canto, secreta: 'cantos' },
      { ...canto, secreta: undefined },
      { ...canto, exigente: 'sim' },
      { ...canto, palpites: 'senta' },
      { ...canto, palpites: ['sentá'] },
      { ...canto, palpites: ['senta', 'senta'] },
      { ...canto, palpites: ['canto', 'senta'] },
      { ...canto, palpites: ['canto'], fim: null },
      { ...canto, palpites: ['senta'], fim: 'acertou' },
      { ...canto, palpites: ['senta', 'tanto', 'navio', 'casal', 'monte', 'cento', 'conto'], fim: 'naoDeu' },
    ];
    for (const ruim of ruins) expect(ida(ruim), JSON.stringify(ruim)).toBeNull();
  });
});
