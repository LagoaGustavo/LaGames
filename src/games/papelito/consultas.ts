/**
 * Consultas puras sobre o estado do Papelito: o que as telas mostram e que se
 * calcula a partir do histórico (placar por rodada, quem vem depois, sequências,
 * prêmios, a linha do save). Nada aqui muda o estado.
 */
import {
  RODADAS,
  formatoDaRodada,
  jogadorDaVez,
  ordemAtiva,
  placar,
  turnoAtual,
  type EstadoDoPapelito,
  type JogadorDoPapelito,
  type Papelito,
  type Time,
  type Turno,
} from './regras';

export const SIMBOLOS: Record<Time, string> = { quadrado: '■', circulo: '●', triangulo: '▲', estrela: '★' };
export const NOMES_DOS_TIMES: Record<Time, string> = { quadrado: 'Azul', circulo: 'Amarelo', triangulo: 'Vermelho', estrela: 'Verde' };

export const FORMATOS = {
  1: { nome: 'Livre', pode: 'Qualquer descrição, histórias, sinônimos', proibido: 'Dizer a palavra, traduções ou derivações' },
  2: { nome: 'Uma palavra', pode: 'Exatamente UMA palavra de dica', proibido: 'Mais de uma palavra; gestos; sons' },
  3: { nome: 'Mímica', pode: 'Gestos, expressões, apontar', proibido: 'Qualquer som; palavras escritas' },
  4: { nome: 'Som', pode: 'Barulhos, melodias, onomatopeias', proibido: 'Palavras; gestos explicativos' },
} as const;

export function jogador(estado: EstadoDoPapelito, id: string): JogadorDoPapelito | undefined {
  return estado.jogadores.find((j) => j.id === id);
}

export function papelito(estado: EstadoDoPapelito, id: string): Papelito | undefined {
  return estado.papelitos.find((p) => p.id === id);
}

/** "Ana", "Ana e Pedro", "Ana, Bia e Pedro". */
export function nomesDosAutores(estado: EstadoDoPapelito, p: Papelito): string {
  const nomes = p.autores.map((id) => jogador(estado, id)?.nome ?? '?');
  return nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

/** O time da vez (na chamada e no turno). */
export function timeDaVez(estado: EstadoDoPapelito): Time {
  return ordemAtiva(estado)[estado.vez];
}

/**
 * Quem é chamado agora: o jogador do turno pausado, ou o da rotação justa
 * (sem quem teve a vez passada por estar ausente).
 */
export function quemJogaAgora(estado: EstadoDoPapelito): JogadorDoPapelito {
  if (estado.fase.tipo === 'chamada' && estado.fase.retomar) return jogador(estado, turnoAtual(estado)!.jogador)!;
  if (estado.fase.tipo === 'turno') return jogador(estado, turnoAtual(estado)!.jogador)!;
  const passados = estado.fase.tipo === 'chamada' ? estado.fase.passados : [];
  return jogadorDaVez(estado, timeDaVez(estado), [], passados);
}

/** Quem vem depois do turno atual (na mesma rodada). */
export function quemVemDepois(estado: EstadoDoPapelito): JogadorDoPapelito {
  const ordem = ordemAtiva(estado);
  const proximoTime = ordem[(estado.vez + 1) % ordem.length];
  const agora = quemJogaAgora(estado);
  // Quem joga agora conta como tendo jogado (se o turno ainda não começou).
  const jaJogou = estado.fase.tipo === 'chamada' && !estado.fase.retomar ? [agora.id] : [];
  return jogadorDaVez(estado, proximoTime, jaJogou);
}

/** Quem abre a rodada atual. */
export function timeQueAbre(estado: EstadoDoPapelito): Time {
  return ordemAtiva(estado)[estado.abriu];
}

export function nomeDaRodada(estado: EstadoDoPapelito): string {
  const formato = FORMATOS[formatoDaRodada(estado)].nome;
  return estado.rodada > RODADAS ? `Rodada extra · ${formato}` : `Rodada ${estado.rodada} · ${formato}`;
}

/** Acertos de cada time numa rodada. */
export function placarDaRodada(estado: EstadoDoPapelito, rodada: number): Record<Time, number> {
  const pontos = { quadrado: 0, circulo: 0, triangulo: 0, estrela: 0 } as Record<Time, number>;
  for (const t of estado.turnos) if (t.rodada === rodada) pontos[t.time] += acertos(t).length;
  return pontos;
}

/** Os times em jogo, do mais pontuado para o menos. */
export function classificacao(estado: EstadoDoPapelito): { time: Time; pontos: number }[] {
  const pontos = placar(estado);
  return estado.ordem.map((time) => ({ time, pontos: pontos[time] })).sort((a, b) => b.pontos - a.pontos);
}

/** Papelitos acertados (e não desmarcados) num turno. */
export function acertos(turno: Turno): string[] {
  return turno.lances.filter((l) => l.resultado === 'acerto').map((l) => l.papelito);
}

/** Acertos seguidos no fim do turno (para o tom subindo e os selos de sequência). */
export function sequenciaAtual(turno: Turno | undefined): number {
  if (!turno) return 0;
  let n = 0;
  for (let i = turno.lances.length - 1; i >= 0 && turno.lances[i].resultado === 'acerto'; i--) n++;
  return n;
}

function maiorSequencia(turno: Turno): number {
  let maior = 0;
  let atual = 0;
  for (const l of turno.lances) {
    atual = l.resultado === 'acerto' ? atual + 1 : l.resultado === 'pulo' ? 0 : atual;
    maior = Math.max(maior, atual);
  }
  return maior;
}

/**
 * Para o selo VIROU!: outro time liderava sozinho antes do turno, e agora o time
 * da vez lidera sozinho. Sair do empate (inclusive do 0 × 0) não é virada.
 */
export function virou(estado: EstadoDoPapelito): boolean {
  const turno = turnoAtual(estado);
  if (!turno || estado.ordem.length < 2) return false;
  const depois = placar(estado);
  const antes = { ...depois, [turno.time]: depois[turno.time] - acertos(turno).length };
  const lider = (p: Record<Time, number>) => {
    const maior = Math.max(...estado.ordem.map((t) => p[t]));
    const quem = estado.ordem.filter((t) => p[t] === maior);
    return quem.length === 1 ? quem[0] : null;
  };
  const antesLider = lider(antes);
  const agoraLider = lider(depois);
  return antesLider !== null && agoraLider === turno.time && antesLider !== agoraLider;
}

export interface Premio {
  titulo: string;
  descricao: string;
}

/** Prêmios tirados de dados reais da partida (no máximo 4). */
export function premios(estado: EstadoDoPapelito): Premio[] {
  const lista: Premio[] = [];
  const nome = (id: string) => jogador(estado, id)?.nome ?? '?';

  const melhorTurno = [...estado.turnos].sort((a, b) => acertos(b).length - acertos(a).length)[0];
  if (melhorTurno && acertos(melhorTurno).length > 0) {
    lista.push({ titulo: 'Turno relâmpago', descricao: `${nome(melhorTurno.jogador)}: ${acertos(melhorTurno).length} acertos num turno` });
  }

  const pulos = new Map<string, number>();
  for (const t of estado.turnos) for (const l of t.lances) if (l.resultado === 'pulo') pulos.set(l.papelito, (pulos.get(l.papelito) ?? 0) + 1);
  const [maisPulada, vezes] = [...pulos.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  const pesadelo = maisPulada ? papelito(estado, maisPulada) : undefined;
  if (pesadelo && vezes && vezes >= 2) {
    lista.push({ titulo: 'Palavra-pesadelo', descricao: `"${pesadelo.texto}", pulada ${vezes} vezes (de ${nomesDosAutores(estado, pesadelo)})` });
  }

  const mimica = new Map<string, number>();
  for (const t of estado.turnos) if (t.rodada === 3) mimica.set(t.jogador, (mimica.get(t.jogador) ?? 0) + acertos(t).length);
  const [mestre, gestos] = [...mimica.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (mestre && gestos) lista.push({ titulo: 'Mestre da mímica', descricao: `${nome(mestre)}: ${gestos} acertos só com gestos` });

  const sequencia = [...estado.turnos].map((t) => ({ t, n: maiorSequencia(t) })).sort((a, b) => b.n - a.n)[0];
  if (sequencia && sequencia.n >= 3) lista.push({ titulo: 'Maior sequência', descricao: `${nome(sequencia.t.jogador)}: ${sequencia.n} seguidas sem pular` });

  return lista.slice(0, 4);
}

/** A linha do card "Continuar partida" no catálogo. */
export function resumoDoSave(estado: EstadoDoPapelito): string {
  if (estado.fase.tipo === 'preparando') {
    const n = estado.escreveram.length;
    return `Papelito · Preparando · ${n} ${n === 1 ? 'escreveu' : 'escreveram'}`;
  }
  const pontos = placar(estado);
  const placarTexto = estado.ordem.map((t) => `${SIMBOLOS[t]} ${pontos[t]}`).join(' × ');
  const rodada = estado.rodada === 0 ? 'Começando' : estado.rodada > RODADAS ? 'Rodada extra' : `Rodada ${estado.rodada}`;
  return `Papelito · ${rodada} · ${placarTexto}`;
}
