import { describe, expect, it } from 'vitest';
import { VERSOES } from '../motor/niveis';
import { APOSENTADOS, DESENHOS, desenhoPorId } from './index';

const TODOS = [...DESENHOS, ...APOSENTADOS];

describe('os desenhos', () => {
  it('foto: a ordem nunca muda (dela saem as mesas dos desafios)', () => {
    expect(DESENHOS.map((d) => d.id).join(' ')).toBe(
      'sol lua mandacaru peixe galo pipa viola chave bandeirinhas borboleta tatu jangada coracao flor folha boi cobra sanfona ' +
        'coruja caju zabumba sombrinha ferradura moringa tartaruga piao casa milho chapeu triangulo caranguejo abacaxi carta ' +
        'roda concha beijaflor',
    );
  });

  it('há um para cada número que o sorteio usa', () => {
    expect(DESENHOS).toHaveLength(36);
    for (const versao of VERSOES) expect(versao.desenhos).toBeLessThanOrEqual(DESENHOS.length);
  });

  it('ids e nomes são únicos, também entre os aposentados', () => {
    expect(new Set(TODOS.map((d) => d.id)).size).toBe(TODOS.length);
    expect(new Set(TODOS.map((d) => d.nome)).size).toBe(TODOS.length);
    for (const { id, nome } of TODOS) {
      expect(id).toMatch(/^[a-z]+$/);
      expect(nome).toMatch(/^[A-ZÁÂÃÉÊÍÓÔÕÚÇ][a-záâãéêíóôõúç-]+$/);
    }
  });

  it('cada gravura fecha as marcas que abre e só usa as três cores', () => {
    for (const { id, svg } of TODOS) {
      let abertas = 0;
      for (const [, fecha, sozinha] of svg.matchAll(/<(\/?)[a-z]+[^>]*?(\/?)>/g)) abertas += fecha ? -1 : sozinha ? 0 : 1;
      expect(abertas, id).toBe(0);
      expect(svg, id).not.toMatch(/NaN|undefined/);
      const cores = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map(([, cor]) => cor);
      expect(new Set(cores.filter((cor) => !['none', 'var(--tinta1)', 'var(--tinta2)', 'var(--face)'].includes(cor))), id).toEqual(new Set());
    }
  });

  it('a busca por id acha todos, e só eles', () => {
    for (const d of TODOS) expect(desenhoPorId(d.id)).toBe(d);
    for (const id of ['estrela', '', 'constructor']) expect(desenhoPorId(id)).toBeNull();
  });
});
