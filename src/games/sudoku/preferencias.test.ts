import { describe, expect, it } from 'vitest';
import { PREFERENCIAS_PADRAO, comAviso, interpretarPreferencias, movimentoReduzido, temaEfetivo, voltarAoPadrao } from './preferencias';

describe('preferências ([13])', () => {
  it('sem nada guardado, ou estragado: o padrão do estudo 6.10', () => {
    for (const texto of [null, '{', '[]', '7', 'null']) expect(interpretarPreferencias(texto)).toEqual(PREFERENCIAS_PADRAO);
    expect(PREFERENCIAS_PADRAO).toMatchObject({ cruz: true, iguais: true, erros: 'conflitos', cronometro: true, tema: 'sistema', numerosMaiores: false, som: true, vibracao: true, animacoes: 'sistema' });
  });

  it('lê campo a campo: o que vier errado volta ao padrão', () => {
    const lidas = interpretarPreferencias(JSON.stringify({ erros: 'naHora', tema: 'roxo', cruz: false, som: 'sim', animacoes: 'reduzidas', ultimoNivel: 4, veterano: true }));
    expect(lidas).toEqual({ ...PREFERENCIAS_PADRAO, erros: 'naHora', cruz: false, animacoes: 'reduzidas', ultimoNivel: 4, veterano: true });
    expect(interpretarPreferencias('{"ultimoNivel":9}').ultimoNivel).toBeNull();
  });

  it('"Voltar ao padrão" mantém o que não é opção', () => {
    const p = { ...PREFERENCIAS_PADRAO, tema: 'escuro' as const, erros: 'nunca' as const, veterano: true, ultimoNivel: 3 as const };
    expect(voltarAoPadrao(p)).toEqual({ ...PREFERENCIAS_PADRAO, veterano: true, ultimoNivel: 3 });
  });

  it('avisos de primeira vez: só os conhecidos, e "Voltar ao padrão" não os traz de volta', () => {
    expect(interpretarPreferencias('{"avisos":["impresso","xis",3,"segurar"]}').avisos).toEqual(['segurar', 'impresso']);
    expect(interpretarPreferencias('{"avisos":"impresso"}').avisos).toEqual([]);
    const p = comAviso(PREFERENCIAS_PADRAO, 'anotacoes');
    expect(p.avisos).toEqual(['anotacoes']);
    expect(comAviso(p, 'anotacoes')).toBe(p);
    expect(voltarAoPadrao({ ...p, tema: 'escuro' }).avisos).toEqual(['anotacoes']);
  });

  it('tema e movimento: "Igual ao celular" segue o sistema', () => {
    const p = PREFERENCIAS_PADRAO;
    expect(temaEfetivo(p, true)).toBe('escuro');
    expect(temaEfetivo(p, false)).toBe('claro');
    expect(temaEfetivo({ ...p, tema: 'claro' }, true)).toBe('claro');
    expect(movimentoReduzido(p, true)).toBe(true);
    expect(movimentoReduzido(p, false)).toBe(false);
    expect(movimentoReduzido({ ...p, animacoes: 'reduzidas' }, false)).toBe(true);
    expect(movimentoReduzido({ ...p, animacoes: 'completas' }, true)).toBe(false);
  });
});
