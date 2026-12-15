import { describe, expect, it } from 'vitest';
import { AcaoInvalida } from '../../core/sala/contrato';
import { acertos, premios, quemJogaAgora, quemVemDepois, resumoDoSave, sequenciaAtual, timeDaVez, virou } from './consultas';
import {
  jogadorDaVez,
  lerSave,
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
