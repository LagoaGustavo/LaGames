import { describe, expect, it } from 'vitest';
import { FORCA_DA_MANILHA } from '../cartas/pecas';
import { BARALHO, naipeDe, postoDe, proximoPosto, type Carta } from '../motor/cartas';
import {
  ESTILO_PADRAO,
  ESTILOS_DAS_MANILHAS,
  TETO_DE_PARTICULAS,
  criarMemoriaDoPA,
  forcaNaMao,
  planoDoPA,
  receitaDoPA,
  type ForcaDaManilha,
  type TipoDePA,
} from './roteiro';

const FORCAS: readonly ForcaDaManilha[] = [1, 2, 3, 4];
const TIPOS: readonly TipoDePA[] = ['completo', 'curto'];
const soma = (lista: readonly number[]) => lista.reduce((a, b) => a + b, 0);
/** Quanto tempo o motor fica ligado: as posições pares do padrão. */
const ligado = (padrao: readonly number[]) => soma(padrao.filter((_, i) => i % 2 === 0));

describe('estilos', () => {
  it('Naipe vivo é o padrão; Carta rara é a opção', () => {
    expect(ESTILO_PADRAO).toBe('naipe-vivo');
    expect(ESTILOS_DAS_MANILHAS).toEqual(['naipe-vivo', 'carta-rara']);
  });
});

describe('forcaNaMao', () => {
  it('vira 4: os 5 são as manilhas, do pica-fumo (1) ao zap (4); o resto é 0', () => {
    expect(['5o', '5e', '5c', '5p', '7c', '4p', '3o'].map((c) => forcaNaMao(c as Carta, '4c'))).toEqual([1, 2, 3, 4, 0, 0, 0]);
    expect(forcaNaMao('4p', '3o')).toBe(4); // o ciclo: vira 3, manilhas os 4
  });

  it('com todas as viras, bate com a força pelo naipe das cartas (FORCA_DA_MANILHA)', () => {
    for (const vira of BARALHO) {
      for (const carta of BARALHO) {
        const esperada = postoDe(carta) === proximoPosto(postoDe(vira)) ? FORCA_DA_MANILHA[naipeDe(carta)] : 0;
        expect(forcaNaMao(carta, vira), `${carta} com a vira ${vira}`).toBe(esperada);
      }
    }
  });
});

describe('receitas', () => {
  it('o PA vai de 0,6 s na pica-fumo a 1,4 s no zap, e o curto é bem mais curto', () => {
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      expect(FORCAS.map((f) => receitaDoPA(estilo, f, 'completo').duracao)).toEqual([600, 850, 1100, 1400]);
      for (const f of FORCAS) {
        const curto = receitaDoPA(estilo, f, 'curto').duracao;
        expect(curto).toBeLessThanOrEqual(receitaDoPA(estilo, f, 'completo').duracao / 2);
        expect(curto).toBeGreaterThan(0);
      }
    }
  });

  it('a duração cresce com a força, no completo e no curto', () => {
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      for (const pa of TIPOS) {
        const duracoes = FORCAS.map((f) => receitaDoPA(estilo, f, pa).duracao);
        for (let i = 1; i < 4; i++) expect(duracoes[i]).toBeGreaterThan(duracoes[i - 1]!);
      }
    }
  });

  it('a vibração cresce com a força (tempo ligado) e o curto vibra menos', () => {
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      for (const pa of TIPOS) {
        const tempos = FORCAS.map((f) => ligado(receitaDoPA(estilo, f, pa).vibrar));
        for (let i = 1; i < 4; i++) expect(tempos[i], `${estilo} ${pa} força ${i + 1}`).toBeGreaterThan(tempos[i - 1]!);
      }
      for (const f of FORCAS) {
        const completo = receitaDoPA(estilo, f, 'completo').vibrar;
        const curto = receitaDoPA(estilo, f, 'curto').vibrar;
        expect(ligado(curto)).toBeLessThan(ligado(completo));
        for (const ms of [...completo, ...curto]) expect(Number.isInteger(ms) && ms > 0).toBe(true);
        // Padrão de vibração termina ligado (posição par) e cabe dentro do PA.
        expect(completo.length % 2).toBe(1);
        expect(soma(completo)).toBeLessThanOrEqual(receitaDoPA(estilo, f, 'completo').duracao);
      }
    }
  });

  it('cada PA sozinho cabe no teto de partículas, e o zap solta mais que as outras', () => {
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      for (const pa of TIPOS) {
        const totais = FORCAS.map((f) => soma(receitaDoPA(estilo, f, pa).rajadas));
        for (const t of totais) expect(t).toBeLessThanOrEqual(TETO_DE_PARTICULAS);
        expect(Math.max(...totais)).toBe(totais[3]);
      }
    }
  });
});

describe('plano do PA', () => {
  it('sem manilha, nada toca', () => {
    expect(planoDoPA('naipe-vivo', [0, 0, 0], 'completo')).toEqual([]);
    expect(planoDoPA('carta-rara', [], 'curto')).toEqual([]);
  });

  it('uma manilha: começa logo depois de abrir, vibra e solta tudo', () => {
    const [zap, ...resto] = planoDoPA('naipe-vivo', [0, 4, 0], 'completo');
    expect(resto).toEqual([]);
    expect(zap).toEqual({ indice: 1, forca: 4, atraso: 90, duracao: 1400, vibrar: [90, 40, 60, 30, 220], rajadas: [24], principal: true });
    const [pica] = planoDoPA('carta-rara', [1, 0, 0], 'curto');
    expect(pica).toEqual({ indice: 0, forca: 1, atraso: 0, duracao: 300, vibrar: [15], rajadas: [], principal: true });
  });

  it('Naipe vivo, duas manilhas: a mais fraca primeiro, a mais forte quando a outra acaba; só ela vibra', () => {
    const plano = planoDoPA('naipe-vivo', [4, 0, 3], 'completo');
    expect(plano.map((p) => [p.indice, p.forca, p.atraso, p.principal])).toEqual([
      [2, 3, 90, false],
      [0, 4, 90 + 1100 + 80, true],
    ]);
    expect(plano[0]!.vibrar).toEqual([]);
    expect(plano[1]!.vibrar).toEqual(receitaDoPA('naipe-vivo', 4, 'completo').vibrar);
    // Encadeados não dividem o teto: cada um tem o seu.
    expect(plano.map((p) => p.rajadas)).toEqual([[7, 5], [24]]);
    const curto = planoDoPA('naipe-vivo', [3, 0, 4], 'curto');
    expect(curto.map((p) => p.atraso)).toEqual([90, 90 + 500 + 80]);
  });

  it('Carta rara, duas manilhas: sobrepostas e dividindo o teto de partículas', () => {
    const plano = planoDoPA('carta-rara', [3, 0, 4], 'completo');
    expect(plano.map((p) => [p.indice, p.atraso, p.principal])).toEqual([
      [0, 0, false],
      [2, 320, true],
    ]);
    expect(plano.map((p) => p.rajadas)).toEqual([[12], [12, 6]]);
    expect(planoDoPA('carta-rara', [3, 0, 4], 'curto').map((p) => p.atraso)).toEqual([0, 150]);
  });

  it('as 4 juntas: todas na mesma hora, dividindo o teto; o zap é a principal', () => {
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      const plano = planoDoPA(estilo, [4, 3, 2, 1], 'completo', true);
      expect(plano.map((p) => p.forca)).toEqual([1, 2, 3, 4]);
      expect(new Set(plano.map((p) => p.atraso)).size).toBe(1);
      expect(soma(plano.flatMap((p) => p.rajadas))).toBeLessThanOrEqual(TETO_DE_PARTICULAS);
      expect(plano.filter((p) => p.principal).map((p) => p.forca)).toEqual([4]);
    }
  });

  it('em toda mão possível: ordem crescente, uma principal só, horas em ordem e teto respeitado', () => {
    // Todas as mãos de 1 a 3 cartas com 0 a 3 manilhas diferentes, em todas as posições.
    const opcoes: (ForcaDaManilha | 0)[] = [0, 1, 2, 3, 4];
    const maos: (ForcaDaManilha | 0)[][] = [];
    for (const a of opcoes) {
      maos.push([a]);
      for (const b of opcoes) {
        maos.push([a, b]);
        for (const c of opcoes) maos.push([a, b, c]);
      }
    }
    const validas = maos.filter((m) => {
      const manilhas = m.filter((f) => f > 0);
      return new Set(manilhas).size === manilhas.length;
    });
    for (const estilo of ESTILOS_DAS_MANILHAS) {
      for (const pa of TIPOS) {
        for (const mao of validas) {
          const plano = planoDoPA(estilo, mao, pa);
          expect(plano).toHaveLength(mao.filter((f) => f > 0).length);
          if (!plano.length) continue;
          for (let i = 1; i < plano.length; i++) {
            expect(plano[i]!.forca).toBeGreaterThan(plano[i - 1]!.forca);
            expect(plano[i]!.atraso).toBeGreaterThan(plano[i - 1]!.atraso);
          }
          expect(plano.filter((p) => p.principal)).toEqual([plano[plano.length - 1]]);
          expect(plano.filter((p) => p.vibrar.length > 0)).toEqual([plano[plano.length - 1]]);
          for (const p of plano) expect(mao[p.indice]).toBe(p.forca);
          // O que toca ao mesmo tempo nunca passa do teto.
          for (const p of plano) {
            const juntos = plano.filter((q) => q.atraso < p.atraso + p.duracao && p.atraso < q.atraso + q.duracao);
            expect(soma(juntos.flatMap((q) => q.rajadas))).toBeLessThanOrEqual(TETO_DE_PARTICULAS);
          }
        }
      }
    }
  });
});

describe('PA completo e curto', () => {
  it('completo na 1ª abertura, curto ao reabrir, completo de novo numa mão nova', () => {
    const proximo = criarMemoriaDoPA();
    expect(proximo(1)).toBe('completo');
    expect(proximo(1)).toBe('curto');
    expect(proximo(1)).toBe('curto');
    expect(proximo(2)).toBe('completo');
    expect(proximo(2)).toBe('curto');
    expect(proximo('mão 3')).toBe('completo');
  });

  it('cada mão (componente) tem a sua memória', () => {
    const a = criarMemoriaDoPA();
    const b = criarMemoriaDoPA();
    expect(a(7)).toBe('completo');
    expect(b(7)).toBe('completo');
    expect(a(7)).toBe('curto');
  });
});
