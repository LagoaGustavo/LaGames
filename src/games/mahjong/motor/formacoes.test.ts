import { describe, expect, it } from 'vitest';
import { defeitos, escondidas, formacaoDeMentira } from '../provas/mesa';
import { hash32 } from './aleatorio';
import { FORMACOES, FORMACOES_DA_V1, FORMACOES_DA_V2, formacaoPorId } from './formacoes';
import type { Tamanho } from './geometria';

/** Foto: id, nome, tamanho, peças e o hash dos lugares, na ordem. Formação publicada nunca muda: crie outra. */
const FOTO: [string, string, Tamanho, number, number][] = [
  ['curta-janela', 'Janela', 'curta', 48, 90593623],
  ['curta-laco', 'Laço', 'curta', 50, 2100319845],
  ['curta-pipa', 'Pipa', 'curta', 48, 4065938387],
  ['curta-balaio', 'Balaio', 'curta', 48, 204398292],
  ['media-ilha', 'Ilha', 'media', 72, 1752421599],
  ['media-sanfona', 'Sanfona', 'media', 70, 310181699],
  ['media-portao', 'Portão', 'media', 72, 1272934628],
  ['media-quintal', 'Quintal', 'media', 72, 1375606085],
  ['curta-coracao', 'Coração', 'curta', 44, 2509316873],
  ['curta-casa', 'Casa', 'curta', 44, 2696393525],
  ['curta-barco', 'Barco', 'curta', 42, 4108321064],
  ['curta-peixe', 'Peixe', 'curta', 42, 1707669975],
  ['curta-mandacaru', 'Mandacaru', 'curta', 46, 1430184714],
  ['curta-ampulheta', 'Ampulheta', 'curta', 50, 3826944035],
  ['curta-escada', 'Escada', 'curta', 46, 1150325735],
  ['curta-guarda-chuva', 'Guarda-chuva', 'curta', 38, 36432915],
  ['media-borboleta', 'Borboleta', 'media', 56, 3634162753],
  ['media-sol', 'Sol', 'media', 56, 3516112441],
  ['media-trofeu', 'Troféu', 'media', 56, 3687352934],
  ['media-castelo', 'Castelo', 'media', 62, 3761383882],
  ['media-gato', 'Gato', 'media', 56, 3459138895],
  ['media-cogumelo', 'Cogumelo', 'media', 56, 2838082365],
  ['media-ferradura', 'Ferradura', 'media', 58, 2421521792],
  ['media-ponte', 'Ponte', 'media', 58, 495222698],
];

describe('as formações', () => {
  it('nunca mudam depois de publicadas, nem de ordem', () => {
    expect(FORMACOES.map((f) => [f.id, f.nome, f.tamanho, f.n, hash32(f.pos.map((p) => `${p.x},${p.y},${p.z}`).join(' '))])).toEqual(FOTO);
  });

  it('a versão 1 sorteia 4 de cada tamanho, nesta ordem', () => {
    expect(FORMACOES_DA_V1.curta.map((f) => f.id)).toEqual(FOTO.slice(0, 4).map(([id]) => id));
    expect(FORMACOES_DA_V1.media.map((f) => f.id)).toEqual(FOTO.slice(4, 8).map(([id]) => id));
  });

  it('a versão 2 sorteia 12 de cada tamanho: as da primeira e, nesta ordem, as novas', () => {
    const novas = (t: Tamanho) => FOTO.slice(8).filter(([, , tamanho]) => tamanho === t).map(([id]) => id);
    for (const t of ['curta', 'media'] as const) {
      expect(FORMACOES_DA_V2[t].map((f) => f.id)).toEqual([...FORMACOES_DA_V1[t].map((f) => f.id), ...novas(t)]);
      expect(FORMACOES_DA_V2[t]).toHaveLength(12);
    }
  });

  it('a curta tem de 36 a 52 peças; a média, de 56 a 72', () => {
    for (const f of FORMACOES) {
      const [de, ate] = f.tamanho === 'curta' ? [36, 52] : [56, 72];
      expect(f.n >= de && f.n <= ate, `${f.id}: ${f.n}`).toBe(true);
    }
  });

  it('nenhum nome nem silhueta se repete', () => {
    expect(new Set(FORMACOES.map((f) => f.nome)).size).toBe(FORMACOES.length);
    const chao = FORMACOES.map((f) => f.pos.filter((p) => p.z === 0).map((p) => `${p.x},${p.y}`).sort((a, b) => (a < b ? -1 : 1)).join(' '));
    expect(new Set(chao).size).toBe(FORMACOES.length);
  });

  it.each(FORMACOES)('$nome: apoiada, em 7 colunas por até 8 linhas, até 3 camadas e nenhuma peça escondida', (f) => {
    expect(defeitos(f)).toEqual([]);
    expect(f.largura).toBe(14);
    expect(f.altura).toBeLessThanOrEqual(16);
    expect([2, 3]).toContain(f.camadas);
    expect(escondidas(f)).toEqual([]);
    expect(Math.min(...f.pos.map((p) => p.x))).toBe(0);
    expect(Math.min(...f.pos.map((p) => p.y))).toBe(0);
  });

  it('a conferência acha os defeitos (senão o teste não provaria nada)', () => {
    expect(defeitos(formacaoDeMentira('ruim', [[0, 0, 0], [1, 0, 0], [3, 0, 1]]))).toEqual([
      'número ímpar de peças', 'sobrepostas em 1,0,0', 'sobrepostas em 1,1,0', 'sem apoio: 3,0,1',
    ]);
    expect(escondidas(formacaoDeMentira('torre', [[0, 0, 0], [0, 0, 1]]))).toEqual([{ x: 0, y: 0, z: 0 }]);
  });

  it('acha pelo id', () => {
    for (const f of FORMACOES) expect(formacaoPorId(f.id)).toBe(f);
    expect(formacaoPorId('tartaruga')).toBeNull();
  });
});
