import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DAS_PREFERENCIAS, gravarPreferencias, interpretarPreferencias, lerPreferencias, movimentoReduzido, PREFERENCIAS_PADRAO, temaEfetivo } from './preferencias';

afterEach(() => vi.unstubAllGlobals());

describe('preferências', () => {
  it('o padrão da tela [8]', () => {
    expect(PREFERENCIAS_PADRAO).toEqual({ tema: 'sistema', som: true, vibracao: true, exigente: false, animacoes: 'sistema', veterano: false });
    for (const texto of [null, '', '{', '[]', '7', 'null']) expect(interpretarPreferencias(texto)).toEqual(PREFERENCIAS_PADRAO);
  });

  it('lê campo a campo: o que vier errado volta ao padrão', () => {
    expect(interpretarPreferencias('{"tema":"escuro","som":"sim","exigente":true,"animacoes":"nenhuma","veterano":true}')).toEqual({ ...PREFERENCIAS_PADRAO, tema: 'escuro', exigente: true, veterano: true });
  });

  it('grava e lê na chave só deste jogo; sem armazenamento, fica o padrão', () => {
    const guardado = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => guardado.set(k, v) });
    const minhas = { ...PREFERENCIAS_PADRAO, tema: 'claro' as const, animacoes: 'reduzidas' as const };
    gravarPreferencias(minhas);
    expect([...guardado.keys()]).toEqual([CHAVE_DAS_PREFERENCIAS]);
    expect(lerPreferencias()).toEqual(minhas);

    const quebrado = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: quebrado, setItem: quebrado });
    expect(() => gravarPreferencias(minhas)).not.toThrow();
    expect(lerPreferencias()).toEqual(PREFERENCIAS_PADRAO);
  });

  it('"Igual ao celular" segue o sistema', () => {
    const p = PREFERENCIAS_PADRAO;
    expect([temaEfetivo(p, true), temaEfetivo(p, false)]).toEqual(['escuro', 'claro']);
    expect(temaEfetivo({ ...p, tema: 'claro' }, true)).toBe('claro');
    expect([movimentoReduzido(p, true), movimentoReduzido(p, false)]).toEqual([true, false]);
    expect(movimentoReduzido({ ...p, animacoes: 'reduzidas' }, false)).toBe(true);
    expect(movimentoReduzido({ ...p, animacoes: 'completas' }, true)).toBe(false);
  });
});
