import { describe, expect, it } from 'vitest';
import { UNIDADES, VIZINHOS, bit, saoVizinhos, unidadesDe } from './motor/geometria';
import { gerarPuzzle } from './motor/gerador';
import {
  TEXTO_DA_GRADE_CHEIA,
  ajudasUsadas,
  casasPreenchidas,
  conflitos,
  gradeCheiaComErro,
  ordemDasCaixas,
  esgotados,
  estadosVisuais,
  focoDoNumero,
  temAjuda,
  formatarTempo,
  oQueCompletou,
  resumoDoSave,
  rotuloDoNivel,
  type ModoDeErros,
  type Olhar,
} from './consultas';
import { guardarPartida, montarCelula, novaPartida, regrasDoSudoku as regras, valorDe, type AcaoDoSudoku, type EstadoDoSudoku } from './regras';

const FACIL = gerarPuzzle(1, 2026);
const sol = (i: number) => Number(FACIL.solucao[i]);
const VAZIAS = [...FACIL.pistas].flatMap((ch, i) => (ch === '.' ? [i] : []));
const PISTAS = [...FACIL.pistas].flatMap((ch, i) => (ch === '.' ? [] : [i]));

function comecar(): EstadoDoSudoku {
  return novaPartida({ ...FACIL, semente: 2026, origem: 'livre', agora: 0 });
}
function agir(estado: EstadoDoSudoku, ...acoes: AcaoDoSudoku[]): EstadoDoSudoku {
  return acoes.reduce((e, a) => regras.aplicar(e, a, { autor: 'local', jogadores: [], agora: 60_000, aleatorio: Math.random }), estado);
}
const olhar = (extra: Partial<Olhar> = {}): Olhar => ({ selecionada: null, foco: null, modo: 'conflitos', ...extra });

/** Uma casa vazia vizinha de uma pista: pôr o número da pista nela faz conflito. */
const CONFLITO = (() => {
  const casa = VAZIAS.find((i) => VIZINHOS[i].some((v) => FACIL.pistas[v] !== '.'))!;
  const pista = VIZINHOS[casa].find((v) => FACIL.pistas[v] !== '.')!;
  return { casa, pista, digito: Number(FACIL.pistas[pista]) };
})();

/** Uma casa vazia e um número errado que não repete nada. */
const ERRADA = (() => {
  for (const i of VAZIAS) {
    for (let d = 1; d <= 9; d++) {
      if (d !== sol(i) && VIZINHOS[i].every((v) => FACIL.pistas[v] !== String(d))) return { celula: i, digito: d };
    }
  }
  throw new Error('sem casa');
})();

describe('conflitos e esgotados', () => {
  it('acha os dois lados da repetição', () => {
    const e = agir(comecar(), { tipo: 'numero', celula: CONFLITO.casa, digito: CONFLITO.digito });
    expect([...conflitos(e)].sort((a, b) => a - b)).toEqual([CONFLITO.casa, CONFLITO.pista].sort((a, b) => a - b));
    expect(conflitos(comecar()).size).toBe(0);
  });

  it('casas preenchidas contam pistas e números do jogador', () => {
    expect(casasPreenchidas(comecar())).toBe(PISTAS.length);
    expect(casasPreenchidas(agir(comecar(), { tipo: 'numero', celula: VAZIAS[0], digito: sol(VAZIAS[0]) }))).toBe(PISTAS.length + 1);
  });

  it('esgotado é ter os 9 no tabuleiro', () => {
    const d = sol(VAZIAS[0]);
    const e = agir(comecar(), ...VAZIAS.filter((i) => sol(i) === d).map((i): AcaoDoSudoku => ({ tipo: 'numero', celula: i, digito: d })));
    expect(esgotados(e)).toContain(d);
    expect(esgotados(comecar()).length).toBeLessThan(9);
  });
});

describe('estado visual: "Mostrar erros" nos 3 modos ([9])', () => {
  const comConflito = agir(comecar(), { tipo: 'numero', celula: CONFLITO.casa, digito: CONFLITO.digito });
  const comErro = agir(comecar(), { tipo: 'numero', ...ERRADA });
  const ver = (e: EstadoDoSudoku, modo: ModoDeErros, i: number) => estadosVisuais(e, olhar({ modo }))[i];

  it('número repetido: Nunca não marca nada', () => {
    const v = ver(comConflito, 'nunca', CONFLITO.casa);
    expect(v).toMatchObject({ conflito: false, erro: false, tinta: 'jogador', fundo: 'normal' });
    expect(ver(comConflito, 'nunca', CONFLITO.pista).conflito).toBe(false);
  });

  it('número repetido: Só conflitos marca os dois; a pista fica em tinta (decisão 12.4)', () => {
    expect(ver(comConflito, 'conflitos', CONFLITO.casa)).toMatchObject({ conflito: true, erro: false, tinta: 'erro', fundo: 'conflito' });
    expect(ver(comConflito, 'conflitos', CONFLITO.pista)).toMatchObject({ conflito: true, tinta: 'pista', fundo: 'conflito' });
  });

  it('número repetido: Na hora marca o conflito e risca o errado', () => {
    expect(ver(comConflito, 'naHora', CONFLITO.casa)).toMatchObject({ conflito: true, erro: true, tinta: 'erro' });
    expect(ver(comConflito, 'naHora', CONFLITO.pista)).toMatchObject({ conflito: true, erro: false, tinta: 'pista' });
  });

  it('número errado sem repetição: só Na hora mostra', () => {
    expect(ver(comErro, 'nunca', ERRADA.celula)).toMatchObject({ conflito: false, erro: false, tinta: 'jogador' });
    expect(ver(comErro, 'conflitos', ERRADA.celula)).toMatchObject({ conflito: false, erro: false, tinta: 'jogador' });
    expect(ver(comErro, 'naHora', ERRADA.celula)).toMatchObject({ conflito: false, erro: true, tinta: 'erro' });
  });

  it('Nunca: os conflitos revelados por [10] aparecem; os novos não', () => {
    const revelado = agir(comConflito, { tipo: 'revelarConflitos' });
    expect(ver(revelado, 'nunca', CONFLITO.casa).conflito).toBe(true);
    expect(ver(revelado, 'nunca', CONFLITO.pista).conflito).toBe(true);
  });

  it('o risco de "Verificar agora" aparece em qualquer modo, sem pintar o número', () => {
    const verificado = agir(comErro, { tipo: 'verificar' });
    for (const modo of ['nunca', 'conflitos'] as const) expect(ver(verificado, modo, ERRADA.celula)).toMatchObject({ erro: true, tinta: 'jogador' });
  });

  it('casa vazia não tem tinta; pista tem tinta de pista', () => {
    expect(ver(comecar(), 'conflitos', VAZIAS[0]).tinta).toBeNull();
    expect(ver(comecar(), 'conflitos', PISTAS[0]).tinta).toBe('pista');
  });
});

describe('estado visual: seleção e destaques ([5])', () => {
  it('selecionada, cruz, caixa, iguais e anotações iguais', () => {
    const p = PISTAS[0];
    const d = Number(FACIL.pistas[p]);
    const comNota = VAZIAS.find((i) => !saoVizinhos(i, p) && VIZINHOS[i].every((v) => FACIL.pistas[v] !== String(d)));
    let e = comecar();
    if (comNota !== undefined) e = agir(e, { tipo: 'anotar', celula: comNota, digito: d });
    const v = estadosVisuais(e, olhar({ selecionada: p }));
    const [linha, coluna, caixa] = unidadesDe(p);
    expect(v[p].fundo).toBe('selecionada');
    expect(v[p].igual).toBe(true);
    for (let i = 0; i < 81; i++) {
      if (i === p) continue;
      const [l, c, cx] = unidadesDe(i);
      const igual = valorDe(e.celulas[i]) === d;
      expect(v[i].igual).toBe(igual);
      const esperado = igual ? 'igual' : l === linha || c === coluna ? 'cruz' : cx === caixa ? 'caixa' : 'normal';
      expect(v[i].fundo).toBe(esperado);
    }
    if (comNota !== undefined) expect(v[comNota].notasAcesas).toBe(bit(d));
  });

  it('casa vazia selecionada: só cruz e caixa', () => {
    const v = estadosVisuais(comecar(), olhar({ selecionada: VAZIAS[0] }));
    expect(v.some((x) => x.igual)).toBe(false);
  });

  it('Config: sem cruz, só a seleção; sem iguais, nada aceso (o foco do número sempre acende)', () => {
    const p = PISTAS[0];
    const d = Number(FACIL.pistas[p]);
    const semCruz = estadosVisuais(comecar(), olhar({ selecionada: p, cruz: false }));
    expect(semCruz[p].fundo).toBe('selecionada');
    expect(semCruz.some((x) => x.fundo === 'cruz' || x.fundo === 'caixa')).toBe(false);
    expect(semCruz.filter((x) => x.igual).length).toBeGreaterThan(1);
    const semIguais = estadosVisuais(comecar(), olhar({ selecionada: p, iguais: false }));
    expect(semIguais.some((x) => x.igual || x.notasAcesas)).toBe(false);
    expect(semIguais.some((x) => x.fundo === 'cruz')).toBe(true);
    const foco = estadosVisuais(comecar(), olhar({ foco: d, iguais: false }));
    expect(foco[p].igual).toBe(true);
  });

  it('a seleção vale mais que o conflito, e o triângulo continua', () => {
    const e = agir(comecar(), { tipo: 'numero', celula: CONFLITO.casa, digito: CONFLITO.digito });
    expect(estadosVisuais(e, olhar({ selecionada: CONFLITO.casa }))[CONFLITO.casa]).toMatchObject({ fundo: 'selecionada', conflito: true });
  });
});

describe('foco do número ([7])', () => {
  it('limpa onde o número pode ir, véu no resto, iguais em destaque; sem cruz nem seleção', () => {
    const d = sol(VAZIAS[0]);
    const limpa = VAZIAS.find((i) => VIZINHOS[i].every((v) => FACIL.pistas[v] !== String(d)))!;
    const naoPode = VAZIAS.find((i) => VIZINHOS[i].some((v) => FACIL.pistas[v] === String(d)))!;
    const e = agir(comecar(), { tipo: 'anotar', celula: limpa, digito: d }, { tipo: 'anotar', celula: naoPode, digito: d });
    const foco = focoDoNumero(e, d);
    expect(foco).toContain(limpa);
    expect(foco).not.toContain(naoPode);
    // Nunca olha a solução: é só a regra.
    for (let i = 0; i < 81; i++) {
      const pode = !valorDe(e.celulas[i]) && VIZINHOS[i].every((v) => valorDe(e.celulas[v]) !== d);
      expect(foco.includes(i)).toBe(pode);
    }
    const v = estadosVisuais(e, olhar({ foco: d, selecionada: VAZIAS[0] }));
    for (let i = 0; i < 81; i++) {
      const igual = valorDe(e.celulas[i]) === d;
      expect(v[i].fundo).toBe(igual ? 'igual' : foco.includes(i) ? 'normal' : 'veu');
    }
    expect(v[limpa].notasAcesas).toBe(bit(d));
    expect(v[naoPode].notasAcesas).toBe(0);
  });
});

describe('estado visual: dica, desistência e solução', () => {
  it('degrau 1 contorna a unidade; degrau 3 marca o alvo e o porquê', () => {
    const e = comecar();
    const um = estadosVisuais(e, olhar({ dica: { degrau: 1, unidades: [18], alvo: null, base: [] } }));
    for (let i = 0; i < 81; i++) expect(um[i].naDica).toBe(UNIDADES[18].includes(i));
    const [alvo] = VAZIAS;
    const tres = estadosVisuais(e, olhar({ dica: { degrau: 3, unidades: [18], alvo, base: [PISTAS[0]] } }));
    expect(tres[alvo].fundo).toBe('dica');
    expect(tres[PISTAS[0]].porque).toBe(true);
    expect(tres.some((x) => x.naDica)).toBe(false);
  });

  it('depois de desistir, os errados ganham o risco; com a solução vista, o grafite', () => {
    const desistiu = agir(comecar(), { tipo: 'numero', ...ERRADA }, { tipo: 'desistir' });
    const v = estadosVisuais(desistiu, olhar({ modo: 'nunca' }));
    expect(v[ERRADA.celula].erro).toBe(true);
    expect(v.every((x) => x.grafite === 0)).toBe(true);
    const viu = estadosVisuais(agir(desistiu, { tipo: 'mostrarSolucao' }), olhar());
    expect(viu[ERRADA.celula].grafite).toBe(sol(ERRADA.celula));
    const outra = VAZIAS.find((i) => i !== ERRADA.celula)!;
    expect(viu[outra].grafite).toBe(sol(outra));
    expect(viu[PISTAS[0]].grafite).toBe(0);
  });
});

describe('o que uma jogada completou', () => {
  it('linha, coluna, caixa e número, com certo e sem repetição', () => {
    // Enche tudo menos uma casa, com a solução; a última jogada completa as 3 unidades e o número.
    const ultima = VAZIAS[VAZIAS.length - 1];
    const d = sol(ultima);
    const antes = agir(comecar(), ...VAZIAS.filter((i) => i !== ultima).map((i): AcaoDoSudoku => ({ tipo: 'numero', celula: i, digito: sol(i) })));
    const depois = agir(antes, { tipo: 'numero', celula: ultima, digito: d });
    const c = oQueCompletou(antes, depois, ultima);
    expect(c.unidades.map((u) => u.unidade)).toEqual(unidadesDe(ultima));
    expect(c.unidades.every((u) => u.certa && u.semRepeticao)).toBe(true);
    expect(c.digito).toEqual({ digito: d, semConflito: true, certo: true });
  });

  it('unidade cheia com erro e com repetição', () => {
    const [l] = unidadesDe(CONFLITO.casa);
    const resto = UNIDADES[l].filter((i) => i !== CONFLITO.casa && FACIL.pistas[i] === '.');
    const antes = agir(comecar(), ...resto.map((i): AcaoDoSudoku => ({ tipo: 'numero', celula: i, digito: sol(i) })));
    const errado = agir(antes, { tipo: 'numero', celula: CONFLITO.casa, digito: CONFLITO.digito });
    const linha = oQueCompletou(antes, errado, CONFLITO.casa).unidades.find((u) => u.unidade === l);
    // A pista do conflito pode estar na coluna ou na caixa; na linha, o número repete ou só está errado.
    expect(linha).toMatchObject({ unidade: l, certa: false });
  });

  it('apagar ou jogada que não completa: nada', () => {
    const [a] = VAZIAS;
    const e1 = agir(comecar(), { tipo: 'numero', celula: a, digito: sol(a) });
    expect(oQueCompletou(comecar(), e1, a)).toEqual({ unidades: [], digito: null });
    const e2 = agir(e1, { tipo: 'apagar', celula: a, alvo: 'numero' });
    expect(oQueCompletou(e1, e2, a)).toEqual({ unidades: [], digito: null });
  });

  it('o 9º número em conflito', () => {
    const e = comecar();
    const d = CONFLITO.digito;
    // Monta à mão 8 do dígito com o conflito e completa o 9º.
    const celulas = e.celulas.slice();
    celulas[CONFLITO.casa] = montarCelula(d);
    let n = celulas.filter((c) => valorDe(c) === d).length;
    const livres = VAZIAS.filter((i) => i !== CONFLITO.casa && !valorDe(celulas[i]));
    let k = 0;
    while (n < 8) (celulas[livres[k++]] = d), n++;
    const antes = { ...e, celulas };
    const depois = agir(antes, { tipo: 'numero', celula: livres[k], digito: d });
    expect(oQueCompletou(antes, depois, livres[k]).digito).toEqual({ digito: d, semConflito: false, certo: false });
  });
});

describe('textos', () => {
  it('tempo', () => {
    expect(formatarTempo(0)).toBe('00:00');
    expect(formatarTempo(462_999)).toBe('07:42');
    expect(formatarTempo(3_723_000)).toBe('1:02:03');
    expect(formatarTempo(-5)).toBe('00:00');
  });

  it('a linha do card "Continuar partida"', () => {
    const medio = { ...comecar(), nivel: 2 as const };
    const tela = { lapis: false, dicas: [] };
    const save = guardarPartida(null, { estado: medio, tela }, 0);
    expect(resumoDoSave(save, 462_000)).toBe('Sudoku · ●● Médio · 07:42');
    const dia = novaPartida({ ...FACIL, semente: 1, origem: 'diario', data: '2026-12-17', agora: 0 });
    expect(resumoDoSave(guardarPartida(save, { estado: dia, tela }, 0), 190_000)).toBe('Sudoku · Do dia · 03:10');
    expect(resumoDoSave({ v: 1, ativa: 'livre' }, 0)).toBe('Sudoku');
    expect(rotuloDoNivel(3)).toBe('●●● Difícil');
  });
});

describe('[10] grade cheia com erro e [14] vitória', () => {
  it('cheia e errada liga a faixa; cheia e certa é vitória', () => {
    let e = agir(comecar(), { tipo: 'continuar' });
    const a = VAZIAS[0];
    const b = VAZIAS.find((i) => sol(i) !== sol(a))!;
    for (const i of VAZIAS.filter((i) => i !== a && i !== b)) e = agir(e, { tipo: 'numero', celula: i, digito: sol(i) });
    expect(gradeCheiaComErro(e)).toBe(false);
    // As duas últimas trocadas: com solução única, sobra repetição.
    const errado = agir(e, { tipo: 'numero', celula: a, digito: sol(b) }, { tipo: 'numero', celula: b, digito: sol(a) });
    expect(gradeCheiaComErro(errado)).toBe(true);
    expect(conflitos(errado).size).toBeGreaterThan(0);
    const certo = agir(e, { tipo: 'numero', celula: a, digito: sol(a) }, { tipo: 'numero', celula: b, digito: sol(b) });
    expect(certo.fim?.tipo).toBe('resolvida');
    expect(gradeCheiaComErro(certo)).toBe(false);
    expect([...ordemDasCaixas(certo)].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('cada modo tem o seu texto', () => {
    expect(TEXTO_DA_GRADE_CHEIA.nunca[0]).toBe('Tem algo errado.');
    expect(TEXTO_DA_GRADE_CHEIA.conflitos[0]).toBe('Quase!');
  });

  it('lista as ajudas sem punir', () => {
    const nada = { dicas: 0, preencheu: false, errosNaHora: false, verificou: 0 };
    expect(ajudasUsadas(nada)).toEqual([]);
    expect(ajudasUsadas({ dicas: 2, preencheu: true, errosNaHora: true, verificou: 1 })).toEqual(['2 dicas', 'verificar', 'preencher anotações', 'erros na hora']);
    expect(ajudasUsadas({ ...nada, dicas: 1 })).toEqual(['1 dica']);
    expect(temAjuda(nada)).toBe(false);
    for (const uma of [{ dicas: 1 }, { preencheu: true }, { errosNaHora: true }, { verificou: 1 }]) expect(temAjuda({ ...nada, ...uma })).toBe(true);
  });
});
