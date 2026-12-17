import { describe, expect, it } from 'vitest';
import { criarPartidaLocal } from '../../core/partida-local';
import { AcaoInvalida } from '../../core/sala/contrato';
import { UNIDADES, VIZINHOS, bit, saoVizinhos } from './motor/geometria';
import { gerarPuzzle } from './motor/gerador';
import { mulberry32 } from './motor/aleatorio';
import {
  DICAS_LEMBRADAS,
  TRAVA_DO_DESFAZER,
  casasEmConflito,
  estadoVazio,
  guardarPartida,
  lembrarDica,
  lerAcao,
  lerSave,
  montarCelula,
  notasDe,
  novaPartida,
  pausarAoAbrir,
  pontoCerto,
  regrasDoSudoku as regras,
  tempoDe,
  tirarPartida,
  valorDe,
  type AcaoDoSudoku,
  type EstadoDoSudoku,
  type SaveDoSudoku,
} from './regras';

const FACIL = gerarPuzzle(1, 2026);
const OUTRO = gerarPuzzle(1, 7);

/** Uma partida controlada: relógio manual. */
function jogo(puzzle = FACIL, origem: 'livre' | 'diario' = 'livre') {
  let agora = 1_000_000;
  let estado =
    origem === 'livre'
      ? novaPartida({ ...puzzle, semente: 2026, origem, agora })
      : novaPartida({ ...puzzle, semente: 2026, origem, data: '2026-12-17', agora });
  const api = {
    get estado() {
      return estado;
    },
    set estado(e: EstadoDoSudoku) {
      estado = e;
    },
    get agora() {
      return agora;
    },
    agir(acao: AcaoDoSudoku | Record<string, unknown>) {
      estado = regras.aplicar(estado, regras.lerAcao(acao), { autor: 'local', jogadores: [], agora, aleatorio: Math.random });
      return api;
    },
    /** A mensagem da recusa (e o estado não muda). */
    recusa(acao: AcaoDoSudoku): string {
      try {
        regras.aplicar(estado, acao, { autor: 'local', jogadores: [], agora, aleatorio: Math.random });
      } catch (erro) {
        expect(erro).toBeInstanceOf(AcaoInvalida);
        return (erro as Error).message;
      }
      throw new Error('A ação devia ter sido recusada.');
    },
    passar(ms: number) {
      agora += ms;
      return api;
    },
  };
  return api;
}

const sol = (i: number, p = FACIL) => Number(p.solucao[i]);
const vazias = (p = FACIL) => [...p.pistas].flatMap((ch, i) => (ch === '.' ? [i] : []));
const pistas = (p = FACIL) => [...p.pistas].flatMap((ch, i) => (ch === '.' ? [] : [i]));
const valores = (e: EstadoDoSudoku) => e.celulas.map(valorDe);
/** Um dígito errado para a casa que não repete nada (se houver). */
function erradoSemRepetir(e: EstadoDoSudoku, i: number): number | null {
  for (let d = 1; d <= 9; d++) {
    if (d === Number(e.solucao[i])) continue;
    if (VIZINHOS[i].every((v) => valorDe(e.celulas[v]) !== d)) return d;
  }
  return null;
}
/** Uma casa vazia e um dígito errado para ela que não repete nada. */
function jogadaErrada(e: EstadoDoSudoku): { celula: number; digito: number } {
  for (let i = 0; i < 81; i++) {
    if (valorDe(e.celulas[i])) continue;
    const d = erradoSemRepetir(e, i);
    if (d) return { celula: i, digito: d };
  }
  throw new Error('Sem jogada errada possível.');
}

describe('partida nova', () => {
  it('nasce das pistas, com o relógio correndo', () => {
    const j = jogo();
    const e = j.estado;
    expect(e.id).toBe(`l:2026:${j.agora}`);
    expect(e.celulas.map((c) => (c ? String(c) : '.')).join('')).toBe(FACIL.pistas);
    expect(e.tempo).toEqual({ acumulado: 0, desde: j.agora });
    expect(e.fim).toBeNull();
    expect(jogo(FACIL, 'diario').estado.id).toBe('d:2026-12-17');
  });

  it('recusa semente fora do que o save aceita', () => {
    expect(() => novaPartida({ ...FACIL, semente: -1, origem: 'livre', agora: 0 })).toThrow('Puzzle inválido.');
    expect(() => novaPartida({ ...FACIL, semente: 2 ** 32, origem: 'livre', agora: 0 })).toThrow('Puzzle inválido.');
  });

  it('recusa puzzle inválido', () => {
    expect(() => novaPartida({ ...FACIL, solucao: OUTRO.solucao, semente: 1, origem: 'livre', agora: 0 })).toThrow();
    expect(() => novaPartida({ ...FACIL, pistas: '.'.repeat(81), semente: 1, origem: 'livre', agora: 0 })).toThrow();
  });

  it('o estado vazio do contrato recusa tudo', () => {
    const e = regras.inicial();
    expect(() => regras.aplicar(e, { tipo: 'numero', celula: 0, digito: 1 }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random })).toThrow(
      'Nenhuma partida aberta.',
    );
    expect(() => regras.aplicar(e, { tipo: 'recomecar' }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random })).toThrow(AcaoInvalida);
    expect(regras.visao(e, 'local', [])).toBe(e);
  });
});

describe('número', () => {
  it('coloca, limpa as anotações da casa e só aquele número nos 20 vizinhos, numa jogada', () => {
    const j = jogo();
    const [a] = vazias();
    const d = sol(a);
    const vizinhoVazio = VIZINHOS[a].find((v) => !valorDe(j.estado.celulas[v]))!;
    const longe = vazias().find((v) => v !== a && !saoVizinhos(a, v))!;
    const outro = d === 9 ? 8 : 9;
    j.agir({ tipo: 'anotar', celula: a, digito: outro });
    j.agir({ tipo: 'anotar', celula: vizinhoVazio, digito: d }).agir({ tipo: 'anotar', celula: vizinhoVazio, digito: outro });
    j.agir({ tipo: 'anotar', celula: longe, digito: d });
    const antes = j.estado;
    j.agir({ tipo: 'numero', celula: a, digito: d });
    expect(j.estado.celulas[a]).toBe(d);
    expect(notasDe(j.estado.celulas[vizinhoVazio])).toBe(bit(outro));
    expect(notasDe(j.estado.celulas[longe])).toBe(bit(d));
    expect(j.estado.desfazer.length).toBe(antes.desfazer.length + 1);
    expect(j.estado.desfazer.at(-1)![0]).toBe(a);
    // As anotações dos vizinhos voltam junto num desfazer só.
    j.agir({ tipo: 'desfazer' });
    expect(j.estado.celulas).toEqual(antes.celulas);
    j.agir({ tipo: 'refazer' });
    expect(j.estado.celulas[a]).toBe(d);
    expect(notasDe(j.estado.celulas[vizinhoVazio])).toBe(bit(outro));
  });

  it('a mesma tecla apaga; outra troca', () => {
    const j = jogo();
    const [a] = vazias();
    const errado = erradoSemRepetir(j.estado, a)!;
    j.agir({ tipo: 'numero', celula: a, digito: errado });
    j.agir({ tipo: 'numero', celula: a, digito: sol(a) });
    expect(valorDe(j.estado.celulas[a])).toBe(sol(a));
    j.agir({ tipo: 'numero', celula: a, digito: sol(a) });
    expect(j.estado.celulas[a]).toBe(0);
    expect(j.estado.desfazer).toHaveLength(3);
  });

  it('pista é imutável', () => {
    const j = jogo();
    const p = pistas()[0];
    for (const acao of [
      { tipo: 'numero', celula: p, digito: 1 },
      { tipo: 'anotar', celula: p, digito: 1 },
      { tipo: 'apagar', celula: p, alvo: 'numero' },
    ] as AcaoDoSudoku[])
      expect(j.recusa(acao)).toBe('Esse número veio impresso.');
  });

  it('número esgotado é recusado, inclusive para apagar; o Apagar tira', () => {
    const j = jogo();
    const d = sol(vazias()[0]);
    const deD = vazias().filter((i) => sol(i) === d);
    for (const i of deD) j.agir({ tipo: 'numero', celula: i, digito: d });
    const outra = vazias().find((i) => sol(i) !== d)!;
    expect(j.recusa({ tipo: 'numero', celula: outra, digito: d })).toBe(`Os ${d} estão no tabuleiro.`);
    expect(j.recusa({ tipo: 'numero', celula: deD[0], digito: d })).toBe(`Os ${d} estão no tabuleiro.`);
    expect(j.recusa({ tipo: 'anotar', celula: outra, digito: d })).toBe(`Os ${d} estão no tabuleiro.`);
    j.agir({ tipo: 'apagar', celula: deD[0], alvo: 'numero' });
    expect(j.estado.celulas[deD[0]]).toBe(0);
  });

  it('desligar a anotação de um número esgotado sempre pode', () => {
    const j = jogo();
    const d = sol(vazias()[0]);
    const outra = vazias().find((i) => sol(i) !== d)!;
    // Com repetição, a anotação sobrevive aos 9 (montado à mão).
    const celulas = j.estado.celulas.slice();
    celulas[outra] = montarCelula(0, bit(d));
    let n = celulas.filter((c) => valorDe(c) === d).length;
    for (const i of vazias()) if (n < 9 && i !== outra && !valorDe(celulas[i])) (celulas[i] = d), n++;
    j.estado = { ...j.estado, celulas };
    j.agir({ tipo: 'anotar', celula: outra, digito: d });
    expect(notasDe(j.estado.celulas[outra])).toBe(0);
  });

  it('uma jogada nova esvazia o refazer', () => {
    const j = jogo();
    const [a, b] = vazias();
    j.agir({ tipo: 'numero', celula: a, digito: sol(a) }).agir({ tipo: 'desfazer' });
    expect(j.estado.refazer).toHaveLength(1);
    j.agir({ tipo: 'numero', celula: b, digito: sol(b) });
    expect(j.estado.refazer).toHaveLength(0);
    expect(j.recusa({ tipo: 'refazer' })).toBe('Nada para refazer.');
  });
});

describe('anotar e apagar', () => {
  it('anotar alterna e só em casa sem número', () => {
    const j = jogo();
    const [a] = vazias();
    j.agir({ tipo: 'anotar', celula: a, digito: 3 }).agir({ tipo: 'anotar', celula: a, digito: 7 });
    expect(notasDe(j.estado.celulas[a])).toBe(bit(3) | bit(7));
    j.agir({ tipo: 'anotar', celula: a, digito: 3 });
    expect(notasDe(j.estado.celulas[a])).toBe(bit(7));
    j.agir({ tipo: 'numero', celula: a, digito: sol(a) });
    expect(j.recusa({ tipo: 'anotar', celula: a, digito: 1 })).toBe('Apague o número para anotar.');
    j.agir({ tipo: 'desfazer' });
    expect(notasDe(j.estado.celulas[a])).toBe(bit(7));
  });

  it('apagar tira o número ou as anotações', () => {
    const j = jogo();
    const [a, b] = vazias();
    expect(j.recusa({ tipo: 'apagar', celula: a, alvo: 'anotacoes' })).toBe('Nada para apagar.');
    j.agir({ tipo: 'anotar', celula: a, digito: 1 }).agir({ tipo: 'anotar', celula: a, digito: 2 });
    j.agir({ tipo: 'apagar', celula: a, alvo: 'anotacoes' });
    expect(j.estado.celulas[a]).toBe(0);
    j.agir({ tipo: 'numero', celula: b, digito: sol(b) });
    expect(j.recusa({ tipo: 'apagar', celula: b, alvo: 'anotacoes' })).toBe('Nada para apagar.');
    j.agir({ tipo: 'apagar', celula: b, alvo: 'numero' });
    expect(j.estado.celulas[b]).toBe(0);
    j.agir({ tipo: 'desfazer' });
    expect(j.estado.celulas[b]).toBe(sol(b));
  });

  it('desfazer sem histórico é recusado', () => {
    expect(jogo().recusa({ tipo: 'desfazer' })).toBe('Nada para desfazer.');
  });
});

describe('tempo e pausa', () => {
  it('acumula pelo relógio injetado e recusa jogar pausado', () => {
    const j = jogo();
    j.passar(5_000).agir({ tipo: 'pausar' });
    expect(j.estado.tempo).toEqual({ acumulado: 5_000, desde: null });
    j.agir({ tipo: 'pausar' }); // de novo: nada muda
    expect(j.recusa({ tipo: 'numero', celula: vazias()[0], digito: 1 })).toBe('A partida está pausada.');
    j.passar(60_000);
    expect(tempoDe(j.estado, j.agora)).toBe(5_000);
    j.agir({ tipo: 'continuar' }).agir({ tipo: 'continuar' }).passar(2_000);
    expect(tempoDe(j.estado, j.agora)).toBe(7_000);
  });

  it('pausar o que já está parado não é recusado, nem depois do fim', () => {
    const j = jogo();
    j.agir({ tipo: 'desistir' });
    const fim = j.estado;
    j.agir({ tipo: 'pausar' });
    expect(j.estado).toBe(fim);
    expect(j.recusa({ tipo: 'continuar' })).toBe('A partida acabou.');
  });

  it('app morto: o relógio para no último save', () => {
    const j = jogo();
    j.passar(3_000).agir({ tipo: 'numero', celula: vazias()[0], digito: sol(vazias()[0]) });
    const salvoEm = j.agora;
    const save = guardarPartida(null, { estado: j.estado, tela: { lapis: true, dicas: [] } }, salvoEm);
    const lido = lerSave(JSON.parse(JSON.stringify(save))).save!;
    const reaberto = pausarAoAbrir(lido, salvoEm);
    expect(reaberto.livre!.estado.tempo).toEqual({ acumulado: 3_000, desde: null });
    expect(reaberto.livre!.tela.lapis).toBe(true);
  });

  it('só um relógio corre entre os dois espaços', () => {
    const livre = jogo();
    const diario = jogo(OUTRO, 'diario');
    let save = guardarPartida(null, { estado: livre.estado, tela: { lapis: false, dicas: [] } }, livre.agora);
    save = guardarPartida(save, { estado: diario.estado, tela: { lapis: false, dicas: [] } }, livre.agora + 4_000);
    expect(save.ativa).toBe('diario');
    expect(save.livre!.estado.tempo).toEqual({ acumulado: 4_000, desde: null });
    expect(save.diario!.estado.tempo.desde).not.toBeNull();
    const correndo = [save.livre!, save.diario!].filter((e) => e.estado.tempo.desde !== null);
    expect(correndo).toHaveLength(1);
    expect(tirarPartida(save, 'diario')).toEqual({ v: 1, ativa: 'livre', livre: save.livre });
    expect(tirarPartida(tirarPartida(save, 'diario')!, 'livre')).toBeNull();
  });
});

describe('vitória', () => {
  it('completar com a solução resolve e para o tempo', () => {
    const j = jogo();
    j.passar(10_000);
    for (const i of vazias()) j.agir({ tipo: 'numero', celula: i, digito: sol(i) });
    expect(j.estado.fim).toEqual({ tipo: 'resolvida', em: j.agora, tempo: 10_000 });
    expect(j.estado.tempo.desde).toBeNull();
    expect(j.estado.caixas.slice().sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(j.recusa({ tipo: 'desfazer' })).toBe('A partida acabou.');
    expect(j.recusa({ tipo: 'recomecar' })).toBe('A partida acabou.');
  });

  it('vitória ⇔ cheia sem conflito ⇔ solução (jogadas ao acaso)', () => {
    for (const semente of [1, 2, 3, 4, 5, 6]) {
      const puzzle = gerarPuzzle(1, semente);
      const j = jogo(puzzle);
      const sorteio = mulberry32(semente);
      const casas = vazias(puzzle);
      const fim = (): EstadoDoSudoku['fim'] => j.estado.fim;
      for (let passo = 0; passo < 400 && !fim(); passo++) {
        const i = casas[Math.floor(sorteio() * casas.length)];
        const d = sorteio() < 0.85 ? sol(i, puzzle) : 1 + Math.floor(sorteio() * 9);
        try {
          j.agir({ tipo: 'numero', celula: i, digito: d });
        } catch (erro) {
          expect(erro).toBeInstanceOf(AcaoInvalida);
        }
        const v = valores(j.estado);
        const cheia = v.every((x) => x > 0);
        const semConflito = casasEmConflito(j.estado.celulas).size === 0;
        const ehSolucao = v.join('') === puzzle.solucao;
        expect(fim()?.tipo === 'resolvida').toBe(cheia && semConflito);
        expect(cheia && semConflito).toBe(ehSolucao);
      }
    }
  });

  it('cheia com erro não resolve', () => {
    const j = jogo();
    const casas = vazias();
    // Troca dois números da solução numa linha: a linha fica cheia, as colunas repetem.
    const linha = UNIDADES.slice(0, 9).find((u) => u.filter((i) => casas.includes(i)).length >= 2)!;
    const [a, b] = linha.filter((i) => casas.includes(i));
    const celulas = j.estado.celulas.slice();
    for (const i of casas) celulas[i] = sol(i);
    celulas[a] = 0;
    celulas[b] = sol(a);
    j.estado = { ...j.estado, celulas };
    j.agir({ tipo: 'numero', celula: a, digito: sol(b) });
    expect(valores(j.estado).every((v) => v > 0)).toBe(true);
    expect(j.estado.fim).toBeNull();
    expect(casasEmConflito(j.estado.celulas).size).toBeGreaterThan(0);
  });
});

describe('caixas, marcas e revelados', () => {
  it('a ordem das caixas segue as jogadas e o desfazer tira a caixa', () => {
    const j = jogo();
    const caixa = (cx: number) => UNIDADES[18 + cx].filter((i) => vazias().includes(i));
    const ordem = [4, 0];
    for (const cx of ordem) for (const i of caixa(cx)) j.agir({ tipo: 'numero', celula: i, digito: sol(i) });
    expect(j.estado.caixas.filter((cx) => ordem.includes(cx))).toEqual(ordem);
    j.agir({ tipo: 'desfazer' });
    expect(j.estado.caixas).not.toContain(0);
    j.agir({ tipo: 'refazer' });
    expect(j.estado.caixas.at(-1)).toBe(0);
  });

  it('verificar marca os errados e conta; a marca sai quando o número muda e não volta no desfazer', () => {
    const j = jogo();
    const errada = jogadaErrada(j.estado);
    const certa = vazias().find((i) => i !== errada.celula && !saoVizinhos(i, errada.celula))!;
    j.agir({ tipo: 'numero', ...errada }).agir({ tipo: 'numero', celula: certa, digito: sol(certa) });
    j.agir({ tipo: 'verificar' });
    expect(j.estado.marcados).toEqual([errada.celula]);
    expect(j.estado.ajudas.verificou).toBe(1);
    j.agir({ tipo: 'apagar', celula: errada.celula, alvo: 'numero' });
    expect(j.estado.marcados).toEqual([]);
    j.agir({ tipo: 'desfazer' });
    expect(valorDe(j.estado.celulas[errada.celula])).toBe(errada.digito);
    expect(j.estado.marcados).toEqual([]);
  });

  it('marcarErro: só número errado', () => {
    const j = jogo();
    const errada = jogadaErrada(j.estado);
    expect(j.recusa({ tipo: 'marcarErro', celula: errada.celula })).toBe('Esse número não está errado.');
    j.agir({ tipo: 'numero', ...errada }).agir({ tipo: 'marcarErro', celula: errada.celula });
    expect(j.estado.marcados).toEqual([errada.celula]);
  });

  it('revelados ficam até o conflito acabar; repetições novas não entram', () => {
    const j = jogo();
    const [a] = vazias();
    const p = VIZINHOS[a].find((v) => FACIL.pistas[v] !== '.')!;
    j.agir({ tipo: 'numero', celula: a, digito: Number(FACIL.pistas[p]) }).agir({ tipo: 'revelarConflitos' });
    expect(j.estado.revelados).toEqual([a, p].sort((x, y) => x - y));
    j.agir({ tipo: 'apagar', celula: a, alvo: 'numero' });
    expect(j.estado.revelados).toEqual([]);
  });
});

describe('ajudas', () => {
  it('preencher anotações: o que a regra permite, a interseção onde já anotou, uma jogada', () => {
    const j = jogo();
    const [a, b] = vazias();
    const fora = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => VIZINHOS[b].some((v) => valorDe(j.estado.celulas[v]) === d))!;
    j.agir({ tipo: 'anotar', celula: b, digito: sol(b) }).agir({ tipo: 'anotar', celula: b, digito: fora });
    j.agir({ tipo: 'preencherAnotacoes' });
    expect(j.estado.ajudas.preencheu).toBe(true);
    expect(notasDe(j.estado.celulas[b])).toBe(bit(sol(b)));
    const vistos = VIZINHOS[a].map((v) => valorDe(j.estado.celulas[v])).filter(Boolean);
    for (let d = 1; d <= 9; d++) expect(!!(notasDe(j.estado.celulas[a]) & bit(d))).toBe(!vistos.includes(d));
    expect(j.estado.desfazer).toHaveLength(3);
    j.agir({ tipo: 'desfazer' });
    expect(notasDe(j.estado.celulas[a])).toBe(0);
    expect(j.estado.ajudas.preencheu).toBe(true);
  });

  it('usarDica conta; aplicarDica confere e é uma jogada', () => {
    const j = jogo();
    const [a] = vazias();
    const vizinho = VIZINHOS[a].find((v) => !valorDe(j.estado.celulas[v]))!;
    const outro = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((d) => d !== sol(vizinho) && d !== sol(a))!;
    j.agir({ tipo: 'anotar', celula: vizinho, digito: outro }).agir({ tipo: 'anotar', celula: vizinho, digito: sol(vizinho) });
    j.agir({ tipo: 'usarDica' });
    expect(j.estado.ajudas.dicas).toBe(1);
    expect(j.recusa({ tipo: 'aplicarDica', celula: a, digito: sol(a) === 1 ? 2 : 1, eliminar: [] })).toBe('Essa dica não confere com o tabuleiro.');
    expect(j.recusa({ tipo: 'aplicarDica', celula: a, digito: sol(a), eliminar: [{ celula: vizinho, mascara: bit(sol(vizinho)) }] })).toBe(
      'Essa dica não confere com o tabuleiro.',
    );
    const antes = j.estado;
    j.agir({ tipo: 'aplicarDica', celula: a, digito: sol(a), eliminar: [{ celula: vizinho, mascara: bit(outro) }] });
    expect(j.estado.celulas[a]).toBe(sol(a));
    expect(notasDe(j.estado.celulas[vizinho])).toBe(bit(sol(vizinho)));
    expect(j.estado.desfazer.length).toBe(antes.desfazer.length + 1);
    expect(j.recusa({ tipo: 'aplicarDica', celula: a, digito: sol(a), eliminar: [] })).toBe('Essa dica não confere com o tabuleiro.');
    j.agir({ tipo: 'desfazer' });
    expect(j.estado.celulas).toEqual(antes.celulas);
  });

  it('aplicarDica recusa número esgotado (a dica de erro vem antes)', () => {
    const j = jogo();
    const d = sol(vazias()[0]);
    const casas = vazias().filter((i) => sol(i) === d);
    const [alvo, ...resto] = casas;
    // Os 9 de d no tabuleiro: o nono numa casa errada (com repetição, a regra deixa).
    const errada = vazias().find((i) => sol(i) !== d)!;
    for (const i of resto) j.agir({ tipo: 'numero', celula: i, digito: d });
    j.agir({ tipo: 'numero', celula: errada, digito: d });
    expect(j.estado.celulas.filter((c) => valorDe(c) === d)).toHaveLength(9);
    expect(j.recusa({ tipo: 'aplicarDica', celula: alvo, digito: d, eliminar: [] })).toBe('Essa dica não confere com o tabuleiro.');
  });

  it('marcarAjuda: "Na hora" fica para sempre', () => {
    const j = jogo();
    j.agir({ tipo: 'marcarAjuda', errosNaHora: true });
    expect(j.estado.ajudas.errosNaHora).toBe(true);
    const igual = j.estado;
    expect(j.agir({ tipo: 'marcarAjuda', errosNaHora: true }).estado).toBe(igual);
  });
});

describe('voltar ao certo', () => {
  it('volta ao último ponto certo como uma jogada nova; um desfazer devolve tudo', () => {
    const j = jogo();
    const casas = vazias();
    j.agir({ tipo: 'numero', celula: casas[0], digito: sol(casas[0]) });
    const certo = j.estado.celulas;
    const errada = jogadaErrada(j.estado);
    j.agir({ tipo: 'numero', ...errada });
    const depois = casas.filter((i) => i !== errada.celula && !valorDe(j.estado.celulas[i])).slice(0, 3);
    for (const i of depois) j.agir({ tipo: 'anotar', celula: i, digito: 5 });
    expect(pontoCerto(j.estado)!.jogadas).toBe(4);
    const tabuleiro = j.estado.celulas;
    const historico = j.estado.desfazer.length;
    j.agir({ tipo: 'voltarAoCerto' });
    expect(j.estado.celulas).toEqual(certo);
    expect(j.estado.desfazer).toHaveLength(historico + 1);
    j.agir({ tipo: 'desfazer' });
    expect(j.estado.celulas).toEqual(tabuleiro);
  });

  it('sem histórico (trava), apaga os errados que sobraram', () => {
    const j = jogo();
    const errada = jogadaErrada(j.estado);
    j.agir({ tipo: 'numero', ...errada });
    j.estado = { ...j.estado, desfazer: [] };
    expect(pontoCerto(j.estado)!.jogadas).toBe(0);
    j.agir({ tipo: 'voltarAoCerto' });
    expect(j.estado.celulas[errada.celula]).toBe(0);
  });

  it('tudo certo: recusa', () => {
    const j = jogo();
    expect(pontoCerto(j.estado)).toBeNull();
    expect(j.recusa({ tipo: 'voltarAoCerto' })).toBe('Todos os números estão certos.');
  });
});

describe('trava do desfazer', () => {
  it('guarda no máximo 2.000 jogadas (as mais antigas saem)', () => {
    const j = jogo();
    const [a] = vazias();
    for (let k = 0; k < TRAVA_DO_DESFAZER + 5; k++) j.agir({ tipo: 'anotar', celula: a, digito: 1 + (k % 9) });
    expect(j.estado.desfazer).toHaveLength(TRAVA_DO_DESFAZER);
    j.agir({ tipo: 'desfazer' }).agir({ tipo: 'refazer' });
    expect(j.estado.desfazer).toHaveLength(TRAVA_DO_DESFAZER);
  });
});

describe('recomeçar, desistir e solução', () => {
  it('recomeçar volta às pistas, zera tempo e histórico e mantém as ajudas', () => {
    const j = jogo();
    const [a] = vazias();
    j.passar(9_000).agir({ tipo: 'numero', celula: a, digito: sol(a) }).agir({ tipo: 'verificar' });
    j.agir({ tipo: 'pausar' }).agir({ tipo: 'recomecar' });
    const e = j.estado;
    expect(e.celulas.map((c) => (c ? String(c) : '.')).join('')).toBe(FACIL.pistas);
    expect(e.desfazer).toEqual([]);
    expect(e.tempo).toEqual({ acumulado: 0, desde: j.agora });
    expect(e.ajudas.verificou).toBe(1);
  });

  it('desistir para o tempo; mostrar a solução só depois; aí não dá para tentar de novo', () => {
    const j = jogo();
    expect(j.recusa({ tipo: 'mostrarSolucao' })).toBe('Só depois de desistir.');
    j.passar(4_000).agir({ tipo: 'desistir' });
    expect(j.estado.fim).toEqual({ tipo: 'desistiu', em: j.agora, tempo: 4_000 });
    expect(j.recusa({ tipo: 'desistir' })).toBe('A partida acabou.');
    j.agir({ tipo: 'mostrarSolucao' }).agir({ tipo: 'mostrarSolucao' });
    expect(j.estado.fim?.viuSolucao).toBe(true);
    expect(j.recusa({ tipo: 'recomecar' })).toBe('A partida acabou.');
  });

  it('"Tentar de novo" (recomeçar) depois de desistir sem ver a solução', () => {
    const j = jogo();
    j.agir({ tipo: 'desistir' }).agir({ tipo: 'recomecar' });
    expect(j.estado.fim).toBeNull();
  });
});

describe('lerAcao', () => {
  it('recusa o que não serve', () => {
    for (const entrada of [
      null,
      'numero',
      { tipo: 'voar' },
      { tipo: 'numero', celula: 81, digito: 1 },
      { tipo: 'numero', celula: 0, digito: 0 },
      { tipo: 'anotar', celula: 1.5, digito: 2 },
      { tipo: 'apagar', celula: 0, alvo: 'tudo' },
      { tipo: 'aplicarDica', celula: 0, digito: 1, eliminar: 'x' },
      { tipo: 'aplicarDica', celula: 0, digito: 1, eliminar: [{ celula: 0, mascara: 0 }] },
      { tipo: 'aplicarDica', celula: 0, digito: 1, eliminar: [null] },
      { tipo: 'marcarAjuda', errosNaHora: false },
    ])
      expect(() => lerAcao(entrada)).toThrow(AcaoInvalida);
  });

  it('aceita as ações conhecidas', () => {
    expect(lerAcao({ tipo: 'desfazer', extra: 1 })).toEqual({ tipo: 'desfazer' });
    expect(lerAcao({ tipo: 'aplicarDica', celula: 3, digito: 4 })).toEqual({ tipo: 'aplicarDica', celula: 3, digito: 4, eliminar: [] });
    expect(lerAcao({ tipo: 'marcarErro', celula: 3 })).toEqual({ tipo: 'marcarErro', celula: 3 });
  });
});

describe('lerSave', () => {
  function saveComDuas(): SaveDoSudoku {
    const livre = jogo();
    livre.agir({ tipo: 'numero', celula: vazias()[0], digito: sol(vazias()[0]) });
    const diario = jogo(OUTRO, 'diario');
    let save = guardarPartida(null, { estado: livre.estado, tela: { lapis: false, dicas: [] } }, livre.agora);
    save = guardarPartida(save, { estado: diario.estado, tela: { lapis: true, dicas: [] } }, livre.agora);
    return JSON.parse(JSON.stringify(save));
  }

  it('lê o que gravou', () => {
    const save = saveComDuas();
    expect(lerSave(save)).toEqual({ save, descartou: false });
    expect(lerSave(null)).toEqual({ save: null, descartou: false });
  });

  it('formato desconhecido descarta tudo', () => {
    expect(lerSave({ ...saveComDuas(), v: 2 })).toEqual({ save: null, descartou: true });
    expect(lerSave('x')).toEqual({ save: null, descartou: true });
  });

  it('descarta só a partida estragada; a ativa passa para a outra', () => {
    const estragos: ((e: Record<string, unknown>) => void)[] = [
      (e) => (e.v = 9),
      (e) => (e.origem = 'livre'),
      (e) => (e.id = 'l:1:2'),
      (e) => (e.nivel = 6),
      (e) => (e.solucao = OUTRO.solucao.replace(/^./, (c) => String((Number(c) % 9) + 1))),
      (e) => (e.pistas = FACIL.pistas),
      (e) => ((e.celulas as number[])[pistas(OUTRO)[0]] = 0),
      (e) => ((e.celulas as number[])[vazias(OUTRO)[0]] = montarCelula(3, 1)),
      (e) => ((e.celulas as number[])[vazias(OUTRO)[0]] = 1 << 13),
      (e) => (e.celulas = []),
      (e) => (e.desfazer = [[81, 0, 1]]),
      (e) => (e.desfazer = [[0, 0]]),
      // Trinca numa pista: o desfazer mudaria a pista.
      (e) => (e.desfazer = [[pistas(OUTRO)[0], 0, 0]]),
      (e) => (e.refazer = 'x'),
      (e) => (e.tempo = { acumulado: -1, desde: null }),
      (e) => (e.tempo = { acumulado: 0, desde: 'x' }),
      (e) => (e.ajudas = { dicas: 0, verificou: 0, preencheu: 'sim', errosNaHora: false }),
      (e) => (e.ajudas = null),
      (e) => (e.caixas = [1, 1]),
      (e) => (e.marcados = [99]),
      (e) => (e.fim = { tipo: 'ganhou', em: 0, tempo: 0 }),
      (e) => (e.fim = { tipo: 'desistiu', em: 0, tempo: 0, viuSolucao: false }),
    ];
    for (const estragar of estragos) {
      const save = saveComDuas();
      estragar(save.diario!.estado as unknown as Record<string, unknown>);
      const lido = lerSave(save);
      expect(lido.descartou).toBe(true);
      expect(lido.save).toEqual({ v: 1, ativa: 'livre', livre: save.livre });
    }
    const semNada = saveComDuas() as unknown as Record<string, unknown>;
    semNada.livre = 1;
    semNada.diario = 2;
    expect(lerSave(semNada)).toEqual({ save: null, descartou: true });
  });

  it('tela estragada volta ao padrão sem perder a partida', () => {
    const save = saveComDuas();
    (save.livre as unknown as Record<string, unknown>).tela = { lapis: 'sim' };
    (save.diario as unknown as Record<string, unknown>).tela = { lapis: true, dicas: 'x' };
    const lido = lerSave(save).save!;
    expect(lido.livre!.tela).toEqual({ lapis: false, dicas: [] });
    expect(lido.diario!.tela).toEqual({ lapis: true, dicas: [] });
    // Cada dica estragada sai sozinha; as boas ficam, na ordem.
    const boa = { degrau: 2, chave: 'passo:3:4:unicoNu' };
    const outra = { degrau: 3, chave: 'erro:0:5:' };
    const estragadas = [{ degrau: 4, chave: 'x' }, { degrau: 2, chave: 'x'.repeat(41) }, { degrau: 1 }, 7];
    (save.diario as unknown as Record<string, unknown>).tela = { lapis: false, dicas: [boa, ...estragadas, outra] };
    expect(lerSave(save).save!.diario!.tela.dicas).toEqual([boa, outra]);
    // Só as mais recentes.
    const muitas = Array.from({ length: DICAS_LEMBRADAS + 5 }, (_, i) => ({ degrau: 1, chave: `passo:${i}:1:unicoNu` }));
    (save.diario as unknown as Record<string, unknown>).tela = { lapis: false, dicas: muitas };
    expect(lerSave(save).save!.diario!.tela.dicas).toEqual(muitas.slice(-DICAS_LEMBRADAS));
  });

  it('lembrar a dica: o passo guarda o último degrau, vai para o fim e as mais antigas saem', () => {
    const passo = { degrau: 3 as const, chave: 'passo:7:8:unicoEscondido' };
    const erro = { degrau: 1 as const, chave: 'erro:0:5:' };
    // Uma dica de erro no meio não apaga o passo que já tinha dica (não conta de novo).
    let vistas = lembrarDica(lembrarDica([], passo), erro);
    expect(vistas).toEqual([passo, erro]);
    vistas = lembrarDica(vistas, { ...erro, degrau: 3 });
    expect(vistas).toEqual([passo, { ...erro, degrau: 3 }]);
    vistas = lembrarDica(vistas, passo);
    expect(vistas).toEqual([{ ...erro, degrau: 3 }, passo]);
    for (let i = 0; i < DICAS_LEMBRADAS; i++) vistas = lembrarDica(vistas, { degrau: 1, chave: `passo:${i}:1:unicoNu` });
    expect(vistas).toHaveLength(DICAS_LEMBRADAS);
    expect(vistas.some((v) => v.chave === passo.chave)).toBe(false);
  });
});

describe('na partida local', () => {
  it('ação recusada vira aviso, e o estado não muda', () => {
    const j = jogo();
    const partida = criarPartidaLocal(regras, { retomar: j.estado, agora: () => j.agora });
    partida.enviar({ tipo: 'numero', celula: pistas()[0], digito: 1 });
    expect(partida.atual.aviso?.mensagem).toBe('Esse número veio impresso.');
    expect(partida.atual.estado).toBe(j.estado);
    expect(estadoVazio().id).toBe('');
  });
});
