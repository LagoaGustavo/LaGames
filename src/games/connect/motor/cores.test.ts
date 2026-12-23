import { describe, expect, it } from 'vitest';
import { CORES, aCor, daCor, nomeDaCor } from './cores';
import { MAXIMO_DE_CORES } from './geometria';

describe('cores', () => {
  it('há uma cor para cada par possível, sem repetir nome nem símbolo', () => {
    expect(CORES).toHaveLength(MAXIMO_DE_CORES);
    expect(new Set(CORES.map((c) => c.nome)).size).toBe(MAXIMO_DE_CORES);
    expect(new Set(CORES.map((c) => c.simbolo)).size).toBe(MAXIMO_DE_CORES);
  });

  it('o texto cita a cor com o símbolo e o artigo certo', () => {
    expect(CORES.map((_, i) => aCor(i))).toEqual([
      'a Telha (bola)',
      'o Anil (quadrado)',
      'a Mostarda (triângulo)',
      'a Mata (cruz)',
      'o Céu (losango)',
      'a Rosa (coração)',
      'a Uva (estrela)',
      'o Café (lua)',
      'o Capim (ampulheta)',
      'a Pedra (raio)',
    ]);
    expect(nomeDaCor(1)).toBe('Anil (quadrado)');
    expect(daCor(1)).toBe('do Anil (quadrado)');
    expect(daCor(5)).toBe('da Rosa (coração)');
  });
});
