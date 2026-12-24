import { describe, expect, it } from 'vitest';
import { CARTAO, DANCA, flores, pulos } from './festa';
import { todasAsCasas } from './motor/grade';
import { MEMORIA_VAZIA, partidaLivre } from './motor/livre';
import { acervo } from './palavras';

describe('a festa', () => {
  it('cada casa pula duas vezes, e tudo acaba antes do cartão', () => {
    const { grade } = partidaLivre(acervo(), 7, 12, 3, MEMORIA_VAZIA);
    const todos = pulos(grade);
    for (const c of todasAsCasas(grade)) expect(todos.filter((p) => p.casa === c.i)).toHaveLength(2);
    for (const { atraso } of todos) expect(atraso + 300).toBeLessThanOrEqual(CARTAO);
    expect(DANCA).toBeLessThan(CARTAO);
  });
  it.each([[320, 568], [360, 780], [460, 1000]])('em %i × %i, nenhuma flor sai pelos lados', (l, a) => {
    for (const f of flores(l, a)) for (const [x, y] of [f.alto, f.fim]) {
      expect(Math.abs(x) + f.raio).toBeLessThanOrEqual(l / 2);
      expect(Number.isFinite(y)).toBe(true);
    }
  });
});
