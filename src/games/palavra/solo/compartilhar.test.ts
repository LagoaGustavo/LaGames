import { describe, expect, it } from 'vitest';
import { TENTATIVAS } from '../motor/dicas';
import { textoDeCompartilhar } from './compartilhar';
import { lancesDe, type Partida } from './regras';

const HOJE = '2026-12-22';
const DIA: Partida = { id: 'd:' + HOJE, data: HOJE, secreta: 'canto', palpites: ['tempo', 'tanto', 'canto'], exigente: false, fim: 'acertou' };
const NAO_DEU: Partida = { ...DIA, palpites: ['tempo', 'tanto', 'manto', 'santo', 'pinto', 'conta'], fim: 'naoDeu' };
const livre = (p: Partida): Partida => ({ ...p, id: 'l:1:canto', data: undefined });

describe('o texto de compartilhar', () => {
  it('diz o jogo, a data e em quantas; termina no endereço', () => {
    expect(textoDeCompartilhar(DIA, HOJE, false)).toBe('Letras, 22 de dezembro: achei a palavra do dia em 3 de 6.\nlagames.lagames.workers.dev');
    expect(textoDeCompartilhar(NAO_DEU, HOJE, false)).toBe('Letras, 22 de dezembro: hoje não deu.\nlagames.lagames.workers.dev');
    expect(textoDeCompartilhar(livre(DIA), HOJE, false)).toBe('Letras: achei a palavra em 3 de 6.\nlagames.lagames.workers.dev');
  });

  it('a de ontem não diz "hoje"', () => {
    expect(textoDeCompartilhar(NAO_DEU, '2026-12-23', false)).toMatch(/^Letras, 22 de dezembro: não deu\.\n/);
  });

  it('com desenho: uma linha por tentativa, com as formas da grade', () => {
    expect(textoDeCompartilhar(DIA, HOJE, true).split('\n')).toEqual(['Letras, 22 de dezembro: achei a palavra do dia em 3 de 6.', '○◌◌◌●', '◌●●●●', '●●●●●', 'lagames.lagames.workers.dev']);
    expect(textoDeCompartilhar(NAO_DEU, HOJE, true).split('\n')).toHaveLength(TENTATIVAS + 2);
  });

  it('nunca leva a palavra, nem um palpite: outra partida com as mesmas dicas dá o mesmo texto', () => {
    const outra: Partida = { ...DIA, secreta: 'porta', palpites: ['tigre', 'corta', 'porta'] };
    const gemea: Partida = { ...DIA, secreta: 'forte', palpites: ['tigre', 'corte', 'forte'] };
    expect(lancesDe(outra).slice(1).map((l) => l.dicas)).toEqual(lancesDe(gemea).slice(1).map((l) => l.dicas));
    expect(textoDeCompartilhar({ ...outra, palpites: outra.palpites.slice(1) }, HOJE, true)).toBe(textoDeCompartilhar({ ...gemea, palpites: gemea.palpites.slice(1) }, HOJE, true));
    for (const partida of [DIA, NAO_DEU, livre(DIA), livre(NAO_DEU), outra, gemea]) {
      const texto = textoDeCompartilhar(partida, HOJE, true).toLowerCase();
      for (const palavra of [partida.secreta, ...partida.palpites]) expect(texto).not.toContain(palavra);
    }
  });
});
