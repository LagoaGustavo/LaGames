import { describe, expect, it } from 'vitest';
import { defeitos, escondidas, formacaoDeMentira } from '../provas/mesa';
import { hash32 } from './aleatorio';
import { FORMACOES, FORMACOES_DA_V1, formacaoPorId } from './formacoes';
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
];

describe('as formações', () => {
  it('nunca mudam depois de publicadas, nem de ordem', () => {
    expect(FORMACOES.map((f) => [f.id, f.nome, f.tamanho, f.n, hash32(f.pos.map((p) => `${p.x},${p.y},${p.z}`).join(' '))])).toEqual(FOTO);
  });

  it('a versão 1 sorteia 4 de cada tamanho, nesta ordem', () => {
    expect(FORMACOES_DA_V1.curta.map((f) => f.id)).toEqual(FOTO.slice(0, 4).map(([id]) => id));
    expect(FORMACOES_DA_V1.media.map((f) => f.id)).toEqual(FOTO.slice(4).map(([id]) => id));
  });

  it.each(FORMACOES)('$nome: apoiada, 7 colunas e nenhuma peça escondida', (f) => {
    expect(defeitos(f)).toEqual([]);
    expect(f.largura).toBe(14);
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
