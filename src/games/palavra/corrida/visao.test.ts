/**
 * O que sai para cada celular (docs/fase-6-palavra.md, seção 5). O principal é o "nunca vaza": 2.000
 * corridas sorteadas (200 com a cobertura ligada, que é mais lenta), de 2 a 16 pessoas e de 1 a 50
 * palavras, e a cada passo a mensagem de CADA pessoa, em texto, sem nenhuma palavra que não seja dela.
 */
import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, type Jogador } from '../../../core/sala/contrato';
import { existe } from '../palavras/dicionario';
import { chave } from '../palavras/leitor';
import { LIVRES } from '../palavras/secretas';
import { ATALHOS, MAIOR_META } from './meta';
import { regrasDaCorrida } from './regras';
import { PARADA_MS, type AcaoDaCorrida, type EstadoDaCorrida, type VisaoDaCorrida } from './tipos';
import { visao } from './visao';

const RODADAS = import.meta.env.COBERTURA ? 200 : 2_000;

function sorteador(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pessoas = (n: number): Jogador[] => Array.from({ length: n }, (_, i) => ({ id: `j${i + 1}`, nome: `Pessoa ${i + 1}`, conectado: true }));

const campos = (objeto: object) => Object.keys(objeto).sort().join();
const DA_VISAO = 'comanda,corrida,fase,meta,soAssistem';
const DA_CORRIDA = 'acabou,comecaEm,meta,minha,numero,placar,resultado';
const DA_LINHA = 'certas,id,lugar';
const DA_MINHA = 'anterior,lances,palavra';

/** As palavras de 5 letras do texto, em chaves. `"como":"certa"` não é palavra, é o nome do acerto. */
const palavrasDe = (texto: string) => (texto.replaceAll('"como":"certa"', '').match(/"[a-zà-ÿ]{5}"(?!:)/g) ?? []).map((p) => chave(p.slice(1, -1)));

/** Devolve o que não devia estar na mensagem de `id`, ou null. */
function vazamento(estado: EstadoDaCorrida, v: VisaoDaCorrida, id: string): string | null {
  const c = estado.corrida!;
  const texto = JSON.stringify(v);
  const eu = Object.hasOwn(c.pessoas, id) ? c.pessoas[id] : null;
  const minhas = new Set([...(eu?.palpites ?? []), ...(eu?.anterior?.palpites ?? [])]);
  if (campos(v) !== DA_VISAO || !v.corrida || campos(v.corrida) !== DA_CORRIDA) return 'campo a mais';
  if (v.corrida.placar.some((l) => campos(l) !== DA_LINHA)) return 'o placar diz mais que nome, acertos e lugar';
  if (v.corrida.minha === null ? eu !== null : campos(v.corrida.minha) !== DA_MINHA) return 'campo a mais no que é meu';

  if (estado.fase === 'fim') {
    // As que alguém viu, sim; as que ninguém alcançou, não. Quem completou a meta não viu a seguinte.
    const alcance = Math.max(...Object.values(c.pessoas).map((p) => p.palavra + (p.fechadas.filter((f) => f.como === 'certa').length === c.meta ? 0 : 1)));
    if (v.corrida.resultado!.palavras.length !== alcance) return 'palavras a mais ou a menos no fim';
    const secretas = c.sequencia.slice(alcance).filter((p) => !minhas.has(p));
    return palavrasDe(texto).find((p) => secretas.includes(p)) ?? null;
  }
  if (v.corrida.resultado) return 'o resultado antes do fim';
  // Toda palavra da mensagem é um palpite meu, da palavra da vez ou da que acabou de fechar.
  const alheia = palavrasDe(texto).find((p) => !minhas.has(p));
  if (alheia) return alheia;
  // E a resposta que não acertei não está lá nem grudada em outra coisa (os nomes dos campos não contam).
  const semAcento = chave(texto.replace(/"\w+":/g, ''));
  const perto = eu ? c.sequencia.slice(Math.max(0, eu.palavra - 1), eu.palavra + 2) : c.sequencia.slice(0, 2);
  return perto.find((p) => !minhas.has(p) && p !== 'certa' && semAcento.includes(p)) ?? null;
}

describe('nunca vaza', () => {
  it(`em ${RODADAS} corridas, a cada passo, para cada pessoa`, () => {
    const erradas = LIVRES.filter(existe).slice(0, 300);
    let conferidas = 0;
    let acertos = 0;
    const fins = { meta: 0, encerrada: 0, parada: 0 };
    for (let rodada = 0; rodada < RODADAS; rodada++) {
      const acaso = sorteador(rodada + 1);
      const ate = (n: number) => Math.floor(acaso() * n);
      const jogadores = pessoas(2 + ate(15));
      let agora = 1_766_000_000_000;
      let estado = regrasDaCorrida.inicial();
      const agir = (autor: string, acao: AcaoDaCorrida) => {
        estado = regrasDaCorrida.aplicar(estado, acao, { autor, jogadores, agora, aleatorio: acaso });
      };
      // Uns assistem, e um chega atrasado; os dois primeiros sempre correm.
      for (const { id } of jogadores.slice(2)) if (acaso() < 0.3) agir(id, { tipo: 'assistir', sim: true });
      // De vez em quando, uma pessoa que acerta quase tudo leva uma corrida comprida até o fim.
      const comprida = rodada % 40 === 0;
      const meta = comprida ? [MAIOR_META, ...ATALHOS][(rodada / 40) % 4] : 1 + ate(acaso() < 0.5 ? 3 : MAIOR_META);
      agir('j1', { tipo: 'meta', palavras: meta });
      agir('j1', { tipo: 'comecar' });
      agora = estado.corrida!.comecaEm;

      const conferir = () => {
        for (const { id } of jogadores) {
          conferidas++;
          const vazou = vazamento(estado, visao(estado, id, jogadores), id);
          if (vazou !== null) expect.fail(`corrida ${rodada}, ${id}: vazou "${vazou}"`);
        }
      };
      for (let passo = comprida ? 200 : 4 + ate(20); passo > 0 && estado.fase === 'corrida'; passo--) {
        agora += 1 + ate(4_000);
        const { id } = jogadores[comprida && acaso() < 0.8 ? 0 : ate(jogadores.length)];
        const c = estado.corrida!;
        const eu = c.pessoas[id];
        if (!eu) {
          if (acaso() < 0.5) agir(id, { tipo: 'correr' });
        } else if (eu.palpites.length && acaso() < 0.15) {
          agir(id, { tipo: 'pular', corrida: 1, palavra: eu.palavra });
        } else {
          const secreta = c.sequencia[eu.palavra];
          const certa = acaso() < (comprida ? 0.8 : 0.35);
          if (certa) acertos++;
          const letras = certa ? secreta : erradas.find((p, i) => i >= ate(200) && p !== secreta && !eu.palpites.includes(p))!;
          agir(id, { tipo: 'palpite', corrida: 1, palavra: eu.palavra, tentativa: eu.palpites.length, letras });
        }
        conferir();
      }
      if (estado.fase === 'corrida') {
        if (acaso() < 0.5) agir('j1', { tipo: 'encerrar' });
        else {
          agora += PARADA_MS;
          agir(AUTOR_DA_SALA, { tipo: 'prazo' });
        }
        conferir();
      }
      fins[estado.corrida!.acabou!.como]++;
    }
    expect(Math.min(...Object.values(fins))).toBeGreaterThan(RODADAS / 5);
    expect(acertos).toBeGreaterThan(RODADAS);
    expect(conferidas).toBeGreaterThan(RODADAS * 20);
  }, 30_000);

  it('o teste pega: a sequência, um palpite de outra pessoa ou a posição dela, se saíssem', () => {
    const jogadores = pessoas(3);
    const ctx = { jogadores, agora: 1_000, aleatorio: sorteador(9) };
    const c = regrasDaCorrida.aplicar(regrasDaCorrida.inicial(), { tipo: 'comecar' }, { ...ctx, autor: 'j1' });
    const agora = c.corrida!.comecaEm;
    const estado = regrasDaCorrida.aplicar(c, { tipo: 'palpite', corrida: 1, palavra: 0, tentativa: 0, letras: 'tempo' }, { ...ctx, autor: 'j2', agora });
    const limpa = visao(estado, 'j1', jogadores);
    expect(vazamento(estado, limpa, 'j1')).toBeNull();
    const com = (mais: object) => vazamento(estado, { ...limpa, corrida: { ...limpa.corrida!, ...mais } }, 'j1');
    expect(com({ sequencia: [] })).toBe('campo a mais');
    expect(com({ placar: [{ ...limpa.corrida!.placar[0], palavra: 3 }] })).toMatch('o placar diz mais');
    expect(com({ minha: { palavra: 0, lances: [{ grafia: 'tempo', dicas: [0, 0, 0, 0, 0] }], anterior: null } })).toBe('tempo');
    expect(com({ comecaEm: `x${estado.corrida!.sequencia[0]}x` })).toBe(estado.corrida!.sequencia[0]);
  });
});

describe('o que cada um vê', () => {
  const jogadores = pessoas(3);
  const comecar = () => {
    const ctx = { jogadores, agora: 0, aleatorio: sorteador(2) };
    let estado = regrasDaCorrida.aplicar(regrasDaCorrida.inicial(), { tipo: 'comecar' }, { ...ctx, autor: 'j1' });
    // Palavras conhecidas, para conferir as dicas.
    estado = { ...estado, corrida: { ...estado.corrida!, sequencia: ['canto', 'lapis', ...estado.corrida!.sequencia.slice(2)] } };
    const agir = (autor: string, acao: AcaoDaCorrida) => (estado = regrasDaCorrida.aplicar(estado, acao, { ...ctx, autor, agora: 10_000 }));
    const tentar = (autor: string, letras: string) => {
      const { palavra, palpites } = estado.corrida!.pessoas[autor];
      return agir(autor, { tipo: 'palpite', corrida: 1, palavra, tentativa: palpites.length, letras });
    };
    return { agir, tentar, ver: (id: string) => visao(estado, id, jogadores).corrida! };
  };

  it('os meus palpites, com as dicas e a grafia certa', () => {
    const { tentar, ver } = comecar();
    tentar('j1', 'macas');
    expect(ver('j1').minha).toEqual({ palavra: 0, lances: [{ grafia: 'maçãs', dicas: [0, 2, 1, 0, 0] }], anterior: null });
    expect(ver('j2').minha).toEqual({ palavra: 0, lances: [], anterior: null });
  });

  it('a que acabou de fechar vem junto com a nova', () => {
    const { tentar, agir, ver } = comecar();
    tentar('j1', 'tempo');
    tentar('j1', 'canto');
    tentar('j1', 'praia');
    expect(ver('j1').minha).toEqual({
      palavra: 1,
      lances: [{ grafia: 'praia', dicas: [1, 0, 1, 2, 0] }],
      anterior: {
        palavra: 0,
        como: 'certa',
        lances: [
          { grafia: 'tempo', dicas: [1, 0, 0, 0, 2] },
          { grafia: 'canto', dicas: [2, 2, 2, 2, 2] },
        ],
      },
    });
    agir('j1', { tipo: 'pular', corrida: 1, palavra: 1 });
    expect(ver('j1').minha).toMatchObject({ palavra: 2, lances: [], anterior: { palavra: 1, como: 'pulada' } });
  });

  it('o tamanho: até 1,5 KB com 4 pessoas e 2,5 KB com 16; no pior placar (16 pessoas acertando 49 de 50), 25 KB', () => {
    const aleatorio = sorteador(7);
    const medir = (n: number, palavras: number) => {
      const todos = pessoas(n).map((j) => ({ ...j, nome: 'x'.repeat(20) }));
      let agora = 1_766_000_000_000;
      const agir = (e: EstadoDaCorrida, autor: string, acao: AcaoDaCorrida) => regrasDaCorrida.aplicar(e, acao, { autor, jogadores: todos, agora: (agora += 10), aleatorio });
      let estado = agir(agir(regrasDaCorrida.inicial(), 'j1', { tipo: 'meta', palavras: MAIOR_META }), 'j1', { tipo: 'comecar' });
      agora = estado.corrida!.comecaEm;
      const tentar = (id: string, certa: boolean) => {
        const { palavra, palpites } = estado.corrida!.pessoas[id];
        const letras = certa ? estado.corrida!.sequencia[palavra] : ['tempo', 'navio', 'praia', 'festa', 'bingo', 'livro'].find((p) => p !== estado.corrida!.sequencia[palavra] && !palpites.includes(p))!;
        estado = agir(estado, id, { tipo: 'palpite', corrida: 1, palavra, tentativa: palpites.length, letras });
      };
      for (const { id } of todos) for (let i = 0; i < palavras - 1; i++) tentar(id, true);
      for (const { id } of todos.slice(1)) tentar(id, true);
      for (let i = 0; i < 5; i++) tentar('j1', false);
      tentar('j1', true);
      for (let i = 0; i < 5; i++) tentar('j1', false);
      const bytes = (e: EstadoDaCorrida) => new TextEncoder().encode(JSON.stringify({ t: 'estado', versao: 999, agora, sala: { codigo: '4821', jogo: 'palavra', jogadores: todos }, visao: visao(e, 'j1', todos) })).length;
      return [bytes(estado), bytes(agir(estado, 'j1', { tipo: 'encerrar' })), JSON.stringify(estado).length];
    };
    expect(medir(4, 7)[0]).toBeLessThan(1_500);
    const [correndo, fim, gravado] = medir(16, MAIOR_META - 1);
    expect(correndo).toBeLessThan(2_500);
    expect(fim).toBeLessThan(25_000);
    // O que a sala grava a cada palpite.
    expect(gravado).toBeLessThan(50_000);
  });
});
