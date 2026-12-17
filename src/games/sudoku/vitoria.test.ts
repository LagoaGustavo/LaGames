import { describe, expect, it } from 'vitest';
import { focoPerdido } from './componentes/Vitoria';

describe('o foco no fim da partida', () => {
  const body = { isConnected: true } as unknown as Element;
  const doc = { body } as unknown as Document;
  Object.assign(body, { ownerDocument: doc });
  const el = (isConnected: boolean) => ({ ownerDocument: doc, isConnected }) as unknown as Element;

  it('perdido: ninguém, a página ou um botão que saiu (a tecla da última jogada)', () => {
    expect(focoPerdido(null)).toBe(true);
    expect(focoPerdido(body)).toBe(true);
    expect(focoPerdido(el(false))).toBe(true);
  });

  it('quem já tem o foco fica com ele', () => {
    expect(focoPerdido(el(true))).toBe(false);
  });
});
