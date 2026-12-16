import { describe, expect, it } from 'vitest';
import { ACAO_DO_PRAZO, AcaoInvalida, type Jogador } from '../../core/sala/contrato';
import { acertos, premios, quemJogaAgora, quemVemDepois, resumoDoSave, sequenciaAtual, timeDaVez, virou } from './consultas';
import {
  anfitriao,
  jogadorDaVez,
  lerSave,
  motivoParaNaoPassarVez,
  placar,
  regrasDoPapelito as regras,
  turnoAtual,
  type AcaoDoPapelito,
  type EstadoDoPapelito,
  type Time,
} from './regras';

/** Um jogo controlado: relógio manual e "sorteio" que não embaralha (sempre 0,999). */
function jogo() {
  let estado = regras.inicial();
  let agora = 1_000_000;
  const api = {
    get estado() {
      return estado;
    },
    agir(acao: AcaoDoPapelito | Record<string, unknown>) {
      estado = regras.aplicar(estado, regras.lerAcao(acao), { autor: 'local', jogadores: [], agora, aleatorio: () => 0.999 });
      return api;
    },
    passar(ms: number) {
      agora += ms;
      return api;
    },
  };
  return api;
}

function escrever(j: ReturnType<typeof jogo>, nome: string, time: Time, palavras = ['a', 'b', 'c'].map((x) => `${nome}-${x}`)) {
  return j.agir({ tipo: 'escrever', nome, time, palavras });
}

/** 2 times (▲ e ■) com 2 pessoas cada, 3 papelitos por pessoa, pote fechado e rodada 1 aberta. */
function partidaComecada() {
  const j = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
  escrever(j, 'Ana', 'triangulo');
  escrever(j, 'Bia', 'quadrado');
  escrever(j, 'Caio', 'triangulo');
  escrever(j, 'Duda', 'quadrado');
  j.agir({ tipo: 'fecharPote' }).agir({ tipo: 'comecar' }).agir({ tipo: 'entendi' });
  return j;
}

function falha(fn: () => unknown, mensagem?: string) {
  expect(fn).toThrow(AcaoInvalida);
  if (mensagem) expect(fn).toThrow(mensagem);
}

describe('preparação', () => {
  it('nome é obrigatório e único na partida', () => {
    const j = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    falha(() => escrever(j, '   ', 'triangulo'));
    escrever(j, 'Ana', 'triangulo');
    falha(() => escrever(j, ' ana ', 'quadrado'), 'Já tem Ana');
  });

  it('exige a quantidade certa de papelitos, sem vazio, sem repetida na própria lista', () => {
    const j = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    falha(() => j.agir({ tipo: 'escrever', nome: 'Ana', time: 'triangulo', palavras: ['a', 'b'] }), 'Escreva 3');
    falha(() => j.agir({ tipo: 'escrever', nome: 'Ana', time: 'triangulo', palavras: ['a', ' ', 'c'] }), 'em branco');
    falha(() => j.agir({ tipo: 'escrever', nome: 'Ana', time: 'triangulo', palavras: ['Pão', 'pao', 'c'] }), 'duas vezes');
    falha(() => j.agir({ tipo: 'escrever', nome: 'Ana', time: 'triangulo', palavras: ['a', 'b', 'x'.repeat(41)] }), 'até 40');
  });

  it('no modo temático, a quantidade de temas define a de papelitos', () => {
    const j = jogo().agir({ tipo: 'configurar', tempo: 45, porPessoa: 5, modo: 'tematico', temas: ['uma profissão', 'um filme'] });
    falha(() => escrever(j, 'Ana', 'triangulo'), 'Escreva 2');
    j.agir({ tipo: 'escrever', nome: 'Ana', time: 'triangulo', palavras: ['médica', 'Titanic'] });
    expect(j.estado.papelitos).toHaveLength(2);
  });

  it('a configuração não muda depois que alguém escreveu', () => {
    const j = jogo();
    escrever(j.agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] }), 'Ana', 'triangulo');
    falha(() => j.agir({ tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] }));
  });

  it('só fecha o pote com 2 times de pelo menos 2 pessoas (times vazios não contam)', () => {
    const j = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    escrever(j, 'Ana', 'triangulo');
    escrever(j, 'Bia', 'quadrado');
    escrever(j, 'Caio', 'triangulo');
    falha(() => j.agir({ tipo: 'fecharPote' }));
    escrever(j, 'Duda', 'quadrado');
    j.agir({ tipo: 'fecharPote' });
    expect(j.estado.fase.tipo).toBe('roleta');
    expect(j.estado.ordem.sort()).toEqual(['quadrado', 'triangulo']);
  });

  it('palavras repetidas entre pessoas viram um papelito só, com todos os autores', () => {
    const j = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    escrever(j, 'Ana', 'triangulo', ['Cachorro', 'b1', 'c1']);
    escrever(j, 'Bia', 'quadrado', ['cachórro ', 'b2', 'c2']);
    escrever(j, 'Caio', 'triangulo');
    escrever(j, 'Duda', 'quadrado');
    j.agir({ tipo: 'fecharPote' });
    const cachorro = j.estado.papelitos.filter((p) => p.texto.toLowerCase().startsWith('cach'));
    expect(cachorro).toHaveLength(1);
    expect(cachorro[0].autores).toHaveLength(2);
    expect(j.estado.papelitos).toHaveLength(11);
  });
});

describe('turno', () => {
  it('acertou soma ponto e tira a palavra da fila', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' });
    const primeira = j.estado.pote[0];
    j.agir({ tipo: 'acertou' });
    expect(j.estado.pote).not.toContain(primeira);
    expect(placar(j.estado)[turnoAtual(j.estado)!.time]).toBe(1);
  });

  it('pular manda para o fim da fila; voltar traz de volta a anterior e a da tela vai para a fila', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' });
    const [a, b] = j.estado.pote;
    j.agir({ tipo: 'pular' });
    expect(j.estado.pote[0]).toBe(b);
    expect(j.estado.pote.at(-1)).toBe(a);
    j.agir({ tipo: 'voltar' });
    expect(j.estado.pote.slice(0, 2)).toEqual([a, b]);
    expect(turnoAtual(j.estado)!.lances).toHaveLength(0); // o pulo foi desfeito
    falha(() => j.agir({ tipo: 'voltar' }), 'Não há pulo');
  });

  it('voltar só vale logo depois de um pulo (um acerto no meio apaga)', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'pular' }).agir({ tipo: 'acertou' });
    falha(() => j.agir({ tipo: 'voltar' }));
  });

  it('tempo esgotado só depois do fim; a palavra da tela volta ao pote', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' });
    const restantes = [...j.estado.pote];
    falha(() => j.agir({ tipo: 'tempoEsgotado' }), 'ainda não acabou');
    j.passar(60_000).agir({ tipo: 'tempoEsgotado' });
    expect(j.estado.fase).toEqual({ tipo: 'resumo', esvaziou: false });
    expect([...j.estado.pote].sort()).toEqual(restantes.sort());
  });

  it('pausar guarda o tempo restante e o mesmo jogador continua', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' });
    const quem = turnoAtual(j.estado)!.jogador;
    j.passar(20_000).agir({ tipo: 'pausar' });
    expect(j.estado.fase).toEqual({ tipo: 'chamada', retomar: { restanteMs: 40_000 } });
    expect(quemJogaAgora(j.estado).id).toBe(quem);
    j.passar(999_999).agir({ tipo: 'comecarTurno' });
    expect(j.estado.turnos).toHaveLength(1);
    j.passar(39_000);
    falha(() => j.agir({ tipo: 'tempoEsgotado' }));
    j.passar(1_000).agir({ tipo: 'tempoEsgotado' });
    expect(j.estado.fase.tipo).toBe('resumo');
  });

  it('esvaziar o pote acaba a rodada no meio do turno', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' });
    while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
    expect(j.estado.fase).toEqual({ tipo: 'resumo', esvaziou: true });
    j.agir({ tipo: 'seguir' });
    expect(j.estado.fase.tipo).toBe('fimDeRodada');
  });

  it('sequência atual conta acertos seguidos e zera no pulo', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' }).agir({ tipo: 'acertou' });
    expect(sequenciaAtual(turnoAtual(j.estado))).toBe(2);
    j.agir({ tipo: 'pular' });
    expect(sequenciaAtual(turnoAtual(j.estado))).toBe(0);
  });
});

describe('desmarcar', () => {
  it('tira o ponto e devolve a palavra ao pote; remarcar tira de novo', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' });
    const certo = acertos(turnoAtual(j.estado)!)[0];
    j.passar(60_000).agir({ tipo: 'tempoEsgotado' }).agir({ tipo: 'desmarcar', papelito: certo });
    expect(j.estado.pote).toContain(certo);
    expect(placar(j.estado)[turnoAtual(j.estado)!.time]).toBe(0);
    j.agir({ tipo: 'desmarcar', papelito: certo });
    expect(j.estado.pote).not.toContain(certo);
    expect(placar(j.estado)[turnoAtual(j.estado)!.time]).toBe(1);
  });

  it('desmarcar a última palavra da rodada faz a rodada continuar', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' });
    while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
    const ultima = acertos(turnoAtual(j.estado)!).at(-1)!;
    const timeQueJogou = turnoAtual(j.estado)!.time;
    j.agir({ tipo: 'desmarcar', papelito: ultima }).agir({ tipo: 'seguir' });
    expect(j.estado.fase.tipo).toBe('chamada');
    expect(timeDaVez(j.estado)).not.toBe(timeQueJogou);
  });
});

describe('ordem e rotação justa', () => {
  it('os times se alternam turno a turno', () => {
    const j = partidaComecada();
    const primeiro = timeDaVez(j.estado);
    j.agir({ tipo: 'comecarTurno' }).passar(60_000).agir({ tipo: 'tempoEsgotado' }).agir({ tipo: 'seguir' });
    expect(timeDaVez(j.estado)).not.toBe(primeiro);
  });

  it('dentro do time, joga quem jogou menos; empate: quem está há mais tempo sem jogar', () => {
    const j = partidaComecada();
    const vistos: string[] = [];
    for (let i = 0; i < 4; i++) {
      vistos.push(quemJogaAgora(j.estado).nome);
      j.agir({ tipo: 'comecarTurno' }).passar(60_000).agir({ tipo: 'tempoEsgotado' }).agir({ tipo: 'seguir' });
    }
    // 2 times × 2 pessoas: em 4 turnos, cada um jogou uma vez.
    expect(new Set(vistos).size).toBe(4);
    expect(quemJogaAgora(j.estado).nome).toBe(vistos[0]);
  });

  it('"Depois:" mostra o próximo time e quem dele vai jogar', () => {
    const j = partidaComecada();
    const depois = quemVemDepois(j.estado);
    j.agir({ tipo: 'comecarTurno' }).passar(60_000).agir({ tipo: 'tempoEsgotado' }).agir({ tipo: 'seguir' });
    expect(quemJogaAgora(j.estado).id).toBe(depois.id);
  });

  it('cada rodada é aberta pelo time seguinte a quem abriu a anterior', () => {
    const j = partidaComecada();
    const abriu1 = timeDaVez(j.estado);
    j.agir({ tipo: 'comecarTurno' });
    while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
    j.agir({ tipo: 'seguir' }).agir({ tipo: 'proximaRodada' });
    expect(j.estado.rodada).toBe(2);
    expect(j.estado.pote).toHaveLength(12);
    expect(timeDaVez(j.estado)).not.toBe(abriu1);
  });

  it('jogadorDaVez: quem nunca jogou vem antes, na ordem de entrada', () => {
    const j = partidaComecada();
    expect(jogadorDaVez(j.estado, 'triangulo').nome).toBe('Ana');
  });
});

/** Joga uma rodada inteira: o time da vez acerta tudo no primeiro turno. */
function rodadaInteira(j: ReturnType<typeof jogo>) {
  j.agir({ tipo: 'entendi' }).agir({ tipo: 'comecarTurno' });
  while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
  j.agir({ tipo: 'seguir' }).agir({ tipo: 'proximaRodada' });
}

describe('fim de partida', () => {
  it('depois de 4 rodadas, vence quem tem mais pontos', () => {
    const j = partidaComecada();
    j.agir({ tipo: 'comecarTurno' });
    while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
    j.agir({ tipo: 'seguir' }).agir({ tipo: 'proximaRodada' });
    for (let r = 2; r <= 4; r++) rodadaInteira(j);
    // Rodadas 1 e 3 de um time, 2 e 4 do outro: 24 × 24 → empate.
    expect(j.estado.fase).toMatchObject({ tipo: 'empate' });
  });

  it('empate: rodada extra só com os empatados, ou aceitar e dividir o título', () => {
    const j = partidaComecada();
    j.agir({ tipo: 'comecarTurno' });
    while (j.estado.fase.tipo === 'turno') j.agir({ tipo: 'acertou' });
    j.agir({ tipo: 'seguir' }).agir({ tipo: 'proximaRodada' });
    for (let r = 2; r <= 4; r++) rodadaInteira(j);

    const aceitar = structuredClone(j.estado);
    expect(regras.aplicar(aceitar, { tipo: 'empate', escolha: 'aceitar' }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random }).fase).toMatchObject({
      tipo: 'vitoria',
      campeoes: expect.arrayContaining(['triangulo', 'quadrado']),
    });

    j.agir({ tipo: 'empate', escolha: 'extra', formato: 3 }).agir({ tipo: 'comecar' });
    expect(j.estado.rodada).toBe(5);
    expect(j.estado.extra?.formato).toBe(3);
    rodadaInteira(j);
    expect(j.estado.fase).toMatchObject({ tipo: 'vitoria' });
    if (j.estado.fase.tipo === 'vitoria') expect(j.estado.fase.campeoes).toHaveLength(1);
  });

  it('revanche mantém os jogadores; quem não escreve de novo fica de fora', () => {
    const j = partidaComecada();
    const fim: EstadoDoPapelito = { ...j.estado, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } };
    let estado = regras.aplicar(fim, { tipo: 'revanche' }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random });
    expect(estado.fase.tipo).toBe('preparando');
    expect(estado.jogadores).toHaveLength(4);
    expect(estado.papelitos).toHaveLength(0);
    const ana = estado.jogadores.find((p) => p.nome === 'Ana')!;
    estado = regras.aplicar(estado, { tipo: 'escrever', nome: '', time: 'estrela', palavras: ['x', 'y', 'z'], jogador: ana.id }, { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random });
    expect(estado.jogadores.find((p) => p.id === ana.id)!.time).toBe('triangulo'); // time de antes
  });

  it('quem entra numa revanche nunca repete o papel (cor) de quem já está', () => {
    const ctx = { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random };
    const vencer = (e: EstadoDoPapelito): EstadoDoPapelito => ({ ...e, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } });
    const escreverDeNovo = (e: EstadoDoPapelito, nome: string) => {
      const p = e.jogadores.find((x) => x.nome === nome)!;
      return regras.aplicar(e, { tipo: 'escrever', nome: '', time: p.time, palavras: [`${nome}-x`, `${nome}-y`, `${nome}-z`], jogador: p.id }, ctx);
    };
    // Revanche 1: a Ana (papel 0) vai embora; os outros escrevem e o pote fecha.
    let estado = regras.aplicar(vencer(partidaComecada().estado), { tipo: 'revanche' }, ctx);
    for (const nome of ['Bia', 'Caio', 'Duda']) estado = escreverDeNovo(estado, nome);
    estado = regras.aplicar(estado, { tipo: 'escrever', nome: 'Edu', time: 'triangulo', palavras: ['e1', 'e2', 'e3'] }, ctx);
    estado = regras.aplicar(estado, { tipo: 'fecharPote' }, ctx);
    // Revanche 2: entra a Gabi, que antes receberia o papel de alguém.
    estado = regras.aplicar(vencer(estado), { tipo: 'revanche' }, ctx);
    estado = regras.aplicar(estado, { tipo: 'escrever', nome: 'Gabi', time: 'quadrado', palavras: ['g1', 'g2', 'g3'] }, ctx);
    const papeis = estado.jogadores.map((p) => p.papel);
    expect(new Set(papeis).size).toBe(papeis.length);
  });
});

describe('consultas', () => {
  it('VIROU! só quando outro time liderava e o time da vez passa à frente', () => {
    // Turno 1: sai do 0 × 0 (não é virada).
    let j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' }).passar(60_000).agir({ tipo: 'tempoEsgotado' });
    expect(virou(j.estado)).toBe(false);
    // Turno 2: o outro time faz 2 e passa à frente (virada).
    j = j.agir({ tipo: 'seguir' }).agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' }).agir({ tipo: 'acertou' }).passar(60_000).agir({ tipo: 'tempoEsgotado' });
    expect(virou(j.estado)).toBe(true);
  });

  it('prêmios saem do histórico', () => {
    const j = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'acertou' }).agir({ tipo: 'acertou' }).agir({ tipo: 'acertou' });
    expect(premios(j.estado).map((p) => p.titulo)).toEqual(expect.arrayContaining(['Turno relâmpago', 'Maior sequência']));
  });

  it('resumo do save e leitura do save', () => {
    const j = partidaComecada();
    expect(resumoDoSave(j.estado)).toMatch(/^Papelito · Rodada 1 · /);
    expect(lerSave(JSON.parse(JSON.stringify(j.estado)))).not.toBeNull();
    expect(lerSave({ ...j.estado, v: 99 })).toBeNull();
    expect(lerSave('lixo')).toBeNull();
  });

  it('ações malformadas são recusadas', () => {
    expect(() => regras.lerAcao({ tipo: 'configurar', tempo: 90, porPessoa: 5, modo: 'normal' })).toThrow(AcaoInvalida);
    expect(() => regras.lerAcao({ tipo: 'nada' })).toThrow(AcaoInvalida);
    expect(() => regras.lerAcao(null)).toThrow(AcaoInvalida);
  });
});

/* ------------------------------------------------------------------ Online (Fase 3) */

const NOMES = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Hugo'];

/** Uma sala online: jogadores j1..jn (todos presentes, j1 é o criador), relógio manual. */
function sala(n: number, aleatorio: () => number = () => 0.999) {
  const jogadores: Jogador[] = NOMES.slice(0, n).map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));
  let estado = regras.inicial();
  let agora = 1_000_000;
  const api = {
    jogadores,
    get estado() {
      return estado;
    },
    get agora() {
      return agora;
    },
    agir(autor: string, acao: AcaoDoPapelito | Record<string, unknown>) {
      estado = regras.aplicar(estado, regras.lerAcao(acao), { autor, jogadores, agora, aleatorio });
      return api;
    },
    /** Põe a partida num estado qualquer (ex.: a vitória, para testar a revanche). */
    forcar(novo: EstadoDoPapelito) {
      estado = novo;
      return api;
    },
    passar(ms: number) {
      agora += ms;
      return api;
    },
    ver(para: string) {
      return regras.visao(estado, para, jogadores);
    },
    presenca(id: string, conectado: boolean) {
      jogadores.find((j) => j.id === id)!.conectado = conectado;
      return api;
    },
  };
  return api;
}

const palavrasDe = (i: number) => [1, 2, 3].map((k) => `Palavra ${i}.${k}`);

/**
 * `times[i]` é o time de j(i+1); cada um escreve 3 papelitos e o anfitrião fecha o pote.
 * `assistem`: gente a mais na sala que não escreve. Sem embaralhar, a ordem é ■ antes de ▲.
 */
function partidaOnline(times: Time[], assistem = 0, aleatorio?: () => number) {
  const g = sala(times.length + assistem, aleatorio);
  g.agir('j1', { tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
  times.forEach((time, i) => g.agir(`j${i + 1}`, { tipo: 'escrever', nome: '', time, palavras: palavrasDe(i + 1) }));
  return g.agir('j1', { tipo: 'fecharPote' }).agir('j2', { tipo: 'comecar' }).agir('j2', { tipo: 'entendi' });
}

/** ▲ j1 j3 · ■ j2 j4 (j2 dá a primeira dica). */
const QUATRO: Time[] = ['triangulo', 'quadrado', 'triangulo', 'quadrado'];
/** ▲ j1 j3 j5 · ■ j2 j4 j6. */
const SEIS: Time[] = ['triangulo', 'quadrado', 'triangulo', 'quadrado', 'triangulo', 'quadrado'];

const fimDeTurno = (g: ReturnType<typeof sala>) => {
  const fase = g.estado.fase;
  if (fase.tipo !== 'turno') throw new Error('Não está no turno.');
  return g.passar(fase.fimEm - g.agora);
};

describe('online: quem pode o quê', () => {
  it('só o anfitrião configura, fecha o pote e chama a revanche', () => {
    const g = sala(4);
    falha(() => g.agir('j2', { tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] }), 'anfitrião');
    g.agir('j1', { tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] });
    QUATRO.forEach((time, i) => g.agir(`j${i + 1}`, { tipo: 'escrever', nome: '', time, palavras: palavrasDe(i + 1) }));
    falha(() => g.agir('j2', { tipo: 'fecharPote' }), 'anfitrião');
    g.agir('j1', { tipo: 'fecharPote' });
    g.forcar({ ...g.estado, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } });
    falha(() => g.agir('j3', { tipo: 'revanche' }), 'anfitrião');
    g.agir('j1', { tipo: 'revanche' });
    expect(g.estado.fase.tipo).toBe('preparando');
  });

  it('anfitrião que sai passa a vez ao próximo presente', () => {
    const g = sala(4);
    expect(g.ver('j3').anfitriao).toBe('j1');
    g.presenca('j1', false);
    expect(g.ver('j3').anfitriao).toBe('j2');
    falha(() => g.agir('j1', { tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] }), 'anfitrião');
    g.agir('j2', { tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] });
    for (const j of g.jogadores) j.conectado = false;
    expect(anfitriao(g.jogadores)).toBe('j1');
    expect(anfitriao([])).toBeNull();
  });

  it('escrever: o nome vem da sala, o time da ação; na revanche, mesmo id e time', () => {
    const g = sala(4);
    g.agir('j1', { tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    g.agir('j2', { tipo: 'escrever', nome: 'Zé', time: 'estrela', palavras: palavrasDe(2) });
    expect(g.estado.jogadores).toEqual([{ id: 'j2', nome: 'Bia', time: 'estrela', papel: 0 }]);
    expect(g.estado.papelitos.every((p) => p.autores[0] === 'j2')).toBe(true);
    falha(() => g.agir('j2', { tipo: 'escrever', nome: '', time: 'estrela', palavras: ['x', 'y', 'z'] }), 'já escreveu');
    falha(() => g.agir('j9', { tipo: 'escrever', nome: 'Intruso', time: 'estrela', palavras: ['x', 'y', 'z'] }), 'não encontrado');
    falha(() => g.agir('sala', { tipo: 'escrever', nome: '', time: 'estrela', palavras: ['x', 'y', 'z'] }));
    // Online o nome nem precisa vir na ação.
    g.agir('j3', { tipo: 'escrever', time: 'circulo', palavras: palavrasDe(3) });
    expect(g.estado.jogadores.at(-1)).toMatchObject({ id: 'j3', nome: 'Caio', time: 'circulo' });
    // No modo um celular, sem nome continua recusado.
    const local = jogo().agir({ tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    falha(() => local.agir({ tipo: 'escrever', time: 'circulo', palavras: palavrasDe(1) }), 'Escreva seu nome');

    const r = partidaOnline(QUATRO);
    r.forcar({ ...r.estado, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } }).agir('j1', { tipo: 'revanche' });
    r.agir('j1', { tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    r.agir('j1', { tipo: 'escrever', nome: 'Outro', time: 'estrela', palavras: ['x', 'y', 'z'] });
    expect(r.estado.jogadores.find((j) => j.id === 'j1')).toMatchObject({ nome: 'Ana', time: 'triangulo' });
    expect(r.estado.jogadores).toHaveLength(4);
  });

  it('ninguém joga no pote antes de o anfitrião configurar (nem na revanche)', () => {
    const g = sala(4);
    falha(() => g.agir('j2', { tipo: 'escrever', nome: '', time: 'quadrado', palavras: palavrasDe(2) }), 'configurar a partida');
    expect(g.ver('j2').configurada).toBe(false);
    g.agir('j1', { tipo: 'configurar', tempo: 30, porPessoa: 3, modo: 'normal', temas: [] });
    g.agir('j2', { tipo: 'escrever', nome: '', time: 'quadrado', palavras: palavrasDe(2) });
    expect(g.ver('j2').configurada).toBe(true);

    const r = partidaOnline(QUATRO);
    r.forcar({ ...r.estado, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } }).agir('j1', { tipo: 'revanche' });
    falha(() => r.agir('j2', { tipo: 'escrever', nome: '', time: 'quadrado', palavras: palavrasDe(2) }), 'configurar a partida');

    // Sala ou save de antes (sem o campo): conta como configurada.
    const antiga = sala(4);
    antiga.forcar({ ...antiga.estado, configurada: undefined, config: { tempo: 60, porPessoa: 3, modo: 'normal', temas: [] } });
    antiga.agir('j2', { tipo: 'escrever', nome: '', time: 'quadrado', palavras: palavrasDe(2) });
    // Modo um celular: não muda nada (a revanche local não pede a configuração de novo).
    const ctx = { autor: 'local', jogadores: [], agora: 0, aleatorio: Math.random };
    const fim: EstadoDoPapelito = { ...partidaComecada().estado, fase: { tipo: 'vitoria', campeoes: ['triangulo'] } };
    const depois = regras.aplicar(regras.aplicar(fim, { tipo: 'revanche' }, ctx), { tipo: 'escrever', nome: 'Zé', time: 'triangulo', palavras: ['a', 'b', 'c'] }, ctx);
    expect(depois.escreveram).toHaveLength(1);
  });

  it('quem não escreveu antes de fechar o pote só assiste', () => {
    const g = partidaOnline(QUATRO, 1); // j5 está na sala
    falha(() => g.agir('j5', { tipo: 'escrever', nome: '', time: 'quadrado', palavras: palavrasDe(5) }), 'não vale agora');
    g.agir('j2', { tipo: 'comecarTurno' });
    falha(() => g.agir('j5', { tipo: 'pausar' }), 'assistindo');
    fimDeTurno(g).agir('j2', { tipo: 'tempoEsgotado' });
    falha(() => g.agir('j5', { tipo: 'seguir' }), 'assistindo');
    expect(g.ver('j5').eu).toBe('j5');
  });

  it('no turno, só quem dá a dica age; qualquer participante pausa; desmarcar só quem deu a dica', () => {
    const g = partidaOnline(QUATRO);
    expect(quemJogaAgora(g.estado).id).toBe('j2');
    falha(() => g.agir('j4', { tipo: 'comecarTurno' }), 'Só quem dá a dica');
    g.agir('j2', { tipo: 'comecarTurno' });
    falha(() => g.agir('j4', { tipo: 'acertou' }), 'Só quem dá a dica');
    falha(() => g.agir('j1', { tipo: 'pular' }), 'Só quem dá a dica');
    falha(() => g.agir('j3', { tipo: 'voltar' }), 'Só quem dá a dica');
    falha(() => g.agir('sala', { tipo: 'acertou' }), 'assistindo');

    g.agir('j1', { tipo: 'pausar' });
    expect(g.estado.fase).toMatchObject({ tipo: 'chamada', retomar: {} });
    falha(() => g.agir('j1', { tipo: 'comecarTurno' }), 'Só quem dá a dica');
    g.agir('j2', { tipo: 'comecarTurno' }).agir('j2', { tipo: 'acertou' });

    fimDeTurno(g);
    falha(() => g.agir('j4', { tipo: 'tempoEsgotado' }), 'Só quem dá a dica');
    g.agir('j2', { tipo: 'tempoEsgotado' });
    const certo = acertos(turnoAtual(g.estado)!)[0];
    falha(() => g.agir('j4', { tipo: 'desmarcar', papelito: certo }), 'Só quem deu a dica');
    g.agir('j2', { tipo: 'desmarcar', papelito: certo }).agir('j3', { tipo: 'seguir' });
    expect(g.estado.fase.tipo).toBe('chamada');
  });
});

describe('online: ações com o id da palavra', () => {
  it('toque atrasado (a palavra já trocou) é recusado', () => {
    const g = partidaOnline(QUATRO).agir('j2', { tipo: 'comecarTurno' });
    const [a, b] = g.estado.pote;
    g.agir('j2', { tipo: 'acertou', papelito: a });
    falha(() => g.agir('j2', { tipo: 'acertou', papelito: a }), 'Essa palavra já passou.');
    falha(() => g.agir('j2', { tipo: 'pular', papelito: a }), 'Essa palavra já passou.');
    g.agir('j2', { tipo: 'pular', papelito: b });
    falha(() => g.agir('j2', { tipo: 'voltar', papelito: 'p999' }), 'Essa palavra já passou.');
    g.agir('j2', { tipo: 'voltar', papelito: b });
    expect(g.estado.pote[0]).toBe(b);
    falha(() => g.agir('j2', { tipo: 'voltar', papelito: b }), 'Essa palavra já passou.');
    expect(placar(g.estado).quadrado).toBe(1);
    expect(() => regras.lerAcao({ tipo: 'acertou', papelito: 3 })).toThrow(AcaoInvalida);
  });
});

describe('online: prazo da sala', () => {
  it('a sala encerra o turno no fimEm + tolerância; antes, ou com outro autor, é recusado', () => {
    const g = partidaOnline(QUATRO);
    expect(regras.prazo!(g.estado)).toBeNull();
    g.agir('j2', { tipo: 'comecarTurno' });
    const fase = g.estado.fase;
    if (fase.tipo !== 'turno') throw new Error('Esperava o turno.');
    expect(regras.prazo!(g.estado)).toBe(fase.fimEm + 300);

    falha(() => g.agir('sala', ACAO_DO_PRAZO), 'ainda não acabou');
    g.passar(60_000);
    falha(() => g.agir('sala', ACAO_DO_PRAZO), 'ainda não acabou');
    g.passar(300);
    falha(() => g.agir('j2', ACAO_DO_PRAZO), 'Só a sala');
    falha(() => g.agir('local', ACAO_DO_PRAZO), 'Só a sala');
    g.agir('sala', ACAO_DO_PRAZO);
    expect(g.estado.fase).toEqual({ tipo: 'resumo', esvaziou: false });
    expect(regras.prazo!(g.estado)).toBeNull();
    falha(() => g.agir('sala', ACAO_DO_PRAZO), 'não vale agora');
  });

  it('turno pausado não tem prazo; o alarme antigo não encerra o turno retomado', () => {
    const g = partidaOnline(QUATRO).agir('j2', { tipo: 'comecarTurno' });
    const antigo = regras.prazo!(g.estado)!;
    g.passar(30_000).agir('j4', { tipo: 'pausar' });
    expect(regras.prazo!(g.estado)).toBeNull();
    g.passar(10_000).agir('j2', { tipo: 'comecarTurno' });
    expect(regras.prazo!(g.estado)).toBe(antigo + 10_000);
    g.passar(antigo - g.agora); // o alarme armado antes da pausa toca atrasado
    falha(() => g.agir('sala', ACAO_DO_PRAZO), 'ainda não acabou');
    expect(g.estado.fase.tipo).toBe('turno');
  });
});

describe('online: ausente', () => {
  it('passar a vez: vai para o próximo do mesmo time, e o passado é o primeiro da próxima vez', () => {
    const g = partidaOnline(SEIS);
    expect(quemJogaAgora(g.estado).id).toBe('j2');
    g.presenca('j2', false).agir('j1', { tipo: 'passarVez', jogador: 'j2' });
    expect(quemJogaAgora(g.estado).id).toBe('j4');
    g.presenca('j2', true); // voltou antes de alguém começar: continua com quem está
    expect(quemJogaAgora(g.estado).id).toBe('j4');
    falha(() => g.agir('j2', { tipo: 'comecarTurno' }), 'Só quem dá a dica');
    g.agir('j4', { tipo: 'comecarTurno' });
    expect(turnoAtual(g.estado)!.jogador).toBe('j4');

    fimDeTurno(g).agir('j4', { tipo: 'tempoEsgotado' }).agir('j1', { tipo: 'seguir' });
    expect(quemJogaAgora(g.estado).id).toBe('j1');
    g.agir('j1', { tipo: 'comecarTurno' });
    fimDeTurno(g).agir('j1', { tipo: 'tempoEsgotado' }).agir('j1', { tipo: 'seguir' });
    expect(quemJogaAgora(g.estado).id).toBe('j2');
  });

  it('toque duplo (ou dois celulares juntos) no Passar a vez não passa duas pessoas', () => {
    // ■ j2 j4 j6 j7: j2 e j4 caíram; o segundo "passar j2" chega quando a vez já é do j4.
    const g = partidaOnline([...SEIS, 'quadrado']).presenca('j2', false).presenca('j4', false);
    g.agir('j1', { tipo: 'passarVez', jogador: 'j2' });
    expect(quemJogaAgora(g.estado).id).toBe('j4');
    falha(() => g.agir('j3', { tipo: 'passarVez', jogador: 'j2' }), 'A vez já mudou');
    expect(quemJogaAgora(g.estado).id).toBe('j4');
  });

  it('turno pausado: o próximo do time continua o mesmo turno', () => {
    const g = partidaOnline(SEIS).agir('j2', { tipo: 'comecarTurno' }).agir('j2', { tipo: 'pausar' });
    g.presenca('j2', false).agir('j3', { tipo: 'passarVez', jogador: 'j2' });
    expect(g.estado.fase).toMatchObject({ tipo: 'chamada', retomar: {} });
    expect(quemJogaAgora(g.estado).id).toBe('j4');
    g.agir('j4', { tipo: 'comecarTurno' });
    expect(g.estado.turnos).toHaveLength(1);
    expect(turnoAtual(g.estado)!.jogador).toBe('j4');
  });

  it('turno pausado passado adiante: o pote é reembaralhado (quem saiu viu a ordem e vai adivinhar)', () => {
    let sorteio = 0.999; // 0.999 não mexe na ordem; 0 mexe
    const g = partidaOnline(SEIS, 0, () => sorteio).agir('j2', { tipo: 'comecarTurno' }).agir('j2', { tipo: 'pausar' });
    const antes = [...g.estado.pote];
    sorteio = 0;
    g.presenca('j2', false).agir('j3', { tipo: 'passarVez', jogador: 'j2' });
    expect(g.estado.pote).not.toEqual(antes);
    expect([...g.estado.pote].sort()).toEqual([...antes].sort());
  });

  it('recusas: quem tem a vez está presente, mínimo de 4, time ficaria com 1, quem só assiste, fora da chamada', () => {
    const seis = partidaOnline(SEIS, 1);
    falha(() => seis.agir('j1', { tipo: 'passarVez', jogador: 'j2' }), 'está na sala');
    seis.presenca('j2', false);
    falha(() => seis.agir('j7', { tipo: 'passarVez', jogador: 'j2' }), 'assistindo');

    const quatro = partidaOnline(QUATRO).presenca('j2', false);
    falha(() => quatro.agir('j1', { tipo: 'passarVez', jogador: 'j2' }), 'Com 4');

    // ■ j2 j4 j5: sem j2 e sem j4, o time ficaria só com j5.
    const cinco = partidaOnline(['triangulo', 'quadrado', 'triangulo', 'quadrado', 'quadrado']).presenca('j2', false).presenca('j4', false);
    falha(() => cinco.agir('j1', { tipo: 'passarVez', jogador: 'j2' }), 'menos de 2');
    cinco.presenca('j4', true).agir('j1', { tipo: 'passarVez', jogador: 'j2' });
    expect(quemJogaAgora(cinco.estado).id).toBe('j4');
    cinco.agir('j4', { tipo: 'comecarTurno' });
    falha(() => cinco.agir('j1', { tipo: 'passarVez', jogador: 'j2' }), 'não vale agora');

    // Um celular só: não existe ausente.
    falha(() => partidaComecada().agir({ tipo: 'passarVez', jogador: 'j2' }));
  });

  it('motivoParaNaoPassarVez (para a tela) diz o mesmo que a ação, também pela visão', () => {
    const seis = partidaOnline(SEIS);
    expect(motivoParaNaoPassarVez(seis.estado, seis.jogadores)).toBe('Quem tem a vez está na sala.');
    seis.presenca('j2', false);
    expect(motivoParaNaoPassarVez(seis.estado, seis.jogadores)).toBeNull();
    expect(motivoParaNaoPassarVez(seis.ver('j1'), seis.jogadores)).toBeNull();
    expect(motivoParaNaoPassarVez(seis.ver('j7'), seis.jogadores)).toBeNull();

    const quatro = partidaOnline(QUATRO).presenca('j2', false);
    expect(motivoParaNaoPassarVez(quatro.ver('j1'), quatro.jogadores)).toContain('Com 4');

    const cinco = partidaOnline(['triangulo', 'quadrado', 'triangulo', 'quadrado', 'quadrado']).presenca('j2', false).presenca('j4', false);
    expect(motivoParaNaoPassarVez(cinco.ver('j3'), cinco.jogadores)).toContain('menos de 2');
    cinco.presenca('j4', true);
    expect(motivoParaNaoPassarVez(cinco.ver('j3'), cinco.jogadores)).toBeNull();
    cinco.agir('j1', { tipo: 'passarVez', jogador: 'j2' }).agir('j4', { tipo: 'comecarTurno' });
    expect(motivoParaNaoPassarVez(cinco.ver('j3'), cinco.jogadores)).toBe('Isso não vale agora.');
  });
});

describe('visão', () => {
  it('no modo um celular, vê tudo', () => {
    const estado = partidaComecada().agir({ tipo: 'comecarTurno' }).agir({ tipo: 'pular' }).estado;
    expect(regras.visao(estado, 'local', [])).toEqual({ ...estado, eu: 'local', anfitriao: null });
  });

  it('online: ninguém vê palavra que não deveria, numa partida inteira', () => {
    let semente = 7;
    const aleatorio = () => (semente = (semente * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const times: Time[] = ['triangulo', 'quadrado', 'circulo', 'triangulo', 'quadrado', 'circulo'];
    const participantes = times.map((_, i) => `j${i + 1}`);
    const g = sala(7, aleatorio); // j7 só assiste
    const texto = (id: string) => g.estado.papelitos.find((p) => p.id === id)!.texto;
    const aspas = (x: string) => JSON.stringify(x);
    let comPulada = 0;

    function conferir() {
      const e = g.estado;
      const dica = e.fase.tipo === 'turno' ? turnoAtual(e)!.jogador : null;
      for (const { id } of g.jogadores) {
        const v = g.ver(id);
        const json = JSON.stringify(v);
        expect(v.eu).toBe(id);
        if (e.fase.tipo === 'preparando') {
          // Só as próprias palavras.
          for (const p of e.papelitos) expect(json.includes(aspas(p.texto))).toBe(p.autores.includes(id));
          continue;
        }
        if (id === dica) {
          expect(v.pote).toEqual(e.pote);
          expect(json).toContain(aspas(texto(e.pote[0])));
          continue;
        }
        // Nunca a ordem do pote, a pulada ou os pulos do turno em andamento.
        expect(v.pote).toHaveLength(e.pote.length);
        expect(v.pote.every((x) => x.startsWith('?'))).toBe(true);
        if (v.fase.tipo === 'turno') expect(v.fase.pulado).toBeNull();
        if (e.fase.tipo === 'turno' || (e.fase.tipo === 'chamada' && e.fase.retomar)) {
          const lances = JSON.stringify(turnoAtual(v)!.lances);
          for (const x of e.pote) expect(lances).not.toContain(aspas(x));
        }
        // Rodada 1: o texto de nada que está no pote (a desmarcada aparece só no resumo dela).
        if (e.rodada === 1 && e.fase.tipo !== 'resumo') for (const x of e.pote) expect(json).not.toContain(aspas(texto(x)));
        // A visão não pode depender da ordem do pote: com outra ordem (e outra pulada), tem de ser igual.
        const pote = [...e.pote.slice(1), ...e.pote.slice(0, 1)];
        const fase = e.fase.tipo === 'turno' && e.pote.length > 1 ? { ...e.fase, pulado: pote.at(-1)! } : e.fase;
        expect(regras.visao({ ...e, pote, fase }, id, g.jogadores)).toEqual(v);
        if (e.fase.tipo === 'turno' && e.fase.pulado) {
          comPulada++;
          if (e.rodada === 1) expect(json).not.toContain(aspas(texto(e.fase.pulado)));
        }
      }
    }

    g.agir('j1', { tipo: 'configurar', tempo: 60, porPessoa: 3, modo: 'normal', temas: [] });
    conferir();
    times.forEach((time, i) => {
      g.agir(`j${i + 1}`, { tipo: 'escrever', nome: '', time, palavras: palavrasDe(i + 1) });
      conferir();
    });
    g.agir('j1', { tipo: 'fecharPote' });
    conferir();

    const roteiro = ['pular', 'voltar', 'acertou', 'pular', 'pular', 'acertou', 'pausar', 'acertou', 'pular', 'acertou', 'fim'];
    const outro = (id: string) => participantes.find((p) => p !== id)!;
    let passo = 0;
    for (let i = 0; i < 3000 && g.estado.fase.tipo !== 'vitoria'; i++) {
      const e = g.estado;
      switch (e.fase.tipo) {
        case 'roleta':
          g.agir('j3', { tipo: 'comecar' });
          break;
        case 'abertura':
          g.agir('j4', { tipo: 'entendi' });
          break;
        case 'chamada':
          if (!e.fase.retomar) passo = 0;
          g.agir(quemJogaAgora(e).id, { tipo: 'comecarTurno' });
          break;
        case 'turno': {
          const dica = turnoAtual(e)!.jogador;
          const v = g.ver(dica); // a tela de quem dá a dica manda os ids que vê
          const acao = roteiro[passo++ % roteiro.length];
          if (acao === 'pausar') g.agir(outro(dica), { tipo: 'pausar' });
          else if (acao === 'voltar' && v.fase.tipo === 'turno' && v.fase.pulado) g.agir(dica, { tipo: 'voltar', papelito: v.fase.pulado });
          else if (acao === 'pular') g.agir(dica, { tipo: 'pular', papelito: v.pote[0] });
          else if (acao === 'fim' && e.turnos.length % 2 === 1) g.passar(e.fase.fimEm + 300 - g.agora).agir('sala', ACAO_DO_PRAZO);
          else if (acao === 'fim') g.passar(e.fase.fimEm - g.agora).agir(dica, { tipo: 'tempoEsgotado' });
          else g.agir(dica, { tipo: 'acertou', papelito: v.pote[0] });
          break;
        }
        case 'resumo': {
          const turno = turnoAtual(e)!;
          const certo = acertos(turno)[0];
          if (certo && e.turnos.length % 3 === 0 && !turno.lances.some((l) => l.resultado === 'desmarcado')) {
            g.agir(turno.jogador, { tipo: 'desmarcar', papelito: certo });
          } else g.agir(outro(turno.jogador), { tipo: 'seguir' });
          break;
        }
        case 'fimDeRodada':
          g.agir('j5', { tipo: 'proximaRodada' });
          break;
        case 'empate':
          g.agir('j6', { tipo: 'empate', escolha: 'aceitar' });
          break;
      }
      conferir();
    }
    expect(g.estado.fase.tipo).toBe('vitoria');
    expect(g.estado.rodada).toBe(4);
    expect(comPulada).toBeGreaterThan(0);
  });
});
