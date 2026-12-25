import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CHAVE_DAS_PREFERENCIAS,
  PREFERENCIAS_PADRAO,
  gravarPreferencias,
  interpretarPreferencias,
  lerPreferencias,
  movimentoReduzido,
  temaEfetivo,
  type Preferencias,
} from './preferencias';

const TROCADAS: Preferencias = {
  tema: 'escuro',
  destacar: false,
  som: false,
  vibracao: false,
  mostrarTempo: true,
  movimento: 'reduzido',
  veterano: true,
  ultimoTamanho: 'media',
};

afterEach(() => vi.unstubAllGlobals());

describe('interpretarPreferencias', () => {
  it('lê de volta tudo o que foi guardado', () => {
    expect(interpretarPreferencias(JSON.stringify(TROCADAS))).toEqual(TROCADAS);
  });

  it('sem nada, ou com texto que não é um objeto, é o padrão', () => {
    for (const texto of [null, '', '{quebrado', '42', 'null', '[]', '"oi"']) {
      expect(interpretarPreferencias(texto)).toEqual(PREFERENCIAS_PADRAO);
    }
  });

  it('um campo estragado volta ao padrão sem levar os outros', () => {
    const texto = JSON.stringify({ ...TROCADAS, tema: 'roxo', som: 'não', ultimoTamanho: 'longa', movimento: 3 });
    expect(interpretarPreferencias(texto)).toEqual({ ...TROCADAS, tema: 'sistema', som: true, ultimoTamanho: 'sortida', movimento: 'sistema' });
  });

  it('o guardado pela versão antiga continua valendo; o que saiu é ignorado', () => {
    const texto = JSON.stringify({ ...TROCADAS, avisar: false, ultimoNivel: 'dificil' });
    expect(interpretarPreferencias(texto)).toEqual(TROCADAS);
  });

  it("'curta' guardada pela versão antiga era só o padrão dela; guardada pela de agora, é escolha", () => {
    const curta = { ...TROCADAS, ultimoTamanho: 'curta' };
    expect(interpretarPreferencias(JSON.stringify({ ...curta, ultimoNivel: 'facil' })).ultimoTamanho).toBe('sortida');
    expect(interpretarPreferencias(JSON.stringify(curta)).ultimoTamanho).toBe('curta');
  });
});

describe('guardar no aparelho', () => {
  it('grava e lê', () => {
    const dados = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => void dados.set(k, v) });
    gravarPreferencias(TROCADAS);
    expect([...dados.keys()]).toEqual([CHAVE_DAS_PREFERENCIAS]);
    expect(lerPreferencias()).toEqual(TROCADAS);
  });

  it('armazenamento bloqueado: usa o padrão e não quebra', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado });
    expect(() => gravarPreferencias(TROCADAS)).not.toThrow();
    expect(lerPreferencias()).toEqual(PREFERENCIAS_PADRAO);
  });
});

describe('o que vale de verdade', () => {
  it('tema: a escolha manda; "sistema" segue o celular', () => {
    expect(temaEfetivo({ ...TROCADAS, tema: 'claro' }, true)).toBe('claro');
    expect(temaEfetivo({ ...TROCADAS, tema: 'escuro' }, false)).toBe('escuro');
    expect(temaEfetivo({ ...TROCADAS, tema: 'sistema' }, true)).toBe('escuro');
    expect(temaEfetivo({ ...TROCADAS, tema: 'sistema' }, false)).toBe('claro');
  });

  it('movimento: a escolha manda; "sistema" segue o celular', () => {
    expect(movimentoReduzido({ ...TROCADAS, movimento: 'completo' }, true)).toBe(false);
    expect(movimentoReduzido({ ...TROCADAS, movimento: 'reduzido' }, false)).toBe(true);
    expect(movimentoReduzido({ ...TROCADAS, movimento: 'sistema' }, true)).toBe(true);
    expect(movimentoReduzido({ ...TROCADAS, movimento: 'sistema' }, false)).toBe(false);
  });
});
