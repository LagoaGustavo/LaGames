import { describe, expect, it } from 'vitest';
import { anuncioDaJogada, nomeDaUnidade, ondeEsta, rotuloDaCelula, rotuloDaTecla, tempoFalado, textoDoConflito } from './anuncios';
import type { ModoDeErros } from './consultas';
import { VIZINHOS, bit, unidadesDe } from './motor/geometria';
import { gerarPuzzle } from './motor/gerador';
import { montarCelula, novaPartida, regrasDoSudoku as regras, type AcaoDoSudoku, type EstadoDoSudoku } from './regras';
import { roteiroDaJogada } from './roteiro';

const FACIL = gerarPuzzle(1, 2026);
const sol = (i: number) => Number(FACIL.solucao[i]);
const VAZIAS = [...FACIL.pistas].flatMap((ch, i) => (ch === '.' ? [i] : []));
const PISTA = [...FACIL.pistas].findIndex((ch) => ch !== '.');

function comecar(): EstadoDoSudoku {
  return novaPartida({ ...FACIL, semente: 2026, origem: 'livre', agora: 0 });
}
function quaseCheio(faltando: readonly number[]): EstadoDoSudoku {
  const e = comecar();
  const fora = new Set(faltando);
  return { ...e, celulas: e.celulas.map((_, i) => (fora.has(i) ? 0 : montarCelula(sol(i)))) };
}
function falar(antes: EstadoDoSudoku, acao: AcaoDoSudoku, modo: ModoDeErros = 'conflitos'): string | null {
  const depois = regras.aplicar(antes, acao, { autor: 'local', jogadores: [], agora: 462_000, aleatorio: Math.random });
  return anuncioDaJogada(antes, depois, acao, roteiroDaJogada(antes, depois, acao, modo), modo);
}

const [A, B] = (() => {
  for (const a of VAZIAS) for (const b of VAZIAS) if (a !== b && !VIZINHOS[a].includes(b) && sol(a) !== sol(b)) return [a, b];
  throw new Error('sem par');
})();
/** Uma casa vazia e um número que já está na linha dela (conflito na linha). */
const [C, REPETIDO] = (() => {
  for (const c of VAZIAS) {
    const linha = Math.floor(c / 9);
    for (let k = 0; k < 9; k++) {
      const v = Number(FACIL.pistas[linha * 9 + k]);
      if (v) return [c, v];
    }
  }
  throw new Error('sem conflito');
})();

const VISUAL = { valor: 0, notas: 0, fundo: 'normal' as const, tinta: null, conflito: false, erro: false, grafite: 0, porque: false };

describe('rótulos ([5], 6)', () => {
  it('onde está a casa, contado de 1', () => {
    expect(ondeEsta(0)).toBe('Linha 1, coluna 1, caixa 1');
    expect(ondeEsta(2 * 9 + 4)).toBe('Linha 3, coluna 5, caixa 2');
    expect(ondeEsta(80)).toBe('Linha 9, coluna 9, caixa 9');
    expect([0, 13, 26].map(nomeDaUnidade)).toEqual(['linha 1', 'coluna 5', 'caixa 9']);
  });

  it('casa com número, vazia, com anotações, da dica e com a solução', () => {
    const i = 2 * 9 + 4;
    expect(rotuloDaCelula(i, { ...VISUAL, valor: 7, tinta: 'pista' })).toBe('Linha 3, coluna 5, caixa 2: 7, dado');
    expect(rotuloDaCelula(i, { ...VISUAL, valor: 7, tinta: 'erro', conflito: true, erro: true })).toBe('Linha 3, coluna 5, caixa 2: 7, conflito, errado');
    expect(rotuloDaCelula(i, VISUAL)).toBe('Linha 3, coluna 5, caixa 2: vazia');
    expect(rotuloDaCelula(i, { ...VISUAL, notas: bit(1) | bit(4) | bit(9) })).toBe('Linha 3, coluna 5, caixa 2: vazia, anotações 1 4 9');
    expect(rotuloDaCelula(i, { ...VISUAL, fundo: 'dica', porque: true })).toBe('Linha 3, coluna 5, caixa 2: vazia, casa da dica, prova da dica');
    expect(rotuloDaCelula(i, { ...VISUAL, grafite: 3, notas: bit(2) })).toBe('Linha 3, coluna 5, caixa 2: vazia, solução 3');
  });

  it('teclas: número, lápis e esgotada', () => {
    expect(rotuloDaTecla(4, false, false)).toBe('4');
    expect(rotuloDaTecla(4, true, false)).toBe('Anotar 4');
    expect(rotuloDaTecla(4, false, true)).toBe('4, todos no tabuleiro');
  });

  it('tempo falado', () => {
    expect(tempoFalado(462_000)).toBe('7 minutos e 42 segundos');
    expect(tempoFalado(60_000)).toBe('1 minuto');
    expect(tempoFalado(1_000)).toBe('1 segundo');
    expect(tempoFalado(-5)).toBe('0 segundos');
    expect(tempoFalado(3_600_000)).toBe('1 hora');
    expect(tempoFalado(2 * 3_600_000 + 120_000)).toBe('2 horas e 2 minutos');
  });
});

describe('o que cada jogada fala', () => {
  it('número comum: o número e o lugar', () => {
    const c = VAZIAS[0];
    expect(falar(comecar(), { tipo: 'numero', celula: c, digito: sol(c) })).toBe(`${sol(c)} na ${ondeEsta(c).toLowerCase()}.`);
  });

  it('a mesma tecla apaga', () => {
    const c = VAZIAS[0];
    const e = falar(comecar(), { tipo: 'numero', celula: c, digito: sol(c) });
    expect(e).not.toBeNull();
    const com = regras.aplicar(comecar(), { tipo: 'numero', celula: c, digito: sol(c) }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random });
    expect(falar(com, { tipo: 'numero', celula: c, digito: sol(c) })).toBe(`Apagado. ${ondeEsta(c)}: vazia.`);
  });

  it('completa linha, coluna, caixa e número', () => {
    const [l, col, cx] = unidadesDe(A);
    const texto = falar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: sol(A) });
    expect(texto).toContain(`Linha ${l + 1} completa.`);
    expect(texto).toContain(`Coluna ${col - 8} completa.`);
    expect(texto).toContain(`Caixa ${cx - 17} completa.`);
    expect(texto).toContain(`Todos os ${sol(A)} colocados.`);
  });

  it('modo Nunca: não fala unidade completa nem conflito (12.7)', () => {
    const texto = falar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: sol(A) }, 'nunca');
    expect(texto).toBe(`${sol(A)} na ${ondeEsta(A).toLowerCase()}.`);
    expect(falar(comecar(), { tipo: 'numero', celula: C, digito: REPETIDO }, 'nunca')).not.toContain('Conflito');
  });

  it('conflito: "dois 7 na linha 4"', () => {
    const texto = falar(comecar(), { tipo: 'numero', celula: C, digito: REPETIDO });
    expect(texto).toContain(`Conflito: dois ${REPETIDO} na linha ${Math.floor(C / 9) + 1}.`);
  });

  it('"Na hora": número errado sem repetição', () => {
    // Um número que não repete nada na casa, mas não é o da solução.
    const e = comecar();
    const vistos = new Set(VIZINHOS[A].map((i) => Number(FACIL.pistas[i]) || 0));
    const errado = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => d !== sol(A) && !vistos.has(d));
    if (!errado) return;
    expect(falar(e, { tipo: 'numero', celula: A, digito: errado }, 'naHora')).toBe(`${errado} na ${ondeEsta(A).toLowerCase()}. Número errado.`);
  });

  it('vitória: o tempo por extenso', () => {
    expect(falar(quaseCheio([A]), { tipo: 'numero', celula: A, digito: sol(A) })).toMatch(/^Sudoku resolvido em /);
  });

  it('anotar, apagar, desfazer e refazer', () => {
    const c = VAZIAS[0];
    const ctx = { autor: 'local' as const, jogadores: [], agora: 0, aleatorio: Math.random };
    expect(falar(comecar(), { tipo: 'anotar', celula: c, digito: 4 })).toBe('Anotação 4.');
    const anotado = regras.aplicar(comecar(), { tipo: 'anotar', celula: c, digito: 4 }, ctx);
    expect(falar(anotado, { tipo: 'anotar', celula: c, digito: 4 })).toBe('Anotação 4 tirada.');
    expect(falar(anotado, { tipo: 'apagar', celula: c, alvo: 'anotacoes' })).toBe('Anotações apagadas.');
    const posto = regras.aplicar(comecar(), { tipo: 'numero', celula: c, digito: sol(c) }, ctx);
    expect(falar(posto, { tipo: 'apagar', celula: c, alvo: 'numero' })).toBe(`Número apagado. ${ondeEsta(c)}: vazia.`);
    expect(falar(posto, { tipo: 'desfazer' })).toBe(`Desfeito: ${ondeEsta(c).toLowerCase()}.`);
    const desfeito = regras.aplicar(posto, { tipo: 'desfazer' }, ctx);
    expect(falar(desfeito, { tipo: 'refazer' })).toBe(`Refeito: ${ondeEsta(c).toLowerCase()}.`);
  });

  it('nada mudou, ou ação sem fala própria: null', () => {
    const e = comecar();
    const acao = { tipo: 'numero', celula: A, digito: 1 } as const;
    expect(anuncioDaJogada(e, e, acao, roteiroDaJogada(e, e, acao, 'conflitos'), 'conflitos')).toBeNull();
    expect(falar(e, { tipo: 'preencherAnotacoes' })).toBeNull();
    expect(falar(comecar(), { tipo: 'pausar' })).toBeNull();
  });

  it('conflito: texto da unidade, ou null sem número', () => {
    const e = comecar();
    expect(textoDoConflito(e.celulas, A)).toBeNull();
    expect(textoDoConflito(e.celulas, PISTA)).toBeNull();
  });
});
