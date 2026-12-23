import { describe, expect, it } from 'vitest';
import { repeteOToque } from './toqueDuplo';

const ANTES = { x: 100, y: 500, emMs: 1_000 };

describe('o toque duplo', () => {
  it('no mesmo lugar, com outra tela já ali: é o mesmo toque', () => {
    expect(repeteOToque(ANTES, true, { x: 104, y: 492, emMs: 1_160 })).toBe(true);
  });

  it('o botão continua ali: são dois toques (a mesma letra duas vezes, "Certeza?")', () => {
    expect(repeteOToque(ANTES, false, { x: 100, y: 500, emMs: 1_080 })).toBe(false);
  });

  it('em outro lugar, ou depois de dar tempo de ver a tela nova: vale', () => {
    expect(repeteOToque(ANTES, true, { x: 140, y: 500, emMs: 1_080 })).toBe(false);
    expect(repeteOToque(ANTES, true, { x: 100, y: 500, emMs: 1_400 })).toBe(false);
    expect(repeteOToque(null, true, ANTES)).toBe(false);
  });
});
