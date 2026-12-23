/**
 * A tela da corrida contra as regras de verdade: a sala daqui é um servidor na memória, em que o teste
 * decide quando cada mensagem chega, se perde ou se a conexão cai.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AcaoInvalida, type Jogador } from '../../../core/sala/contrato';
import type { EstadoDaSala } from '../../../core/jogo';
import { letrasDe } from '../rascunho';
import { ENTRE_CASAS_MS, RAPIDO } from '../roteiro';
import { AINDA_NAO, ESSA_FICOU, INTERNET_VOLTOU, JA_TENTOU, NAO_CONHECO, PULOU, SEM_INTERNET, SEM_RESPOSTA } from '../textos';
import { CERTEZA_MS, CONFERIR_MS, criarAndamentoDaCorrida, DESISTIR_MS, podeTentar, RECADO_NA_CORRIDA_MS, recadoDaCorrida, situacaoDoPular } from './andamento';
import { lerAcao, regrasDaCorrida } from './regras';
import { LARGADA_MS, type AcaoDaCorrida, type EstadoDaCorrida, type VisaoDaCorrida } from './tipos';

const INICIO = 1_766_000_000_000;
beforeEach(() => void vi.useFakeTimers({ now: INICIO }));
afterEach(() => void vi.useRealTimers());

const SEQUENCIA = ['canto', 'lapis', 'festa', 'praia'];
const JOGADORES: Jogador[] = ['Ana', 'Bia', 'Caio'].map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));

/** Eu sou a Bia (j2). `largou`: a contagem já passou. */
function montar({ reduzido = false, largou = true, meta = 10, ajuste = 0, antes = (_: (autor: string, acao: AcaoDaCorrida) => void) => {} } = {}) {
  let estado: EstadoDaCorrida = regrasDaCorrida.inicial();
  const aplicar = (autor: string, acao: AcaoDaCorrida) => {
    estado = regrasDaCorrida.aplicar(estado, acao, { autor, jogadores: JOGADORES, agora: Date.now(), aleatorio: Math.random });
  };
  aplicar('j1', { tipo: 'meta', palavras: meta });
  aplicar('j1', { tipo: 'comecar' });
  estado = { ...estado, corrida: { ...estado.corrida!, sequencia: [...SEQUENCIA, ...estado.corrida!.sequencia.slice(4)] } };
  if (largou) vi.advanceTimersByTime(LARGADA_MS);
  antes(aplicar);

  const ver = (): VisaoDaCorrida => structuredClone(regrasDaCorrida.visao(estado, 'j2', JOGADORES));
  let atual = { status: 'conectado', eu: 'j2', visao: ver(), aviso: null, ajusteDoRelogio: ajuste, jogadores: JOGADORES } as unknown as EstadoDaSala<VisaoDaCorrida>;
  const ouvintes = new Set<() => void>();
  const mudar = (novo: Partial<EstadoDaSala<VisaoDaCorrida>>) => {
    atual = { ...atual, ...novo };
    for (const ouvinte of [...ouvintes]) ouvinte();
  };
  const caminho: unknown[] = [];
  const conferidas = { quantas: 0 };
  const sala = {
    get atual() {
      return atual;
    },
    assinar(aoMudar: () => void) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    enviar: (acao: unknown) => void caminho.push(acao),
    conferirConexao: () => void conferidas.quantas++,
  };
  /** O servidor recebe o que está no caminho; a resposta fica para depois se `cala`. */
  const receber = (autor = 'j2', cala = false) => {
    while (caminho.length) {
      const acao = caminho.shift();
      try {
        aplicar(autor, lerAcao(acao));
      } catch (erro) {
        if (!(erro instanceof AcaoInvalida)) throw erro;
        if (!cala) mudar({ aviso: { mensagem: erro.message, em: Date.now() } });
        continue;
      }
      if (!cala) mudar({ visao: ver() });
    }
  };

  const sons: string[] = [];
  const vibrou: unknown[] = [];
  const c = criarAndamentoDaCorrida({ sala, eu: 'j2', reduzido: () => reduzido, tocar: (nome, em = 0) => sons.push(em ? `${nome}+${em}` : nome), vibrar: (v) => vibrou.push(v) });
  const desligar = c.ligar();
  const digitar = (letras: string) => [...letras].forEach((l) => c.tecla(l));
  return {
    c,
    sala,
    caminho,
    conferidas,
    sons,
    vibrou,
    desligar,
    receber,
    digitar,
    mudarSala: mudar,
    get estado() {
      return estado;
    },
    get vez() {
      return c.atual.grades.at(-1)!;
    },
    escrito: () => letrasDe(c.atual.rascunho),
    recado: () => recadoDaCorrida(c.atual)?.texto ?? null,
    passos: () => c.atual.grades.map((g) => `${g.palavra} ${g.passo}`),
    /** Digita, tenta e o servidor responde na hora. */
    jogar(letras: string) {
      digitar(letras);
      c.tecla('tenta');
      receber();
    },
    /** Outra pessoa joga, e a visão nova chega para mim. */
    outra(autor: string, acao: AcaoDaCorrida) {
      aplicar(autor, acao);
      mudar({ visao: ver() });
    },
    cair: () => mudar({ status: 'reconectando' }),
    voltar: () => mudar({ status: 'conectado', visao: ver() }),
  };
}
const acertoDe = (corrida: number, palavra: number) => ({ tipo: 'palpite', corrida, palavra, tentativa: 0, letras: SEQUENCIA[palavra] }) as const;

describe('a largada', () => {
  it('conta "Preparar…", 3, 2, 1; já dá para escrever, e o TENTAR libera no zero', () => {
    const j = montar({ largou: false });
    expect(j.recado()).toBe('Preparar…');
    j.digitar('tem');
    expect(j.escrito()).toBe('tem');
    const vistos = [1, 2, 3].map(() => {
      vi.advanceTimersByTime(1000);
      return j.recado();
    });
    expect(vistos).toEqual(['3', '2', '1']);
    j.digitar('po');
    j.c.tecla('tenta');
    expect(j.caminho).toEqual([]);
    vi.advanceTimersByTime(999);
    expect(podeTentar(j.c.atual)).toBe(false);
    vi.advanceTimersByTime(1);
    expect([podeTentar(j.c.atual), j.recado()]).toEqual([true, null]);
    j.c.tecla('tenta');
    expect(j.caminho).toEqual([{ tipo: 'palpite', corrida: 1, palavra: 0, tentativa: 0, letras: 'tempo' }]);
    expect(j.sons.filter((s) => s === 'preparar' || s === 'largada')).toEqual(['preparar', 'preparar', 'preparar', 'largada']);
  });

  it('o zero é o do servidor: um celular atrasado 2 s larga junto', () => {
    const j = montar({ largou: false, ajuste: 2_000 });
    expect(j.c.atual.largada).toBe(2);
    vi.advanceTimersByTime(2_000);
    expect(j.c.atual.largada).toBe(0);
  });

  it('quem volta do fundo não ouve tudo de uma vez', () => {
    const j = montar({ largou: false });
    vi.setSystemTime(Date.now() + 3_500);
    j.mudarSala({ ajusteDoRelogio: 0 });
    expect([j.c.atual.largada, j.sons]).toEqual([1, []]);
  });

  it('sair durante a contagem não deixa nada andando', () => {
    montar({ largou: false }).desligar();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('o palpite', () => {
  it('valeu: as dicas aparecem casa a casa, e a linha seguinte já recebe letras', () => {
    const j = montar();
    j.digitar('macas');
    j.c.tecla('tenta');
    expect([j.c.atual.enviado, j.escrito(), podeTentar(j.c.atual)]).toEqual(['macas', '', false]);
    j.digitar('te');
    j.receber();
    expect(j.c.atual.enviado).toBeNull();
    expect(j.vez.lances).toEqual([{ letras: 'macas', grafia: 'maçãs', dicas: [0, 2, 1, 0, 0] }]);
    expect([j.vez.mostradas, j.escrito()]).toEqual([[1], 'te']);
    vi.advanceTimersByTime(4 * ENTRE_CASAS_MS);
    expect(j.vez.mostradas).toEqual([5]);
    expect(j.sons.slice(-5)).toEqual(['nada', 'lugar1+85', 'outro+170', 'nada+255', 'nada+340']);
  });

  it('TENTAR duas vezes manda uma', () => {
    const j = montar();
    j.digitar('tempo');
    j.c.tecla('tenta');
    j.digitar('praia');
    j.c.tecla('tenta');
    expect(j.caminho).toHaveLength(1);
  });

  it('faltou letra ou repetiu: nem sai do celular', () => {
    const j = montar();
    j.digitar('tem');
    j.c.tecla('tenta');
    expect(j.recado()).toBe('Faltam 2 letras');
    vi.advanceTimersByTime(RECADO_NA_CORRIDA_MS);
    expect(j.recado()).toBeNull();
    j.digitar('po');
    j.c.tecla('tenta');
    j.receber();
    j.digitar('tempo');
    j.c.tecla('tenta');
    expect([j.caminho, j.recado(), j.escrito(), j.c.atual.recusas]).toEqual([[], JA_TENTOU, 'tempo', 1]);
  });

  it('recusado: as letras voltam no lugar das que vieram depois, o trilho treme e o texto é o do servidor', () => {
    const j = montar();
    j.digitar('abcde');
    j.c.tecla('tenta');
    // O celular não conhece, mas pergunta: a lista dele pode ser antiga.
    expect(j.caminho).toHaveLength(1);
    j.digitar('xy');
    j.receber();
    expect([j.escrito(), j.recado(), j.c.atual.recusas, j.c.atual.enviado]).toEqual(['abcde', NAO_CONHECO, 1, null]);
    expect([j.sons.at(-1), j.vibrou]).toEqual(['recusa', [30]]);
    j.c.tecla('apaga');
    j.c.casa(1);
    j.digitar('z');
    expect(j.escrito()).toBe('azcd');
  });

  it('a jogada de outra pessoa no meio não encerra a espera', () => {
    const j = montar();
    j.digitar('tempo');
    j.c.tecla('tenta');
    j.outra('j3', acertoDe(1, 0));
    expect(j.c.atual.enviado).toBe('tempo');
    expect(j.c.atual.placar[0]).toEqual({ id: 'j3', certas: 1, lugar: 1 });
    j.receber();
    expect(j.vez.lances).toHaveLength(1);
  });

  it('a 6ª letra não cabe, e as setas andam em silêncio', () => {
    const j = montar();
    j.digitar('tempox');
    j.c.tecla('esquerda');
    j.digitar('a');
    expect([j.escrito(), j.sons]).toEqual(['tempa', Array<string>(6).fill('tecla')]);
  });

  it('na 6ª, as teclas esperam: não há linha seguinte', () => {
    const j = montar();
    for (const p of ['tempo', 'navio', 'praia', 'festa', 'bingo']) j.jogar(p);
    j.digitar('livro');
    j.c.tecla('tenta');
    j.digitar('abc');
    expect(j.escrito()).toBe('');
    j.receber();
    j.digitar('abc');
    expect([j.vez.palavra, j.escrito()]).toEqual([1, 'abc']);
  });

  it('antes da hora no relógio do servidor: volta com o aviso', () => {
    // O celular se acha 1 s adiantado.
    const j = montar({ largou: false, ajuste: 1_000 });
    vi.advanceTimersByTime(3_000);
    j.jogar('tempo');
    expect([j.recado(), j.escrito()]).toEqual([AINDA_NAO, 'tempo']);
  });
});

describe('acertou', () => {
  it('a palavra nova recebe as letras assim que a resposta chega; a velha faz a festa e voa', () => {
    const j = montar();
    j.jogar('tempo');
    vi.advanceTimersByTime(1_000);
    j.sons.length = 0;
    j.digitar('canto');
    j.c.tecla('tenta');
    j.digitar('xx');
    j.receber();
    // O que se escreveu antes da resposta era para esta palavra: some com ela.
    expect([j.vez.palavra, j.escrito()]).toEqual([1, '']);
    j.digitar('la');
    expect(j.escrito()).toBe('la');
    expect([j.passos(), j.c.atual.meus]).toEqual([['0 revela', '1 nova'], 0]);
    expect(j.c.atual.grades[0].mostradas).toEqual([5, 1]);

    vi.advanceTimersByTime(RAPIDO.entraEm);
    expect([j.passos(), j.c.atual.grades[0].mostradas]).toEqual([['0 revela', '1 vez'], [5, 5]]);
    vi.advanceTimersByTime(RAPIDO.festaEm - RAPIDO.entraEm);
    expect([j.passos(), j.vibrou]).toEqual([['0 barra', '1 vez'], [[20, 40, 60]]]);
    vi.advanceTimersByTime(RAPIDO.voaEm - RAPIDO.festaEm);
    expect([j.passos(), j.c.atual.meus]).toEqual([['0 voa', '1 vez'], 0]);
    vi.advanceTimersByTime(RAPIDO.contaEm - RAPIDO.voaEm);
    expect([j.c.atual.meus, j.c.atual.placar[0]]).toEqual([1, { id: 'j2', certas: 1, lugar: 1 }]);
    vi.advanceTimersByTime(RAPIDO.saiEm - RAPIDO.contaEm);
    expect([j.passos(), j.escrito()]).toEqual([['1 vez'], 'la']);
    expect(j.sons.filter((s) => !['tecla'].includes(s))).toEqual(['acerto+230']);
  });

  it('o placar espera a barra chegar, mesmo com outra pessoa acertando no meio do voo', () => {
    const j = montar();
    j.jogar('canto');
    j.outra('j3', acertoDe(1, 0));
    expect(j.c.atual.placar.every((l) => l.certas === 0)).toBe(true);
    vi.advanceTimersByTime(RAPIDO.contaEm);
    expect(j.c.atual.placar.map((l) => l.certas)).toEqual([1, 1, 0]);
  });

  it('duas seguidas, a segunda antes de a primeira voar: as duas contam', () => {
    const j = montar();
    j.jogar('canto');
    vi.advanceTimersByTime(300);
    j.jogar('lapis');
    expect(j.passos()).toEqual(['0 barra', '1 revela', '2 nova']);
    vi.advanceTimersByTime(RAPIDO.contaEm - 300);
    expect(j.c.atual.meus).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect([j.c.atual.meus, j.passos()]).toEqual([2, ['2 vez']]);
  });

  it('duas de uma vez, antes de a grade nova entrar', () => {
    const j = montar();
    j.jogar('canto');
    j.jogar('lapis');
    vi.advanceTimersByTime(RAPIDO.entraEm);
    expect(j.passos()).toEqual(['0 revela', '1 revela', '2 vez']);
    vi.advanceTimersByTime(1_000);
    expect([j.c.atual.meus, j.passos()]).toEqual([2, ['2 vez']]);
  });

  it('movimento reduzido: a barra pronta por 300 ms, e a troca', () => {
    const j = montar({ reduzido: true });
    j.jogar('canto');
    j.digitar('lap');
    expect([j.passos(), j.c.atual.grades[0].mostradas, j.c.atual.meus]).toEqual([['0 barra', '1 nova'], [5], 0]);
    vi.advanceTimersByTime(300);
    expect([j.passos(), j.c.atual.meus, j.escrito()]).toEqual([['1 vez'], 1, 'lap']);
  });
});

describe('perdeu a palavra', () => {
  it('errou as 6: vê as dicas, e o recado diz quando vem a resposta', () => {
    const j = montar();
    for (const p of ['tempo', 'navio', 'praia', 'festa', 'bingo', 'livro']) j.jogar(p);
    expect(j.passos()).toEqual(['0 revela', '1 nova']);
    vi.advanceTimersByTime(560);
    expect([j.passos(), j.recado(), j.c.atual.meus]).toEqual([['0 some', '1 vez'], ESSA_FICOU, 0]);
    vi.advanceTimersByTime(160);
    expect(j.passos()).toEqual(['1 vez']);
    expect(j.sons.at(-1)).toBe('naoDeu+560');
  });

  it('pular pede o primeiro palpite e o segundo toque', () => {
    const j = montar();
    expect(situacaoDoPular(j.c.atual)).toBe('apagado');
    j.c.tecla('pula');
    j.jogar('tempo');
    expect(situacaoDoPular(j.c.atual)).toBe('pronto');
    j.c.tecla('pula');
    expect(situacaoDoPular(j.c.atual)).toBe('certeza');
    // Passou o tempo, ou voltou a escrever: desistiu.
    vi.advanceTimersByTime(CERTEZA_MS);
    expect(situacaoDoPular(j.c.atual)).toBe('pronto');
    j.c.tecla('pula');
    j.digitar('na');
    expect(situacaoDoPular(j.c.atual)).toBe('pronto');
    j.c.tecla('pula');
    j.c.tecla('pula');
    expect([j.caminho, j.escrito(), situacaoDoPular(j.c.atual)]).toEqual([[{ tipo: 'pular', corrida: 1, palavra: 0 }], '', 'apagado']);
    // O que se escreve depois de confirmar já é da palavra seguinte.
    j.digitar('la');
    j.receber();
    expect([j.vez.palavra, j.escrito()]).toEqual([1, 'la']);
    vi.advanceTimersByTime(60);
    expect(j.recado()).toBe(PULOU);
    expect(j.c.atual.meus).toBe(0);
    vi.advanceTimersByTime(1_000);
    expect(j.passos()).toEqual(['1 vez']);
  });

  it('pular recusado ou perdido no caminho: a palavra continua', () => {
    const j = montar();
    j.jogar('tempo');
    j.c.tecla('pula');
    j.c.tecla('pula');
    j.caminho.length = 0;
    j.outra('j3', acertoDe(1, 0));
    expect(j.c.atual.pulo).toBe('indo');
    j.mudarSala({ aviso: { mensagem: 'Muita mensagem.', em: 1 } });
    expect([j.c.atual.pulo, j.recado()]).toEqual([null, 'Muita mensagem.']);

    j.c.tecla('pula');
    j.c.tecla('pula');
    j.caminho.length = 0;
    vi.advanceTimersByTime(DESISTIR_MS);
    expect([j.c.atual.pulo, j.recado()]).toEqual([null, SEM_RESPOSTA]);

    j.c.tecla('pula');
    j.c.tecla('pula');
    j.caminho.length = 0;
    j.cair();
    j.voltar();
    expect([j.c.atual.pulo, j.vez.palavra]).toEqual([null, 0]);
  });
});

describe('a conexão', () => {
  it('caiu: o recado diz, as letras ficam, e TENTAR e Pular apagam', () => {
    const j = montar();
    j.jogar('tempo');
    j.digitar('can');
    j.c.tecla('pula');
    j.cair();
    vi.advanceTimersByTime(2_000);
    expect(j.recado()).toBe(SEM_INTERNET);
    expect([podeTentar(j.c.atual), situacaoDoPular(j.c.atual), j.escrito()]).toEqual([false, 'apagado', 'can']);
    j.digitar('to');
    j.c.tecla('tenta');
    expect(j.caminho).toEqual([]);
    j.voltar();
    expect([j.escrito(), j.vez.lances.length, situacaoDoPular(j.c.atual)]).toEqual(['canto', 1, 'pronto']);
  });

  it('caiu antes de chegar: na volta, as letras estão no trilho, sem recado de erro', () => {
    const j = montar();
    j.digitar('tempo');
    j.c.tecla('tenta');
    j.cair();
    j.caminho.length = 0;
    vi.advanceTimersByTime(DESISTIR_MS + 1_000);
    expect(j.c.atual.enviado).toBe('tempo');
    j.voltar();
    expect([j.escrito(), j.c.atual.enviado, j.recado(), j.c.atual.recusas]).toEqual(['tempo', null, null, 0]);
    j.c.tecla('tenta');
    j.receber();
    expect(j.vez.lances).toHaveLength(1);
  });

  it('a queda de antes não devolve o palpite de depois', () => {
    const j = montar();
    j.cair();
    j.voltar();
    j.digitar('tempo');
    j.c.tecla('tenta');
    const guardado = j.caminho.splice(0);
    j.outra('j3', acertoDe(1, 0));
    expect([j.c.atual.enviado, j.escrito()]).toEqual(['tempo', '']);
    j.caminho.push(...guardado);
    j.receber();
    expect([j.c.atual.enviado, j.vez.lances.length]).toEqual([null, 1]);
  });

  it('caiu depois de valer: na volta, a palavra está certa e faz a festa', () => {
    const j = montar();
    j.digitar('canto');
    j.c.tecla('tenta');
    j.receber('j2', true);
    j.cair();
    j.voltar();
    expect(j.passos()).toEqual(['0 revela', '1 nova']);
    vi.advanceTimersByTime(1_000);
    expect(j.c.atual.meus).toBe(1);
  });

  it('sem resposta: em 3 s confere a conexão; em 8 s devolve as letras; e, se ele tinha valido, não vale duas vezes', () => {
    const j = montar();
    j.digitar('tempo');
    j.c.tecla('tenta');
    j.receber('j2', true);
    vi.advanceTimersByTime(CONFERIR_MS);
    expect([j.conferidas.quantas, j.c.atual.enviado]).toEqual([1, 'tempo']);
    vi.advanceTimersByTime(DESISTIR_MS - CONFERIR_MS);
    expect([j.escrito(), j.recado()]).toEqual(['tempo', SEM_RESPOSTA]);
    // Manda de novo: a sala recusa o repetido em silêncio.
    j.c.tecla('tenta');
    j.receber();
    expect([j.estado.corrida!.pessoas.j2.palpites, j.escrito()]).toEqual([['tempo'], 'tempo']);
    vi.advanceTimersByTime(RECADO_NA_CORRIDA_MS);
    expect(j.recado()).toBeNull();
    // A visão atrasada chega: a linha ganha as dicas e o trilho fica vazio.
    j.voltar();
    expect([j.vez.lances.length, j.escrito()]).toEqual([1, '']);
  });

  it('sem resposta, mas tinha valido, e mandei outro: o primeiro aparece, e as letras do segundo voltam', () => {
    const j = montar();
    j.digitar('senta');
    j.c.tecla('tenta');
    j.receber('j2', true);
    vi.advanceTimersByTime(DESISTIR_MS);
    for (let i = 0; i < 5; i++) j.c.tecla('apaga');
    j.digitar('tempo');
    j.c.tecla('tenta');
    // A visão do primeiro chega atrasada; a recusa do segundo, que se dizia o 1º palpite, logo depois.
    j.voltar();
    expect([j.vez.lances.map((l) => l.letras), j.c.atual.enviado, j.escrito()]).toEqual([['senta'], null, 'tempo']);
    j.receber();
    expect([j.escrito(), j.recado() === SEM_RESPOSTA || j.recado() === null]).toEqual(['tempo', true]);
    j.c.tecla('tenta');
    j.receber();
    expect([j.estado.corrida!.pessoas.j2.palpites, j.vez.lances.length, j.escrito()]).toEqual([['senta', 'tempo'], 2, '']);
  });

  it('outra tela com o meu nome jogou por mim: fica só a palavra de agora', () => {
    const j = montar();
    j.digitar('xx');
    j.cair();
    for (const palavra of [0, 1]) j.sala.enviar(acertoDe(1, palavra));
    j.receber('j2', true);
    j.voltar();
    expect([j.passos(), j.escrito(), j.c.atual.meus]).toEqual([['2 vez'], '', 2]);
  });

  it('outra tela com o meu nome tentou por mim: os palpites que não vi aparecem, e só o último se revela', () => {
    const j = montar();
    j.cair();
    ['tempo', 'navio'].forEach((letras, tentativa) => j.sala.enviar({ ...acertoDe(1, 0), tentativa, letras }));
    j.receber('j2', true);
    j.voltar();
    expect(j.vez.mostradas).toEqual([5, 1]);
  });

  it('aviso que não é de palpite: aparece; o de palpite repetido, não', () => {
    const j = montar();
    j.sala.enviar({ ...acertoDe(1, 0), tentativa: 3 });
    j.receber();
    expect(j.recado()).toBeNull();
    j.mudarSala({ aviso: null });
    expect(j.recado()).toBeNull();
    j.sala.enviar({ tipo: 'encerrar' });
    j.receber();
    expect(j.recado()).toBe('Só quem comanda a sala pode fazer isso.');
  });

  it('voltou no meio: tudo já está lá, sem repetir a animação nem os sons', () => {
    const j = montar({
      antes: (aplicar) => {
        aplicar('j2', acertoDe(1, 0));
        aplicar('j2', { tipo: 'palpite', corrida: 1, palavra: 1, tentativa: 0, letras: 'tempo' });
      },
    });
    expect([j.passos(), j.vez.mostradas, j.c.atual.meus, j.sons]).toEqual([['1 vez'], [5], 1, []]);
  });
});

describe('a uma palavra do fim', () => {
  it('avisa uma vez, com o nome de quem chegou lá; e não de novo quando outra coisa muda', () => {
    const j = montar({ meta: 3 });
    j.outra('j3', acertoDe(1, 0));
    expect(j.recado()).toBeNull();
    j.outra('j3', acertoDe(1, 1));
    expect(j.recado()).toBe('Falta 1 palavra para Caio.');
    expect(j.sons).toEqual([]);
    vi.advanceTimersByTime(RECADO_NA_CORRIDA_MS);
    expect(j.recado()).toBeNull();
    j.outra('j3', { ...acertoDe(1, 2), letras: 'tempo' });
    j.outra('j1', acertoDe(1, 0));
    expect(j.recado()).toBeNull();
    j.outra('j1', acertoDe(1, 1));
    expect(j.recado()).toBe('Falta 1 palavra para Ana.');
  });

  it('a minha, quando a barra chega; se outra pessoa chegou junto, é dela que preciso saber', () => {
    const j = montar({ meta: 2 });
    j.jogar('canto');
    expect(j.recado()).toBeNull();
    vi.advanceTimersByTime(RAPIDO.contaEm);
    expect([j.c.atual.meus, j.recado()]).toEqual([1, 'Falta 1 palavra para você.']);

    const k = montar({ meta: 2 });
    k.jogar('canto');
    k.outra('j3', acertoDe(1, 0));
    vi.advanceTimersByTime(RAPIDO.contaEm);
    expect(k.recado()).toBe('Falta 1 palavra para Caio.');
  });

  it('quem volta com alguém já lá não perde o aviso; e com meta de 1 não há o que avisar', () => {
    const j = montar({ meta: 2 });
    j.cair();
    j.sala.enviar(acertoDe(1, 0));
    j.receber('j1', true);
    j.voltar();
    expect(j.recado()).toBe('Falta 1 palavra para Ana.');
    const k = montar({ meta: 1 });
    k.outra('j3', { ...acertoDe(1, 0), letras: 'tempo' });
    k.outra('j4', { tipo: 'correr' });
    expect(k.recado()).toBeNull();
  });
});

describe('o fim', () => {
  it('outra pessoa completou: o recado diz quem, o que eu escrevia fica, e nada mais entra', () => {
    const j = montar({ meta: 1 });
    j.jogar('tempo');
    j.digitar('can');
    j.c.tecla('pula');
    j.outra('j3', acertoDe(1, 0));
    expect([j.recado(), recadoDaCorrida(j.c.atual)!.forte, j.escrito(), j.c.atual.pulo]).toEqual(['Caio acertou!', true, 'can', null]);
    expect([j.sons.at(-1), j.vibrou.at(-1), podeTentar(j.c.atual), situacaoDoPular(j.c.atual)]).toEqual(['fim', 80, false, 'apagado']);
    const { atual } = j.c;
    j.digitar('to');
    j.c.casa(0);
    j.c.tecla('tenta');
    j.c.tecla('pula');
    // Alguém mexe na sala antes de o placar chegar: o fim não toca de novo.
    j.outra('j1', { tipo: 'assistir', sim: true });
    expect([j.c.atual, j.caminho, j.sons.filter((s) => s === 'fim')]).toEqual([atual, [], ['fim']]);
  });

  it('eu completei: a última barra voa e soma, nenhuma outra palavra entra, e a festa fica para o placar', () => {
    const j = montar({ meta: 2 });
    j.jogar('canto');
    vi.advanceTimersByTime(3_000);
    j.jogar('lapis');
    expect([j.recado(), j.c.atual.meus, j.passos()]).toEqual(['Você acertou 2!', 1, ['1 revela', '2 nova']]);
    vi.advanceTimersByTime(RAPIDO.contaEm);
    expect([j.c.atual.meus, j.c.atual.placar[0], j.passos()]).toEqual([2, { id: 'j2', certas: 2, lugar: 1 }, ['1 voa', '2 nova']]);
    vi.advanceTimersByTime(3_000);
    expect([j.recado(), j.passos()]).toEqual(['Você acertou 2!', ['2 nova']]);
    expect(j.sons.filter((s) => s !== 'tecla')).toEqual(['acerto+230', 'acerto+230']);
  });

  it('eu completei, no movimento reduzido: não há voo, e a barra fica ali até o placar', () => {
    const j = montar({ meta: 1, reduzido: true });
    j.jogar('canto');
    vi.advanceTimersByTime(3_000);
    expect([j.recado(), j.c.atual.meus, j.passos()]).toEqual(['Você acertou!', 1, ['0 barra', '1 nova']]);
  });

  it('o meu TENTAR estava no caminho quando acabou: as letras voltam, e a recusa que chega depois não aparece', () => {
    const j = montar({ meta: 1 });
    j.digitar('canto');
    j.c.tecla('tenta');
    j.digitar('la');
    j.outra('j3', acertoDe(1, 0));
    expect([j.recado(), j.escrito(), j.c.atual.enviado]).toEqual(['Caio acertou!', 'canto', null]);
    const { atual } = j.c;
    j.receber();
    vi.advanceTimersByTime(DESISTIR_MS);
    expect([j.c.atual, j.conferidas.quantas, j.sons.includes('recusa')]).toEqual([atual, 0, false]);
    expect(j.estado.corrida!.pessoas.j2.fechadas).toEqual([]);
  });

  it('encerrada por quem comanda, ou parada: o mesmo recado para todo mundo', () => {
    const j = montar();
    j.jogar('canto');
    j.outra('j1', { tipo: 'encerrar' });
    expect([j.recado(), j.sons.at(-1)]).toEqual(['Corrida encerrada.', 'fim']);
    // A que eu acabara de acertar ainda conta.
    vi.advanceTimersByTime(3_000);
    expect(j.c.atual.meus).toBe(1);
  });

  it('acabou enquanto eu estava sem internet: na volta, o fim', () => {
    const j = montar({ meta: 2 });
    j.digitar('can');
    j.cair();
    for (const palavra of [0, 1]) j.sala.enviar(acertoDe(1, palavra));
    j.receber('j1', true);
    j.voltar();
    expect([j.recado(), j.escrito()]).toEqual(['Ana acertou 2!', 'can']);
  });

  it('a corrida seguinte não mexe nesta tela, e desligada ela não faz mais nada', () => {
    const j = montar();
    const tela = vi.fn();
    const soltar = j.c.assinar(tela);
    j.digitar('tem');
    expect(tela).toHaveBeenCalledTimes(3);
    soltar();
    j.outra('j1', { tipo: 'encerrar' });
    const antes = j.c.atual;
    j.outra('j1', { tipo: 'comecar' });
    j.outra('j1', { tipo: 'encerrar' });
    j.outra('j1', { tipo: 'preparar' });
    expect(j.c.atual).toBe(antes);
    const parar = j.c.assinar(() => expect.fail('desligada'));
    j.desligar();
    j.outra('j1', { tipo: 'comecar' });
    vi.advanceTimersByTime(600_000);
    parar();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['um recado', (j: ReturnType<typeof montar>) => j.c.tecla('tenta')],
    ['o "Certeza?"', (j: ReturnType<typeof montar>) => (j.jogar('tempo'), vi.advanceTimersByTime(3_000), j.c.tecla('pula'))],
    ['um palpite no caminho', (j: ReturnType<typeof montar>) => (j.digitar('tempo'), j.c.tecla('tenta'))],
    ['a festa do acerto', (j: ReturnType<typeof montar>) => j.jogar('canto')],
  ])('sair no meio (%s) não deixa nada andando', (_, fazer) => {
    const j = montar();
    fazer(j);
    j.desligar();
    expect(vi.getTimerCount()).toBe(0);
    const [antes, sons] = [j.c.atual, j.sons.length];
    j.outra('j2', { ...acertoDe(1, j.estado.corrida!.pessoas.j2.palavra), tentativa: j.estado.corrida!.pessoas.j2.palpites.length });
    vi.advanceTimersByTime(20_000);
    expect([j.c.atual, j.sons.length, j.conferidas.quantas]).toEqual([antes, sons, 0]);
  });
});

describe('o que o leitor de tela fala', () => {
  /** Cada frase nova, na ordem. */
  const ouvir = (j: ReturnType<typeof montar>) => {
    const falas: string[] = [];
    let n = j.c.atual.falado?.n ?? 0;
    j.c.assinar(() => {
      const { falado } = j.c.atual;
      if (falado && falado.n !== n) falas.push(falado.texto);
      n = falado?.n ?? n;
    });
    return falas;
  };

  it('a largada: "Preparar…" uma vez, os números e "Valendo!"; quem volta no meio da corrida não ouve nada', () => {
    const j = montar({ largou: false });
    expect(j.c.atual.falado!.texto).toBe('Preparar…');
    const falas = ouvir(j);
    vi.advanceTimersByTime(LARGADA_MS);
    expect(falas).toEqual(['3', '2', '1', 'Valendo!']);
    expect(montar().c.atual.falado).toBeNull();
  });

  it('o palpite, o acerto com o progresso, a que ficou e a pulada: uma vez cada, assim que a sala responde', () => {
    const j = montar();
    const falas = ouvir(j);
    j.jogar('tempo');
    j.jogar('canto');
    expect(falas.splice(0)).toEqual(['Tentativa 1 de 6, TEMPO. O no lugar. T em outro lugar. E, M e P não estão.', 'Acertou: CANTO, em 2 de 6. 1 de 10.']);
    for (const p of ['tempo', 'navio', 'praia', 'festa', 'bingo', 'livro']) j.jogar(p);
    vi.advanceTimersByTime(3_000);
    expect(falas.splice(0).at(-1)).toBe(`Tentativa 6 de 6, LIVRO. L no lugar. I em outro lugar. V, R e O não estão. ${ESSA_FICOU}`);
    j.jogar('tempo');
    j.c.tecla('pula');
    j.c.tecla('pula');
    j.receber();
    vi.advanceTimersByTime(3_000);
    expect(falas.slice(1)).toEqual([PULOU]);
  });

  it('dos outros, só quem está a uma palavra do fim e quem completou', () => {
    const j = montar({ meta: 2 });
    const falas = ouvir(j);
    j.outra('j3', { ...acertoDe(1, 0), letras: 'tempo' });
    j.outra('j3', { ...acertoDe(1, 0), tentativa: 1 });
    j.outra('j3', acertoDe(1, 1));
    expect(falas).toEqual(['Falta 1 palavra para Caio.', 'Caio acertou 2!']);
  });

  it('o acerto que completa a meta e o fim chegam juntos: as duas frases saem', () => {
    const j = montar({ meta: 1 });
    const falas = ouvir(j);
    j.jogar('canto');
    expect(falas.at(-1)).toBe('Acertou: CANTO, em 1 de 6. 1 de 1. Você acertou!');
  });

  it('a recusa, a queda e a volta; depois do fim, a queda já não importa', () => {
    const j = montar();
    const falas = ouvir(j);
    j.jogar('abcde');
    j.cair();
    j.voltar();
    expect(falas.splice(0)).toEqual([NAO_CONHECO, SEM_INTERNET, INTERNET_VOLTOU]);
    j.outra('j1', { tipo: 'encerrar' });
    j.cair();
    j.voltar();
    expect(falas).toEqual(['Corrida encerrada.']);
  });
});
