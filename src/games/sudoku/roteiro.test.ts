import { describe, expect, it } from 'vitest';
import type { ModoDeErros } from './consultas';
import { UNIDADES, VIZINHOS, unidadesDe } from './motor/geometria';
import { gerarPuzzle } from './motor/gerador';
import { montarCelula, novaPartida, regrasDoSudoku as regras, type AcaoDoSudoku, type EstadoDoSudoku } from './regras';
import { VIBRA, degrauDaEscada, distancia, ondaDas, ondaFinal, roteiroDaJogada, unidadesCompletas, type Roteiro } from './roteiro';

const FACIL = gerarPuzzle(1, 2026);
const sol = (i: number) => Number(FACIL.solucao[i]);
const VAZIAS = [...FACIL.pistas].flatMap((ch, i) => (ch === '.' ? [i] : []));

function comecar(): EstadoDoSudoku {
  return novaPartida({ ...FACIL, semente: 2026, origem: 'livre', agora: 0 });
}
function agir(estado: EstadoDoSudoku, acao: AcaoDoSudoku): EstadoDoSudoku {
  return regras.aplicar(estado, acao, { autor: 'local', jogadores: [], agora: 60_000, aleatorio: Math.random });
}
/** O tabuleiro certo, menos as casas `faltando` (vazias). */
function quaseCheio(faltando: readonly number[]): EstadoDoSudoku {
  const e = comecar();
  const fora = new Set(faltando);
  return { ...e, celulas: e.celulas.map((_, i) => (fora.has(i) ? 0 : montarCelula(sol(i)))) };
}
/** Joga e devolve o roteiro. */
function jogar(antes: EstadoDoSudoku, acao: AcaoDoSudoku, modo: ModoDeErros = 'conflitos'): { r: Roteiro; depois: EstadoDoSudoku } {
  const depois = agir(antes, acao);
  return { r: roteiroDaJogada(antes, depois, acao, modo), depois };
}
const nomes = (r: Roteiro) => r.sons.map((s) => s.nome);
const MODOS: ModoDeErros[] = ['nunca', 'conflitos', 'naHora'];

/** Duas casas vazias que não se veem e têm números diferentes na solução. */
const [A, B] = (() => {
  for (const a of VAZIAS) for (const b of VAZIAS) if (a !== b && !VIZINHOS[a].includes(b) && sol(a) !== sol(b)) return [a, b];
  throw new Error('sem par');
})();

describe('colocar', () => {
  it('número comum: lapis e vibração curta', () => {
    const { r } = jogar(comecar(), { tipo: 'numero', celula: VAZIAS[0], digito: sol(VAZIAS[0]) });
    expect(nomes(r)).toEqual(['lapis']);
    expect(r.vibracao).toEqual({ padrao: VIBRA.numero, emMs: 0 });
    expect(r.onda).toEqual([]);
  });

  it('completa linha, coluna, caixa e número: a escada, o dígito e uma vibração só', () => {
    const { r } = jogar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: sol(A) });
    expect(nomes(r)).toEqual(['lapis', 'unidade', 'unidade', 'unidade', 'digito']);
    expect(r.sons.map((s) => s.emMs)).toEqual([0, 40, 110, 180, 280]);
    // 21 unidades completas antes (faltavam as 3 de A e as 3 de B): os degraus da 22ª à 24ª.
    const degraus = r.sons.filter((s) => s.nome === 'unidade').map((s) => s.degrau);
    expect(degraus).toEqual([22, 23, 24].map(degrauDaEscada));
    expect(r.sons.at(-1)?.digito).toBe(sol(A));
    expect(r.vibracao).toEqual({ padrao: VIBRA.unidadeEDigito, emMs: 0 });
    expect(r.pulso).toHaveLength(9);
    expect(r.onda.some((o) => o.celula === A)).toBe(false);
    expect(r.final).toBe(false);
  });

  it('a jogada final não toca unidade nem dígito', () => {
    for (const modo of MODOS) {
      const { r, depois } = jogar(quaseCheio([A]), { tipo: 'numero', celula: A, digito: sol(A) }, modo);
      expect(depois.fim?.tipo).toBe('resolvida');
      expect(r.final).toBe(true);
      expect(nomes(r)).toEqual(['lapis', 'vitoria']);
      expect(r.vibracao).toEqual({ padrao: VIBRA.vitoria, emMs: 620 });
      expect(r.onda).toEqual([]);
      expect(r.pulso).toEqual([]);
    }
  });

  it('conflito nunca celebra, mesmo enchendo a linha', () => {
    const errado = sol(B); // o único outro que não está esgotado
    for (const modo of ['conflitos', 'naHora'] as const) {
      const { r } = jogar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: errado }, modo);
      expect(nomes(r)).toEqual(['conflito']);
      expect(r.vibracao).toEqual({ padrao: VIBRA.erro, emMs: 0 });
      expect(r.onda).toEqual([]);
      expect(r.pulso).toEqual([]);
    }
  });

  it('"Nunca" não celebra nem toca conflito', () => {
    const errado = sol(B);
    const certo = jogar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: sol(A) }, 'nunca').r;
    expect(nomes(certo)).toEqual(['lapis']);
    expect(certo.onda).toEqual([]);
    const conflito = jogar(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: errado }, 'nunca').r;
    expect(nomes(conflito)).toEqual(['lapis']);
    expect(conflito.vibracao).toEqual({ padrao: VIBRA.numero, emMs: 0 });
  });

  it('"Na hora" não celebra unidade com erro; "Só conflitos" celebra', () => {
    // Uma linha com três vazias: duas trocadas entre si (sem repetir) e a última certa.
    const linha = UNIDADES.slice(0, 9).find((u) => u.filter((i) => VAZIAS.includes(i)).length >= 3)!;
    const [x, y, z] = linha.filter((i) => VAZIAS.includes(i));
    const e = comecar();
    const celulas = e.celulas.slice();
    for (const i of linha) if (i !== z && VAZIAS.includes(i)) celulas[i] = montarCelula(sol(i));
    celulas[x] = montarCelula(sol(y));
    celulas[y] = montarCelula(sol(x));
    const antes = { ...e, celulas };
    const linhaDeZ = unidadesDe(z)[0];
    const naHora = jogar(antes, { tipo: 'numero', celula: z, digito: sol(z) }, 'naHora').r;
    expect(nomes(naHora)).not.toContain('unidade');
    const soConflitos = jogar(antes, { tipo: 'numero', celula: z, digito: sol(z) }, 'conflitos').r;
    expect(nomes(soConflitos)).toContain('unidade');
    expect(soConflitos.onda.length).toBeGreaterThan(0);
    expect(soConflitos.onda.every((o) => UNIDADES[linhaDeZ].includes(o.celula))).toBe(true);
  });

  it('número errado com "Na hora" toca conflito', () => {
    const e = comecar();
    const casa = VAZIAS.find((i) => [1, 2, 3, 4, 5, 6, 7, 8, 9].some((d) => d !== sol(i) && VIZINHOS[i].every((v) => FACIL.pistas[v] !== String(d))))!;
    const d = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((x) => x !== sol(casa) && VIZINHOS[casa].every((v) => FACIL.pistas[v] !== String(x)))!;
    expect(nomes(jogar(e, { tipo: 'numero', celula: casa, digito: d }, 'naHora').r)).toEqual(['conflito']);
    expect(nomes(jogar(e, { tipo: 'numero', celula: casa, digito: d }, 'conflitos').r)).toEqual(['lapis']);
  });

  it('grade cheia com erro: o aviso, sem celebrar', () => {
    // Dois números trocados entre si, fora de qualquer unidade comum com a última casa.
    const antes = quaseCheio([A]);
    const celulas = antes.celulas.slice();
    const longe = VAZIAS.filter((i) => i !== A && !VIZINHOS[A].includes(i));
    const p = longe.find((i) => longe.some((j) => j !== i && unidadesDe(j)[0] === unidadesDe(i)[0]))!;
    const q = longe.find((j) => j !== p && unidadesDe(j)[0] === unidadesDe(p)[0])!;
    celulas[p] = montarCelula(sol(q));
    celulas[q] = montarCelula(sol(p));
    for (const modo of MODOS) {
      const { r } = jogar({ ...antes, celulas }, { tipo: 'numero', celula: A, digito: sol(A) }, modo);
      expect(nomes(r)).toEqual(['lapis', 'aviso']);
      expect(r.vibracao).toEqual({ padrao: VIBRA.erro, emMs: 0 });
      expect(r.final).toBe(false);
    }
  });

  it('anotações das vizinhas que somem', () => {
    const casa = VAZIAS[0];
    const vizinha = VAZIAS.find((i) => VIZINHOS[casa].includes(i))!;
    const e = agir(comecar(), { tipo: 'anotar', celula: vizinha, digito: sol(casa) });
    const { r } = jogar(e, { tipo: 'numero', celula: casa, digito: sol(casa) });
    expect(r.notasSairam).toEqual([vizinha]);
  });
});

describe('outras jogadas', () => {
  it('anotar e tirar a anotação', () => {
    const casa = VAZIAS[0];
    const um = jogar(comecar(), { tipo: 'anotar', celula: casa, digito: 3 });
    expect(nomes(um.r)).toEqual(['nota']);
    expect(um.r.vibracao).toBeNull();
    expect(nomes(jogar(um.depois, { tipo: 'anotar', celula: casa, digito: 3 }).r)).toEqual(['notaSai']);
  });

  it('apagar: número ou anotações', () => {
    const casa = VAZIAS[0];
    const comNumero = agir(comecar(), { tipo: 'numero', celula: casa, digito: sol(casa) });
    const numero = jogar(comNumero, { tipo: 'apagar', celula: casa, alvo: 'numero' }).r;
    expect(nomes(numero)).toEqual(['borracha']);
    expect(numero.numeroSaiu).toBe(casa);
    const comNotas = agir(comecar(), { tipo: 'anotar', celula: casa, digito: 2 });
    expect(nomes(jogar(comNotas, { tipo: 'apagar', celula: casa, alvo: 'anotacoes' }).r)).toEqual(['borrachaNotas']);
  });

  it('desfazer e refazer não celebram (nem uma unidade completa de novo)', () => {
    const completo = agir(quaseCheio([A, B]), { tipo: 'numero', celula: A, digito: sol(A) });
    // quaseCheio não tem histórico: desfaz a jogada de A.
    const desfeito = jogar(completo, { tipo: 'desfazer' });
    expect(nomes(desfeito.r)).toEqual(['desfazer']);
    expect(desfeito.r.clarao).toBe(A);
    expect(desfeito.r.vibracao).toBeNull();
    const refeito = jogar(desfeito.depois, { tipo: 'refazer' });
    expect(nomes(refeito.r)).toEqual(['refazer']);
    expect(refeito.r.onda).toEqual([]);
    expect(refeito.r.pulso).toEqual([]);
  });

  it('nada mudou: roteiro vazio', () => {
    const e = comecar();
    const r = roteiroDaJogada(e, e, { tipo: 'desfazer' }, 'conflitos');
    expect(r.sons).toEqual([]);
    expect(r.vibracao).toBeNull();
    expect(nomes(jogar(e, { tipo: 'verificar' }).r)).toEqual([]);
  });

  it('preencher anotações', () => {
    expect(nomes(jogar(comecar(), { tipo: 'preencherAnotacoes' }).r)).toEqual(['preencher']);
  });
});

describe('a escada e as ondas', () => {
  it('degrau: de Ré5 (1ª unidade) a Si6 (27ª)', () => {
    expect(degrauDaEscada(1)).toBe(0);
    expect(degrauDaEscada(14)).toBe(5);
    expect(degrauDaEscada(26)).toBe(9);
    expect(degrauDaEscada(27)).toBe(9);
    expect(degrauDaEscada(0)).toBe(0);
  });

  it('conta só as unidades cheias e sem repetição', () => {
    expect(unidadesCompletas(quaseCheio([]).celulas)).toBe(27);
    expect(unidadesCompletas(quaseCheio([A]).celulas)).toBe(24);
  });

  it('a onda: menor atraso por casa, sem a casa jogada', () => {
    const [linha, coluna, caixa] = unidadesDe(40);
    const onda = ondaDas([linha, coluna, caixa], 40);
    expect(onda).toHaveLength(8 + 8 + 4);
    const de = (i: number) => onda.find((o) => o.celula === i)?.atraso;
    expect(de(41)).toBe(25); // na linha, 25 ms (e não os 60 da caixa)
    expect(de(44)).toBe(100);
    expect(de(30)).toBe(60); // só na caixa, diagonal
  });

  it('a onda final cobre as 81 casas, até 440 ms', () => {
    const onda = ondaFinal(0);
    expect(onda).toHaveLength(81);
    expect(Math.max(...onda.map((o) => o.atraso))).toBe(440);
    expect(distancia(0, 80)).toBe(8);
  });
});
