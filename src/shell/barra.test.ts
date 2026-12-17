import { afterEach, describe, expect, it, vi } from 'vitest';
import { COR_DO_LAGAMES, corDaBarra, devolverCorDaBarra } from './barra';

/** Um document mínimo, com o <meta name="theme-color"> do index.html. */
function pagina() {
  const meta = { name: 'theme-color', content: COR_DO_LAGAMES };
  vi.stubGlobal('document', { querySelector: () => meta, createElement: () => meta, head: { appendChild: () => undefined } });
  return meta;
}

describe('a cor da barra de status (kit.corDaBarra)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('o jogo troca e a função devolvida põe a do LaGames de volta', () => {
    const meta = pagina();
    const devolver = corDaBarra('#f3eee2');
    expect(meta.content).toBe('#f3eee2');
    devolver();
    expect(meta.content).toBe(COR_DO_LAGAMES);
  });

  it('uma devolução velha não apaga a troca mais nova (tema mudou no meio)', () => {
    const meta = pagina();
    const velha = corDaBarra('#f3eee2');
    corDaBarra('#ffffff');
    velha();
    expect(meta.content).toBe('#ffffff');
  });

  it('ao fechar o jogo a cor volta, mesmo se o jogo esqueceu; devolver depois não faz nada', () => {
    const meta = pagina();
    const esquecida = corDaBarra('#f3eee2');
    devolverCorDaBarra();
    expect(meta.content).toBe(COR_DO_LAGAMES);
    // O próximo jogo troca; a devolução esquecida do anterior não mexe na dele.
    corDaBarra('#abcdef');
    esquecida();
    expect(meta.content).toBe('#abcdef');
  });

  it('sem página (testes, servidor): não quebra', () => {
    expect(() => corDaBarra('#000')()).not.toThrow();
  });
});
