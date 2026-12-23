/**
 * As regras da corrida (docs/fase-6-palavra.md, seção 5), quase tudo pelo motor da sala, como no
 * servidor: entrar, sair, agir e o alarme. Aqui o teste sabe as respostas; o celular, nunca.
 */
import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, type RegrasOnline } from '../../../core/sala/contrato';
import { agir, aplicarPrazo, criarRegistro, entrar, estadoPara, foraDesdeAtualizado, listaDeJogadores, prazoDe, presencaMudou, proximoAlarme } from '../../../core/sala/motor';
import { chave } from '../palavras/leitor';
import { LIVRE } from '../palavras/livre';
import { DIA } from '../palavras/dia';
import { SORTEAVEIS } from '../palavras/sorteaveis';
import { AINDA_NAO, JA_TENTOU, NAO_CONHECO, PALPITE_PASSADO } from '../textos';
import { ATALHOS, MAIOR_META, MENOR_META } from './meta';
import { quemLarga } from './pessoas';
import { estadoInicial, lerAcao, regrasDaCorrida, sortearPalavras } from './regras';
import { FOLGA_NA_LARGADA_MS, LARGADA_MS, PALAVRAS_A_MAIS, PARADA_MS, type AcaoDaCorrida, type EstadoDaCorrida, type VisaoDaCorrida } from './tipos';

const REGRAS = regrasDaCorrida as RegrasOnline;
const NOMES = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Helô'];
const LIVRES = LIVRE.map(chave);

/** Sorteio com semente (mulberry32): o mesmo teste, as mesmas palavras. */
function sorteador(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uma sala de verdade, sem servidor: `pessoas` entram, e cada ação passa pelo motor. */
function abrirSala(pessoas = 4, semente = 1) {
  const aleatorio = sorteador(semente);
  let registro = criarRegistro('4821', 'palavra', REGRAS, 0);
  const conectados = new Set<string>();
  const sala = {
    agora: 1_000_000,
    conectados,
    entrar(nome: string) {
      const r = entrar(registro, { nome, chave: `chave-de-${nome}` }, conectados, sala.agora);
      if (!r.ok) throw new Error(r.motivo);
      registro = r.registro;
      conectados.add(r.jogadorId);
      return r.jogadorId;
    },
    /** Devolve a recusa, ou null se valeu. */
    agir(autor: string, acao: AcaoDaCorrida | Record<string, unknown>): string | null {
      const r = agir(registro, REGRAS, autor, acao, conectados, sala.agora, aleatorio);
      if (!r.ok) {
        expect(r.inesperado).toBeUndefined();
        return r.mensagem;
      }
      registro = r.registro;
      return null;
    },
    alarme() {
      const r = aplicarPrazo(registro, REGRAS, conectados, sala.agora, aleatorio);
      if (r?.ok) registro = r.registro;
      return r?.ok ?? null;
    },
    get registro() {
      return registro;
    },
    get estado() {
      return registro.estado as EstadoDaCorrida;
    },
    get corrida() {
      return sala.estado.corrida!;
    },
    prazo: () => prazoDe(registro, REGRAS),
    ver(id: string): VisaoDaCorrida {
      const m = estadoPara(registro, REGRAS, id, listaDeJogadores(registro, conectados), sala.agora);
      return (m as { visao: VisaoDaCorrida }).visao;
    },
    /** Começa e espera a largada. */
    largar(palavras = 10) {
      expect(sala.agir('j1', { tipo: 'meta', palavras })).toBeNull();
      expect(sala.agir('j1', { tipo: 'comecar' })).toBeNull();
      sala.agora = sala.corrida.comecaEm;
    },
    eu: (id: string) => sala.corrida.pessoas[id],
    secreta: (id: string) => sala.corrida.sequencia[sala.eu(id).palavra],
    palpite: (id: string, letras: string, mais: Record<string, unknown> = {}) => ({
      tipo: 'palpite',
      corrida: sala.corrida.numero,
      palavra: sala.eu(id).palavra,
      tentativa: sala.eu(id).palpites.length,
      letras,
      ...mais,
    }),
    tentar: (id: string, letras: string) => sala.agir(id, sala.palpite(id, letras)),
    acertar: (id: string) => sala.tentar(id, sala.secreta(id)),
    /** Um palpite que não é a resposta nem foi tentado. */
    errar: (id: string) => sala.tentar(id, ERRADAS.find((p) => p !== sala.secreta(id) && !sala.eu(id).palpites.includes(p))!),
    pular: (id: string) => sala.agir(id, { tipo: 'pular', corrida: sala.corrida.numero, palavra: sala.eu(id).palavra }),
    encerrar: () => expect(sala.agir('j1', { tipo: 'encerrar' })).toBeNull(),
    /** Ninguém joga mais: a sala encerra sozinha. */
    parar() {
      sala.agora = sala.prazo()!;
      expect(sala.alarme()).toBe(true);
    },
  };
  NOMES.slice(0, pessoas).forEach(sala.entrar);
  return sala;
}
const ERRADAS = ['tempo', 'navio', 'canto', 'lapis', 'festa', 'bingo', 'praia', 'livro'];

/* ------------------------------------------------------------------ */

describe('ler o que veio da rede', () => {
  it('aceita as ações do contrato, e a palavra vira chave', () => {
    for (const acao of [{ tipo: 'comecar' }, { tipo: 'preparar' }, { tipo: 'encerrar' }, { tipo: 'correr' }, { tipo: 'prazo' }, { tipo: 'meta', palavras: 1 }, { tipo: 'meta', palavras: 50 }, { tipo: 'assistir', sim: true }, { tipo: 'pular', corrida: 1, palavra: 0 }]) {
      expect(lerAcao({ ...acao, lixo: 1 })).toEqual(acao);
    }
    expect(lerAcao({ tipo: 'palpite', corrida: 1, palavra: 2, tentativa: 3, letras: 'MAÇÃS' })).toEqual({ tipo: 'palpite', corrida: 1, palavra: 2, tentativa: 3, letras: 'macas' });
  });

  it('recusa o resto', () => {
    const palpite = { tipo: 'palpite', corrida: 1, palavra: 0, tentativa: 0, letras: 'canto' };
    const ruins = [
      null,
      7,
      {},
      { tipo: 'ganhar' },
      { tipo: 'meta' },
      ...[0, 51, -1, 2.5, '10', null, Infinity].map((palavras) => ({ tipo: 'meta', palavras })),
      { tipo: 'assistir' },
      { tipo: 'pular', corrida: 1 },
      { ...palpite, letras: 'cant' },
      { ...palpite, letras: 'can7o' },
      { ...palpite, letras: 'cantos' },
      { ...palpite, letras: 'canto'.repeat(900) },
      { ...palpite, letras: 5 },
      { ...palpite, palavra: -1 },
      { ...palpite, tentativa: 0.5 },
      { ...palpite, corrida: '1' },
    ];
    for (const ruim of ruins) expect(() => lerAcao(ruim)).toThrow('Ação inválida.');
  });
});

describe('preparar', () => {
  it('uma sala nova: 5 palavras, todo mundo corre', () => {
    const sala = abrirSala(2);
    expect(sala.ver('j2')).toEqual({ fase: 'preparar', meta: 5, soAssistem: [], comanda: 'j1', corrida: null });
  });

  it('quem comanda escolhe a meta e começa; os outros, não', () => {
    const sala = abrirSala(2);
    for (const acao of [{ tipo: 'meta', palavras: 5 }, { tipo: 'comecar' }, { tipo: 'preparar' }, { tipo: 'encerrar' }]) {
      expect(sala.agir('j2', acao)).toMatch('quem comanda');
    }
    for (const palavras of [...ATALHOS, MENOR_META, MAIOR_META, 13]) {
      expect(sala.agir('j1', { tipo: 'meta', palavras })).toBeNull();
      expect(sala.ver('j2').meta).toBe(palavras);
    }
    expect(sala.agir('j1', { tipo: 'comecar' })).toBeNull();
    expect(sala.corrida).toMatchObject({ numero: 1, meta: 13, comecaEm: sala.agora + LARGADA_MS, acabou: null });
    // Com a corrida andando, nada disso muda.
    expect(sala.agir('j1', { tipo: 'meta', palavras: 5 })).toMatch('já começou');
    expect(sala.agir('j1', { tipo: 'comecar' })).toMatch('já começou');
    expect(sala.agir('j1', { tipo: 'preparar' })).toMatch('já começou');
  });

  it('larga quem está na sala e não só assiste; com uma pessoa, não começa', () => {
    const sala = abrirSala(4);
    sala.conectados.delete('j4');
    expect(sala.agir('j3', { tipo: 'assistir', sim: true })).toBeNull();
    expect(sala.agir('j3', { tipo: 'assistir', sim: true })).toBeNull();
    expect(sala.estado.soAssistem).toEqual(['j3']);
    expect(sala.agir('j2', { tipo: 'assistir', sim: true })).toBeNull();
    expect(sala.agir('j1', { tipo: 'comecar' })).toBe('A corrida precisa de 2 pessoas.');
    expect(sala.agir('j2', { tipo: 'assistir', sim: false })).toBeNull();
    expect(quemLarga(listaDeJogadores(sala.registro, sala.conectados), sala.estado.soAssistem)).toEqual(['j1', 'j2']);
    sala.largar();
    expect(Object.keys(sala.corrida.pessoas)).toEqual(['j1', 'j2']);
  });
});

describe('quem comanda', () => {
  it('muda para a próxima pessoa conectada, e volta quando a primeira volta', () => {
    const sala = abrirSala(3);
    sala.conectados.delete('j1');
    expect(sala.ver('j3').comanda).toBe('j2');
    expect(sala.agir('j2', { tipo: 'meta', palavras: 20 })).toBeNull();
    sala.conectados.clear();
    expect(sala.ver('j3').comanda).toBeNull();
    ['j1', 'j2', 'j3'].forEach((id) => sala.conectados.add(id));
    expect(sala.ver('j3').comanda).toBe('j1');
  });

  it('pode só assistir: começa e encerra do mesmo jeito', () => {
    const sala = abrirSala(3);
    sala.agir('j1', { tipo: 'assistir', sim: true });
    sala.largar();
    expect(Object.keys(sala.corrida.pessoas)).toEqual(['j2', 'j3']);
    sala.agora += 5_000;
    expect(sala.agir('j2', { tipo: 'encerrar' })).toMatch('quem comanda');
    expect(sala.agir('j1', { tipo: 'encerrar' })).toBeNull();
    expect(sala.corrida.acabou).toEqual({ em: sala.agora, como: 'encerrada' });
    expect(sala.agir('j1', { tipo: 'encerrar' })).toMatch('já acabou');
  });

  it('muda também pelo alarme de presença, sem ninguém tocar em nada', () => {
    const sala = abrirSala(3);
    const { agora } = sala;
    // Ana some sem fechar a conexão; Bia e Caio seguem mandando sinal.
    const sinais = { j1: agora - 40_000, j2: agora, j3: agora };
    const toca = proximoAlarme(sala.registro, REGRAS, agora + 1e9, agora, null, { foraDesde: {}, sinais: Object.values(sinais), tolerancia: 0 });
    expect(toca).toBe(agora + 20_000);
    const foraDesde = foraDesdeAtualizado(sala.registro, {}, { ...sinais, j2: toca, j3: toca }, toca);
    expect(presencaMudou({ conectados: ['j1', 'j2', 'j3'], fora: [] }, new Set(['j2', 'j3']), foraDesde, toca, 0)).toBe(true);
    sala.conectados.delete('j1');
    expect(sala.ver('j2').comanda).toBe('j2');
    expect(REGRAS.presencaImporta).toBe(true);
  });
});

describe('correr', () => {
  it('acertou: a próxima entra na hora, e todo mundo tem as mesmas, na mesma ordem', () => {
    const sala = abrirSala(3);
    sala.largar();
    const vistas: Record<string, string[]> = { j1: [], j2: [], j3: [] };
    for (const [id, quantas] of [['j1', 5], ['j3', 2], ['j2', 4]] as const) {
      for (let i = 0; i < quantas; i++) {
        expect(sala.acertar(id)).toBeNull();
        const { anterior } = sala.ver(id).corrida!.minha!;
        expect(anterior).toMatchObject({ palavra: i, como: 'certa' });
        vistas[id].push(chave(anterior!.lances.at(-1)!.grafia));
      }
    }
    expect(vistas.j2).toEqual(vistas.j1.slice(0, 4));
    expect(vistas.j3).toEqual(vistas.j1.slice(0, 2));
    expect(sala.ver('j2').corrida!.placar.map((l) => [l.id, l.certas])).toEqual([['j1', 5], ['j2', 4], ['j3', 2]]);
  });

  it('errou as 6: a palavra se perde, a próxima entra, e a resposta não aparece', () => {
    const sala = abrirSala(2);
    sala.largar();
    const secreta = sala.secreta('j1');
    for (let i = 0; i < 6; i++) expect(sala.errar('j1')).toBeNull();
    expect(sala.eu('j1')).toMatchObject({ palavra: 1, palpites: [], fechadas: [{ como: 'errada', palpites: 6 }] });
    const { anterior } = sala.ver('j1').corrida!.minha!;
    expect([anterior!.como, anterior!.lances.length]).toEqual(['errada', 6]);
    expect(chave(JSON.stringify(sala.ver('j1')))).not.toContain(secreta);
  });

  it('pular: só depois do 1º palpite, e a palavra se perde', () => {
    const sala = abrirSala(2);
    sala.largar();
    expect(sala.pular('j1')).toMatch('depois do primeiro palpite');
    sala.errar('j1');
    expect(sala.pular('j1')).toBeNull();
    expect(sala.eu('j1').fechadas).toEqual([{ como: 'pulada', em: sala.agora, palpites: 1 }]);
    // O segundo toque, atrasado, não pula a palavra nova.
    expect(sala.agir('j1', { tipo: 'pular', corrida: 1, palavra: 0 })).toBe(PALPITE_PASSADO);
  });

  it('palavra que não existe ou já tentada não gasta', () => {
    const sala = abrirSala(2);
    sala.largar();
    expect(sala.tentar('j1', 'abcde')).toBe(NAO_CONHECO);
    sala.errar('j1');
    expect(sala.tentar('j1', sala.eu('j1').palpites[0])).toBe(JA_TENTOU);
    expect(sala.eu('j1').palpites).toHaveLength(1);
  });

  it('a palavra certa vale mesmo que a lista nova já não a conheça', () => {
    const sala = abrirSala(2);
    sala.largar();
    const estado = { ...sala.estado, corrida: { ...sala.corrida, sequencia: ['zzzzz', ...sala.corrida.sequencia.slice(1)] } };
    const ctx = { autor: 'j1', jogadores: [], agora: sala.agora, aleatorio: Math.random };
    const depois = regrasDaCorrida.aplicar(estado, { tipo: 'palpite', corrida: 1, palavra: 0, tentativa: 0, letras: 'zzzzz' }, ctx);
    expect(depois.corrida!.pessoas.j1.fechadas[0].como).toBe('certa');
  });

  it('quem não está na corrida não joga', () => {
    const sala = abrirSala(2);
    const depois = { tipo: 'palpite', corrida: 1, palavra: 0, tentativa: 0, letras: 'canto' };
    expect(sala.agir('j1', depois)).toBe(PALPITE_PASSADO);
    sala.largar();
    const zeca = sala.entrar('Zeca');
    expect(sala.agir(zeca, depois)).toBe(PALPITE_PASSADO);
    expect(sala.agir(zeca, { tipo: 'pular', corrida: 1, palavra: 0 })).toBe(PALPITE_PASSADO);
  });
});

describe('repetido e atrasado', () => {
  it('o mesmo palpite duas vezes conta uma', () => {
    const sala = abrirSala(2);
    sala.largar();
    const palpite = sala.palpite('j1', ERRADAS.find((p) => p !== sala.secreta('j1'))!);
    expect(sala.agir('j1', palpite)).toBeNull();
    expect(sala.agir('j1', palpite)).toBe(PALPITE_PASSADO);
    expect(sala.eu('j1').palpites).toHaveLength(1);
    const certo = sala.palpite('j1', sala.secreta('j1'));
    expect(sala.agir('j1', certo)).toBeNull();
    expect(sala.agir('j1', certo)).toBe(PALPITE_PASSADO);
    expect(sala.eu('j1')).toMatchObject({ palavra: 1, palpites: [] });
  });

  it('o palpite de uma corrida anterior não entra na revanche', () => {
    const sala = abrirSala(2);
    sala.largar(5);
    const velho = sala.palpite('j1', 'canto');
    sala.encerrar();
    expect(sala.agir('j1', velho)).toBe(PALPITE_PASSADO);
    // Mudar a meta passa pela sala de espera, e o número da corrida continua subindo.
    expect(sala.agir('j1', { tipo: 'preparar' })).toBeNull();
    expect(sala.ver('j1')).toMatchObject({ fase: 'preparar', corrida: null });
    expect(sala.agir('j1', velho)).toBe(PALPITE_PASSADO);
    sala.largar(5);
    expect(sala.corrida.numero).toBe(2);
    expect(sala.agir('j1', velho)).toBe(PALPITE_PASSADO);
    expect(sala.eu('j1').palpites).toEqual([]);
  });
});

describe('a meta', () => {
  it('ganha quem acertar primeiro: a corrida acaba ali, para todo mundo, e o 1º lugar é de uma pessoa só', () => {
    const sala = abrirSala(4);
    sala.largar(3);
    const em = (ms: number) => void (sala.agora = sala.corrida.comecaEm + ms);
    em(10_000);
    sala.acertar('j1');
    sala.acertar('j2');
    em(20_000);
    sala.acertar('j2');
    em(21_000);
    sala.acertar('j1');
    sala.errar('j3');
    expect([sala.estado.fase, sala.corrida.acabou]).toEqual(['corrida', null]);
    em(30_000);
    expect(sala.acertar('j1')).toBeNull();
    expect([sala.estado.fase, sala.corrida.acabou, sala.prazo()]).toEqual(['fim', { em: sala.agora, como: 'meta' }, null]);
    // Os outros, por acertos.
    for (const id of ['j1', 'j2', 'j3', 'j4']) {
      const { placar, acabou, comecaEm } = sala.ver(id).corrida!;
      expect(placar.map((l) => [l.id, l.certas, l.lugar])).toEqual([['j1', 3, 1], ['j2', 2, 2], ['j3', 0, 3], ['j4', 0, 3]]);
      expect([acabou!.como, acabou!.em - comecaEm]).toEqual(['meta', 30_000]);
    }
  });

  it('dois acertos finais quase juntos: vale o que o servidor aceitou antes, e o outro é recusado no texto que a tela não mostra', () => {
    for (const depois of [0, 1, 40]) {
      const sala = abrirSala(2);
      sala.largar(2);
      sala.acertar('j1');
      sala.acertar('j2');
      // Os dois saem do celular antes de o fim chegar.
      const [de1, de2] = ['j1', 'j2'].map((id) => sala.palpite(id, sala.secreta(id)));
      expect(sala.agir('j2', de2)).toBeNull();
      sala.agora += depois;
      const acabada = sala.estado;
      expect(sala.agir('j1', de1)).toBe(PALPITE_PASSADO);
      expect(sala.agir('j1', { tipo: 'pular', corrida: 1, palavra: 1 })).toBe(PALPITE_PASSADO);
      expect(sala.estado).toBe(acabada);
      expect(sala.ver('j1').corrida!.placar.map((l) => [l.id, l.certas, l.lugar])).toEqual([['j2', 2, 1], ['j1', 1, 2]]);
    }
  });

  it('errar as 6 e pular não contam: a pessoa segue até completar em acertos', () => {
    const sala = abrirSala(2);
    sala.largar(2);
    for (let i = 0; i < 6; i++) sala.errar('j1');
    sala.errar('j1');
    sala.pular('j1');
    sala.acertar('j1');
    expect(sala.estado.fase).toBe('corrida');
    sala.acertar('j1');
    expect(sala.estado.fase).toBe('fim');
    expect(sala.eu('j1').fechadas.map((f) => f.como)).toEqual(['errada', 'pulada', 'certa', 'certa']);
    // As quatro por que ela passou; a quinta, que ninguém viu, continua secreta e não conta como usada.
    expect(sala.ver('j2').corrida!.resultado!.palavras).toHaveLength(4);
    expect(sala.estado.usadas).toEqual(sala.corrida.sequencia.slice(0, 4));
  });

  it('meta 1: o primeiro acerto ganha', () => {
    const sala = abrirSala(3);
    sala.largar(1);
    sala.errar('j1');
    expect(sala.corrida.sequencia).toHaveLength(1 + PALAVRAS_A_MAIS);
    expect(sala.acertar('j3')).toBeNull();
    expect(sala.ver('j1').corrida).toMatchObject({ meta: 1, acabou: { como: 'meta' }, placar: [{ id: 'j3', certas: 1, lugar: 1 }, { id: 'j1', lugar: 2 }, { id: 'j2', lugar: 2 }] });
    expect(sala.ver('j1').corrida!.resultado!.palavras).toHaveLength(1);
  });

  it('meta 50, perdendo uma palavra a cada duas: a sequência cresce, sem repetir, e a 50ª certa acaba', () => {
    const sala = abrirSala(2);
    sala.largar(50);
    for (let i = 0; i < 49; i++) {
      sala.acertar('j1');
      sala.errar('j1');
      sala.pular('j1');
    }
    expect(sala.estado.fase).toBe('corrida');
    expect(sala.acertar('j1')).toBeNull();
    expect([sala.estado.fase, sala.eu('j1').palavra]).toEqual(['fim', 99]);
    const { sequencia } = sala.corrida;
    expect([sequencia.length, new Set(sequencia).size]).toEqual([110, 110]);
    expect(sala.ver('j2').corrida!.resultado!.palavras).toHaveLength(99);
  });

  it('a revanche mantém a escolha', () => {
    const sala = abrirSala(2);
    sala.largar(3);
    sala.encerrar();
    expect(sala.agir('j1', { tipo: 'comecar' })).toBeNull();
    expect([sala.corrida.meta, sala.ver('j2').meta]).toEqual([3, 3]);
  });
});

describe('sem limite de tempo', () => {
  it('antes da largada, só com a folga do relógio do celular', () => {
    const sala = abrirSala(2);
    sala.largar();
    const { comecaEm } = sala.corrida;
    sala.agora = comecaEm - FOLGA_NA_LARGADA_MS - 1;
    expect(sala.errar('j1')).toBe(AINDA_NAO);
    sala.agora = comecaEm - FOLGA_NA_LARGADA_MS;
    expect(sala.errar('j1')).toBeNull();
  });

  it('10 minutos sem palpite de ninguém, e a sala encerra: só ela e só na hora', () => {
    const sala = abrirSala(2);
    expect(sala.prazo()).toBeNull();
    sala.agir('j1', { tipo: 'comecar' });
    // Antes do primeiro palpite, conta da largada.
    expect(sala.prazo()).toBe(sala.corrida.comecaEm + PARADA_MS);
    sala.agora = sala.corrida.comecaEm + 5_000;
    sala.acertar('j2');
    const prazo = sala.agora + PARADA_MS;
    expect(sala.prazo()).toBe(prazo);
    sala.agora = prazo - 1;
    expect(sala.alarme()).toBeNull();
    expect(sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' })).toBe('Ação inválida.');
    sala.agora = prazo;
    expect(sala.agir('j1', { tipo: 'prazo' })).toBe('Ação inválida.');
    expect(sala.alarme()).toBe(true);
    expect([sala.estado.fase, sala.prazo(), sala.corrida.acabou]).toEqual(['fim', null, { em: prazo, como: 'parada' }]);
    expect(sala.ver('j1').corrida!.placar.map((l) => [l.id, l.lugar])).toEqual([['j2', 1], ['j1', 2]]);
    expect(sala.agir(AUTOR_DA_SALA, { tipo: 'prazo' })).toMatch('já acabou');
  });

  it('só o palpite que vale adia: o recusado, o pulo, quem entra e quem só mexe na sala, não', () => {
    const sala = abrirSala(2);
    sala.largar();
    sala.agora += 1_000;
    sala.errar('j1');
    const prazo = sala.prazo()!;
    expect(prazo).toBe(sala.agora + PARADA_MS);
    sala.agora += 60_000;
    expect(sala.tentar('j1', 'abcde')).toBe(NAO_CONHECO);
    expect(sala.pular('j1')).toBeNull();
    const zeca = sala.entrar('Zeca');
    expect(sala.agir(zeca, { tipo: 'correr' })).toBeNull();
    expect(sala.agir('j2', { tipo: 'assistir', sim: true })).toBeNull();
    expect(sala.prazo()).toBe(prazo);
    expect(sala.errar(zeca)).toBeNull();
    expect(sala.prazo()).toBe(sala.agora + PARADA_MS);
  });

  it('com palpites, dura quanto for; e, se o alarme atrasar, quem ainda joga continua', () => {
    const sala = abrirSala(2);
    sala.largar();
    for (let i = 0; i < 9; i++) {
      sala.agora += PARADA_MS - 1;
      expect(sala.acertar('j1')).toBeNull();
      expect(sala.alarme()).toBeNull();
    }
    sala.agora += PARADA_MS + 5_000;
    expect(sala.errar('j2')).toBeNull();
    expect(sala.alarme()).toBeNull();
    expect(sala.estado.fase).toBe('corrida');
  });
});

describe('atraso e queda', () => {
  it('quem chega depois entra da 1ª palavra, a qualquer hora; e deixa de só assistir', () => {
    const sala = abrirSala(2);
    expect(sala.agir('j1', { tipo: 'correr' })).toMatch('já acabou');
    sala.largar(5);
    const zeca = sala.entrar('Zeca');
    const { comecaEm } = sala.corrida;
    expect(sala.ver(zeca).corrida!.minha).toBeNull();
    sala.agir(zeca, { tipo: 'assistir', sim: true });
    sala.agora = comecaEm + 130_000;
    expect(sala.agir(zeca, { tipo: 'correr' })).toBeNull();
    const entrou = sala.corrida;
    sala.agora += 300;
    // Tocou duas vezes: a segunda não muda nada nem reclama.
    expect(sala.agir(zeca, { tipo: 'correr' })).toBeNull();
    expect(sala.corrida).toBe(entrou);
    expect(sala.estado.soAssistem).toEqual([]);
    expect(sala.ver(zeca).corrida!.minha).toEqual({ palavra: 0, lances: [], anterior: null });
    // Uma hora depois, com alguém a uma palavra do fim, ainda dá; e quem chegou agora ainda pode ganhar.
    sala.agora = comecaEm + 3_600_000;
    for (let i = 0; i < 4; i++) sala.acertar('j1');
    const yara = sala.entrar('Yara');
    expect(sala.agir(yara, { tipo: 'correr' })).toBeNull();
    const primeira = sala.secreta(yara);
    expect(primeira).toBe(sala.corrida.sequencia[0]);
    for (let i = 0; i < 5; i++) expect(sala.acertar(yara)).toBeNull();
    const fim = sala.ver('j1').corrida!;
    expect(fim.placar[0]).toEqual({ id: yara, certas: 5, lugar: 1 });
    expect(fim.resultado!.atrasos).toEqual({ [zeca]: 130_000, [yara]: 3_600_000 });
    expect(sala.agir('j1', { tipo: 'correr' })).toMatch('já acabou');
  });

  it('quem entra durante a contagem larga junto com todo mundo', () => {
    const sala = abrirSala(2);
    sala.agir('j1', { tipo: 'comecar' });
    const zeca = sala.entrar('Zeca');
    expect(sala.agir(zeca, { tipo: 'correr' })).toBeNull();
    expect(sala.eu(zeca).entrouEm).toBe(sala.corrida.comecaEm);
    sala.encerrar();
    expect(sala.ver('j1').corrida!.resultado!.atrasos).toEqual({});
  });

  it('caiu e voltou: mesma palavra, mesmos palpites; quem não volta fica no placar', () => {
    const sala = abrirSala(3);
    sala.largar(5);
    sala.acertar('j2');
    sala.errar('j2');
    const antes = sala.ver('j2').corrida!.minha;
    sala.conectados.delete('j2');
    sala.conectados.delete('j3');
    sala.agora += 1_000;
    sala.acertar('j1');
    expect(sala.entrar('Bia')).toBe('j2');
    expect(sala.ver('j2').corrida!.minha).toEqual(antes);
    sala.encerrar();
    expect(sala.ver('j2').corrida!.placar.map((l) => [l.id, l.certas, l.lugar])).toEqual([['j2', 1, 1], ['j1', 1, 2], ['j3', 0, 3]]);
  });

  it('todo mundo saiu: a corrida termina sozinha e o placar espera quem voltar', () => {
    const sala = abrirSala(2);
    sala.largar(5);
    sala.acertar('j1');
    sala.conectados.clear();
    sala.parar();
    sala.entrar('Bia');
    expect(sala.ver('j2').corrida!.placar[0]).toEqual({ id: 'j1', certas: 1, lugar: 1 });
  });
});

describe('a sequência', () => {
  it('a meta e mais 20, todas diferentes, só do conjunto livre, nenhuma do calendário', () => {
    const doDia = new Set(DIA.map((i) => chave(SORTEAVEIS[i])));
    for (const meta of [1, 10, 50]) {
      const sala = abrirSala(2);
      sala.largar(meta);
      const { sequencia } = sala.corrida;
      expect([sequencia.length, new Set(sequencia).size]).toEqual([meta + 20, meta + 20]);
      expect(sequencia.filter((p) => !LIVRES.includes(p) || doDia.has(p))).toEqual([]);
      const outra = abrirSala(2, 2);
      outra.largar(meta);
      expect(outra.corrida.sequencia).not.toEqual(sequencia);
    }
  });

  it('a 10 do fim, cresce de 30 para 50, sem repetir e sem mexer no que já passou', () => {
    const sala = abrirSala(2);
    sala.largar(10);
    const antes = sala.corrida.sequencia;
    const perder = () => {
      sala.errar('j1');
      sala.pular('j1');
    };
    for (let i = 0; i < 19; i++) perder();
    expect(sala.corrida.sequencia).toBe(antes);
    perder();
    const { sequencia } = sala.corrida;
    expect([sequencia.length, new Set(sequencia).size]).toEqual([50, 50]);
    expect(sequencia.slice(0, 30)).toEqual(antes);
    expect(sala.secreta('j1')).toBe(antes[20]);
    // A outra pessoa, lá atrás, está na mesma sequência.
    expect(sala.secreta('j2')).toBe(antes[0]);
  });

  it('a revanche não usa as reveladas; as que ninguém alcançou continuam secretas', () => {
    const sala = abrirSala(3);
    const reveladas: string[] = [];
    for (let rodada = 0; rodada < 8; rodada++) {
      sala.largar();
      expect(sala.corrida.sequencia.filter((p) => reveladas.includes(p))).toEqual([]);
      for (let i = 0; i <= rodada; i++) sala.acertar('j1');
      sala.acertar('j2');
      const { sequencia } = sala.corrida;
      sala.encerrar();
      const { palavras } = sala.ver('j3').corrida!.resultado!;
      // Até a mais longe que alguém chegou, contando a que ficou pela metade.
      expect(palavras.map((p) => chave(p.grafia))).toEqual(sequencia.slice(0, rodada + 2));
      reveladas.push(...sequencia.slice(0, rodada + 2));
      expect(sala.estado.usadas).toEqual(reveladas);
    }
  });

  it('com o conjunto esgotado, as mais antigas voltam primeiro', () => {
    const usadas = LIVRES.slice(10);
    const nova = sortearPalavras(60, [], usadas, sorteador(3));
    expect(new Set(nova).size).toBe(60);
    expect(new Set(nova.slice(0, 10))).toEqual(new Set(LIVRES.slice(0, 10)));
    expect(new Set(nova.slice(10))).toEqual(new Set(usadas.slice(0, 50)));
    // A que volta e é revelada de novo passa para o fim da fila.
    const sala = abrirSala(2);
    const estado = { ...estadoInicial(), usadas: LIVRES };
    const ctx = { autor: 'j1', jogadores: listaDeJogadores(sala.registro, sala.conectados), agora: 0, aleatorio: sorteador(4) };
    const correndo = regrasDaCorrida.aplicar(estado, { tipo: 'comecar' }, ctx);
    const fim = regrasDaCorrida.aplicar(correndo, { tipo: 'encerrar' }, ctx);
    expect(fim.usadas).toHaveLength(LIVRES.length);
    expect(fim.usadas.at(-1)).toBe(correndo.corrida!.sequencia[0]);
  });

  it('só repete na mesma corrida se o conjunto inteiro já saiu, e aí também as mais antigas primeiro', () => {
    const mais = sortearPalavras(20, LIVRES.slice(5), [], sorteador(5));
    expect(new Set(mais.slice(0, 5))).toEqual(new Set(LIVRES.slice(0, 5)));
    expect(new Set(mais.slice(5))).toEqual(new Set(LIVRES.slice(5, 20)));
  });

  it('uma corrida sem fim passa pelo conjunto inteiro outra vez, em vez de ficar nas mesmas 20', () => {
    const aleatorio = sorteador(6);
    let sequencia: string[] = [];
    while (sequencia.length < 3 * LIVRES.length) sequencia = [...sequencia, ...sortearPalavras(PALAVRAS_A_MAIS, sequencia, [], aleatorio)];
    const vezes = LIVRES.map((p) => sequencia.filter((q) => q === p).length);
    expect([Math.min(...vezes), Math.max(...vezes)]).toEqual([3, 4]);
    // E nenhuma volta logo: entre uma vez e a outra passa quase o conjunto todo.
    const perto = sequencia.filter((p, i) => sequencia.slice(Math.max(0, i - (LIVRES.length - 2 * PALAVRAS_A_MAIS)), i).includes(p));
    expect(perto).toEqual([]);
  });
});

describe('uma noite inteira pela sala', () => {
  it('corrida, placar, revanche e encerrar antes', () => {
    const sala = abrirSala(4);
    sala.largar(3);
    const { comecaEm } = sala.corrida;
    const andar = (id: string, em: number) => {
      sala.agora = comecaEm + em;
      expect(sala.acertar(id)).toBeNull();
    };
    andar('j2', 10_000);
    andar('j1', 11_000);
    andar('j1', 30_000);
    andar('j2', 31_000);
    for (let i = 0; i < 6; i++) sala.errar('j3');
    andar('j2', 492_000);

    const { corrida } = sala.ver('j4');
    expect(corrida!.placar).toEqual([
      { id: 'j2', certas: 3, lugar: 1 },
      { id: 'j1', certas: 2, lugar: 2 },
      { id: 'j3', certas: 0, lugar: 3 },
      { id: 'j4', certas: 0, lugar: 3 },
    ]);
    expect(corrida!.acabou!.em - corrida!.comecaEm).toBe(492_000);
    const { palavras } = corrida!.resultado!;
    // Bia parou na 3ª, e Ana estava nela: a 4ª ninguém viu.
    expect(palavras.map((p) => p.quem.map((q) => q.id))).toEqual([['j2', 'j1'], ['j2', 'j1'], ['j2']]);
    expect(palavras[0].quem[0].palpites).toBe(1);

    // Outra corrida, do placar mesmo; e, no meio, "Encerrar agora".
    expect(sala.agir('j1', { tipo: 'comecar' })).toBeNull();
    expect(sala.corrida.numero).toBe(2);
    sala.agora = sala.corrida.comecaEm + 252_000;
    sala.encerrar();
    const fim = sala.ver('j1').corrida!;
    expect([fim.acabou!.como, fim.acabou!.em - fim.comecaEm]).toEqual(['encerrada', 252_000]);
    expect(fim.placar.every((l) => l.lugar === 1 && l.certas === 0)).toBe(true);
  });
});
