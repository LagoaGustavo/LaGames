/**
 * Regras do Papelito (docs/jogos/papelito.md), puras, no formato RegrasOnline:
 * rodam no celular (modo um aparelho, Fase 2) e no servidor (Fase 3).
 *
 * Tudo o que a tela mostra sai deste estado; a palavra nunca vive só na tela.
 * Relógio e sorteios vêm do contexto (ctx.agora, ctx.aleatorio).
 *
 * Dois modos (docs/fase-3-papelito.md, seção 3): com o autor `local` (um celular),
 * quem segura o celular pode tudo e vê tudo. Com outro autor, a partida é online:
 * cada ação confere quem a fez, e a visão esconde o que cada um não pode ver.
 */
import { AUTOR_LOCAL } from '../../core/partida-local';
import {
  AUTOR_DA_SALA,
  AcaoInvalida,
  definirRegras,
  limparNome,
  mesmoNome,
  nomeValido,
  type Contexto,
  type Jogador,
} from '../../core/sala/contrato';

/* ------------------------------------------------------------------ Tipos */

/** Versão do formato do estado: um save de outra versão é descartado. */
export const VERSAO = 1;

export const TIMES = ['quadrado', 'circulo', 'triangulo', 'estrela'] as const;
export type Time = (typeof TIMES)[number];

export const TEMPOS = [30, 45, 60] as const;
export type Tempo = (typeof TEMPOS)[number];

export const PAPELITOS_POR_PESSOA = { min: 3, max: 6 } as const;
export const MAX_TEXTO = 40;
export const MAX_TEMAS = 10;
export const RODADAS = 4;

/** 1 Livre, 2 Uma palavra, 3 Mímica, 4 Som. */
export type Formato = 1 | 2 | 3 | 4;

export interface Configuracao {
  tempo: Tempo;
  porPessoa: number;
  modo: 'normal' | 'tematico';
  temas: string[];
}

export interface JogadorDoPapelito {
  id: string;
  nome: string;
  time: Time;
  /** Ordem de entrada: define o papel (cor e textura) do jogador. */
  papel: number;
}

export interface Papelito {
  id: string;
  texto: string;
  /** Quem escreveu (mais de um quando pessoas diferentes escreveram a mesma palavra). */
  autores: string[];
  /** Só na visão: quem olha não pode ver este papelito (texto '' e autores []). */
  oculto?: true;
}

export interface Lance {
  papelito: string;
  resultado: 'acerto' | 'pulo' | 'desmarcado';
}

export interface Turno {
  rodada: number;
  time: Time;
  jogador: string;
  lances: Lance[];
}

/** Rodada extra de desempate: só os times empatados. */
export interface Extra {
  times: Time[];
  /** Ordem sorteada entre os empatados. */
  ordem: Time[];
  formato: Formato;
}

export type Fase =
  | { tipo: 'preparando' }
  | { tipo: 'roleta' }
  | { tipo: 'abertura' }
  /**
   * `retomar`: o turno foi pausado e continua com o tempo que restava.
   * `passados`: quem estava ausente e teve a vez passada (seção 6); a rotação os pula só desta vez.
   */
  | { tipo: 'chamada'; retomar?: { restanteMs: number }; passados?: string[] }
  /** `pulado`: a última palavra pulada, enquanto ainda dá para voltar para ela. */
  | { tipo: 'turno'; fimEm: number; pulado: string | null }
  | { tipo: 'resumo'; esvaziou: boolean }
  | { tipo: 'fimDeRodada' }
  | { tipo: 'empate'; times: Time[] }
  | { tipo: 'vitoria'; campeoes: Time[] };

export interface EstadoDoPapelito {
  v: typeof VERSAO;
  fase: Fase;
  config: Configuracao;
  jogadores: JogadorDoPapelito[];
  /** Quem já escreveu nesta preparação (na revanche, quem ainda não escreveu fica de fora). */
  escreveram: string[];
  papelitos: Papelito[];
  /** Ordem cíclica dos times, sorteada na roleta. */
  ordem: Time[];
  /** Rodada atual (0 antes de começar; 5 em diante são rodadas extras). */
  rodada: number;
  /** Índice (na ordem ativa) do time que abriu a rodada atual. */
  abriu: number;
  /** Índice (na ordem ativa) do time da vez. */
  vez: number;
  /** A fila do pote da rodada: a palavra da tela é a primeira. */
  pote: string[];
  turnos: Turno[];
  extra: Extra | null;
  proximoId: number;
  /**
   * Online: o anfitrião já confirmou a configuração ("Começar a escrever"). Antes disso,
   * ninguém joga no pote (senão a configuração travaria sem o anfitrião ter escolhido).
   * Ausente (salas e saves de antes) conta como configurada. No modo um celular não importa.
   */
  configurada?: boolean;
}

/** O que cada celular recebe (seção 3.4): o estado, com o que a pessoa não pode ver escondido. */
export interface VisaoDoPapelito extends EstadoDoPapelito {
  /** Quem está olhando: id da sala ('j1'...), ou 'local' no modo um celular. */
  eu: string;
  /** Id do anfitrião (null no modo um celular). */
  anfitriao: string | null;
}

export type AcaoDoPapelito =
  | { tipo: 'configurar'; tempo: Tempo; porPessoa: number; modo: 'normal' | 'tematico'; temas: string[] }
  | { tipo: 'escrever'; nome: string; time: Time; palavras: string[]; jogador?: string }
  | { tipo: 'fecharPote' }
  | { tipo: 'comecar' }
  | { tipo: 'entendi' }
  | { tipo: 'comecarTurno' }
  /** `papelito`: o id da palavra na tela (no voltar, o da pulada). Toque atrasado é recusado. */
  | { tipo: 'acertou'; papelito?: string }
  | { tipo: 'pular'; papelito?: string }
  | { tipo: 'voltar'; papelito?: string }
  | { tipo: 'tempoEsgotado' }
  /** Só a sala, quando chega o `prazo` do turno (mesmo efeito do tempoEsgotado). */
  | { tipo: 'prazo' }
  /** Quem tem a vez está ausente: passa para o próximo do mesmo time (seção 6). */
  /** `jogador`: quem a tela mostrava como ausente (um toque duplo não passa duas pessoas). */
  | { tipo: 'passarVez'; jogador: string }
  | { tipo: 'pausar' }
  | { tipo: 'desmarcar'; papelito: string }
  | { tipo: 'seguir' }
  | { tipo: 'proximaRodada' }
  | { tipo: 'empate'; escolha: 'extra' | 'aceitar'; formato?: Formato }
  | { tipo: 'revanche' };

/* ------------------------------------------------------------------ Auxiliares puros */

/** Normaliza para comparar palavras: sem maiúsculas, acentos e espaços extras. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Fisher-Yates com o sorteio do contexto. */
export function embaralhar<T>(itens: readonly T[], aleatorio: () => number): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** A ordem de times que vale agora (a da rodada extra, durante o desempate). */
export function ordemAtiva(estado: EstadoDoPapelito): Time[] {
  return estado.extra ? estado.extra.ordem : estado.ordem;
}

/** O formato (1 a 4) da rodada atual. */
export function formatoDaRodada(estado: EstadoDoPapelito): Formato {
  return estado.extra ? estado.extra.formato : (Math.min(Math.max(estado.rodada, 1), RODADAS) as Formato);
}

export function turnoAtual(estado: EstadoDoPapelito): Turno | undefined {
  return estado.turnos.at(-1);
}

/** Times que têm pelo menos uma pessoa. */
export function timesEmJogo(jogadores: readonly JogadorDoPapelito[]): Time[] {
  return TIMES.filter((time) => jogadores.some((j) => j.time === time));
}

/**
 * Rotação justa (regra 5): quem jogou menos vezes; empate: quem está há mais
 * tempo sem jogar (quem nunca jogou vem antes); empate: ordem de entrada.
 * `passados`: quem teve a vez passada por estar ausente fica de fora desta escolha.
 */
export function jogadorDaVez(estado: EstadoDoPapelito, time: Time, jaJogou: string[] = [], passados: readonly string[] = []): JogadorDoPapelito {
  const todos = estado.jogadores.filter((j) => j.time === time);
  const presentes = todos.filter((j) => !passados.includes(j.id));
  const doTime = presentes.length > 0 ? presentes : todos;
  const vezes = (id: string) => estado.turnos.filter((t) => t.jogador === id).length + jaJogou.filter((x) => x === id).length;
  const ultimaVez = (id: string) => {
    if (jaJogou.includes(id)) return Number.MAX_SAFE_INTEGER;
    for (let i = estado.turnos.length - 1; i >= 0; i--) if (estado.turnos[i].jogador === id) return i;
    return -1;
  };
  return [...doTime].sort((a, b) => vezes(a.id) - vezes(b.id) || ultimaVez(a.id) - ultimaVez(b.id) || a.papel - b.papel)[0];
}

/**
 * Quem dá a dica agora (chamada e turno) ou deu a do turno que acabou (resumo).
 * `null` nas outras fases.
 */
export function quemDaADica(estado: EstadoDoPapelito): string | null {
  const fase = estado.fase;
  if (fase.tipo === 'chamada' && !fase.retomar) return jogadorDaVez(estado, ordemAtiva(estado)[estado.vez], [], fase.passados)?.id ?? null;
  if (fase.tipo === 'chamada' || fase.tipo === 'turno' || fase.tipo === 'resumo') return turnoAtual(estado)?.jogador ?? null;
  return null;
}

/** O anfitrião da sala: o primeiro presente (o criador é o primeiro da lista); sem ninguém, o primeiro. */
export function anfitriao(jogadores: readonly Jogador[]): string | null {
  return (jogadores.find((j) => j.conectado) ?? jogadores[0])?.id ?? null;
}

/** Pontos de cada time (acertos, em todas as rodadas). */
export function placar(estado: EstadoDoPapelito): Record<Time, number> {
  const pontos = { quadrado: 0, circulo: 0, triangulo: 0, estrela: 0 } as Record<Time, number>;
  for (const turno of estado.turnos) pontos[turno.time] += turno.lances.filter((l) => l.resultado === 'acerto').length;
  return pontos;
}

/** Times com a maior pontuação entre `candidatos`. */
function lideres(estado: EstadoDoPapelito, candidatos: readonly Time[]): Time[] {
  const pontos = placar(estado);
  const maior = Math.max(...candidatos.map((t) => pontos[t]));
  return candidatos.filter((t) => pontos[t] === maior);
}

/* ------------------------------------------------------------------ Validação da entrada */

function objeto(entrada: unknown): Record<string, unknown> {
  if (typeof entrada !== 'object' || entrada === null) throw new AcaoInvalida('Ação inválida.');
  return entrada as Record<string, unknown>;
}

function ehTime(valor: unknown): valor is Time {
  return typeof valor === 'string' && (TIMES as readonly string[]).includes(valor);
}

function listaDeTextos(valor: unknown, campo: string): string[] {
  if (!Array.isArray(valor) || valor.some((v) => typeof v !== 'string')) throw new AcaoInvalida(`${campo} inválidos.`);
  return valor as string[];
}

/** Id opcional do papelito na tela (acertou, pular, voltar). */
function idDaTela<T extends 'acertou' | 'pular' | 'voltar'>(tipo: T, papelito: unknown): { tipo: T; papelito?: string } {
  if (papelito === undefined) return { tipo };
  if (typeof papelito !== 'string') throw new AcaoInvalida('Papelito inválido.');
  return { tipo, papelito };
}

function lerAcao(entrada: unknown): AcaoDoPapelito {
  const a = objeto(entrada);
  switch (a.tipo) {
    case 'configurar': {
      if (!TEMPOS.includes(a.tempo as Tempo)) throw new AcaoInvalida('Tempo inválido.');
      if (!Number.isInteger(a.porPessoa)) throw new AcaoInvalida('Quantidade de papelitos inválida.');
      if (a.modo !== 'normal' && a.modo !== 'tematico') throw new AcaoInvalida('Modo inválido.');
      return { tipo: 'configurar', tempo: a.tempo as Tempo, porPessoa: a.porPessoa as number, modo: a.modo, temas: listaDeTextos(a.temas ?? [], 'Temas') };
    }
    case 'escrever': {
      // Online o nome vem da sala, então pode faltar (no modo um celular, nome vazio é recusado depois).
      const nome = a.nome ?? '';
      if (typeof nome !== 'string' || !ehTime(a.time)) throw new AcaoInvalida('Jogador inválido.');
      if (a.jogador !== undefined && typeof a.jogador !== 'string') throw new AcaoInvalida('Jogador inválido.');
      const acao: AcaoDoPapelito = { tipo: 'escrever', nome, time: a.time, palavras: listaDeTextos(a.palavras, 'Papelitos') };
      return typeof a.jogador === 'string' ? { ...acao, jogador: a.jogador } : acao;
    }
    case 'desmarcar':
      if (typeof a.papelito !== 'string') throw new AcaoInvalida('Papelito inválido.');
      return { tipo: 'desmarcar', papelito: a.papelito };
    case 'empate': {
      if (a.escolha !== 'extra' && a.escolha !== 'aceitar') throw new AcaoInvalida('Escolha inválida.');
      if (a.formato !== undefined && ![1, 2, 3, 4].includes(a.formato as number)) throw new AcaoInvalida('Formato inválido.');
      return a.formato === undefined ? { tipo: 'empate', escolha: a.escolha } : { tipo: 'empate', escolha: a.escolha, formato: a.formato as Formato };
    }
    case 'acertou':
    case 'pular':
    case 'voltar':
      return idDaTela(a.tipo, a.papelito);
    case 'passarVez':
      if (typeof a.jogador !== 'string') throw new AcaoInvalida('Jogador inválido.');
      return { tipo: 'passarVez', jogador: a.jogador };
    case 'fecharPote':
    case 'comecar':
    case 'entendi':
    case 'comecarTurno':
    case 'tempoEsgotado':
    case 'prazo':
    case 'pausar':
    case 'seguir':
    case 'proximaRodada':
    case 'revanche':
      return { tipo: a.tipo };
    default:
      throw new AcaoInvalida('Ação desconhecida.');
  }
}

/* ------------------------------------------------------------------ Aplicar */

function exigirFase<T extends Fase['tipo']>(estado: EstadoDoPapelito, tipo: T): Extract<Fase, { tipo: T }> {
  if (estado.fase.tipo !== tipo) throw new AcaoInvalida('Isso não vale agora.');
  return estado.fase as Extract<Fase, { tipo: T }>;
}

/** Quantos papelitos cada pessoa escreve. */
export function papelitosPorPessoa(config: Configuracao): number {
  return config.modo === 'tematico' ? config.temas.length : config.porPessoa;
}

/** O que falta para poder fechar o pote (vazio = pode fechar). */
export function pendenciasParaFechar(estado: EstadoDoPapelito): string[] {
  const jogadores = estado.jogadores.filter((j) => estado.escreveram.includes(j.id));
  const times = timesEmJogo(jogadores);
  const pendencias: string[] = [];
  if (times.length < 2) pendencias.push('São precisos pelo menos 2 times.');
  for (const time of times) {
    if (jogadores.filter((j) => j.time === time).length < 2) pendencias.push(`time:${time}`);
  }
  return pendencias;
}

function configurar(estado: EstadoDoPapelito, acao: Extract<AcaoDoPapelito, { tipo: 'configurar' }>): EstadoDoPapelito {
  exigirFase(estado, 'preparando');
  if (estado.escreveram.length > 0) throw new AcaoInvalida('A configuração não muda depois que alguém escreveu.');
  if (acao.porPessoa < PAPELITOS_POR_PESSOA.min || acao.porPessoa > PAPELITOS_POR_PESSOA.max) {
    throw new AcaoInvalida(`Cada pessoa escreve de ${PAPELITOS_POR_PESSOA.min} a ${PAPELITOS_POR_PESSOA.max} papelitos.`);
  }
  const temas = acao.temas.map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (temas.some((t) => t.length > MAX_TEXTO)) throw new AcaoInvalida(`Cada tema pode ter até ${MAX_TEXTO} letras.`);
  if (temas.length > MAX_TEMAS) throw new AcaoInvalida(`No máximo ${MAX_TEMAS} temas.`);
  if (acao.modo === 'tematico' && temas.length === 0) throw new AcaoInvalida('Crie pelo menos 1 tema.');
  return { ...estado, configurada: true, config: { tempo: acao.tempo, porPessoa: acao.porPessoa, modo: acao.modo, temas: acao.modo === 'tematico' ? temas : [] } };
}

function escrever(estado: EstadoDoPapelito, acao: Extract<AcaoDoPapelito, { tipo: 'escrever' }>, ctx: Contexto): EstadoDoPapelito {
  exigirFase(estado, 'preparando');
  if (ctx.autor !== AUTOR_LOCAL && estado.configurada === false) throw new AcaoInvalida('Espere o anfitrião configurar a partida.');

  const palavras = acao.palavras.map((p) => p.trim().replace(/\s+/g, ' '));
  const esperado = papelitosPorPessoa(estado.config);
  if (palavras.length !== esperado) throw new AcaoInvalida(`Escreva ${esperado} papelitos.`);
  if (palavras.some((p) => p.length === 0)) throw new AcaoInvalida('Tem papelito em branco.');
  if (palavras.some((p) => p.length > MAX_TEXTO)) throw new AcaoInvalida(`Cada papelito pode ter até ${MAX_TEXTO} letras.`);
  if (new Set(palavras.map(normalizar)).size !== palavras.length) throw new AcaoInvalida('Você escreveu a mesma palavra duas vezes.');

  let jogadores = estado.jogadores;
  let jogador: JogadorDoPapelito;
  let proximoId = estado.proximoId;

  if (ctx.autor !== AUTOR_LOCAL) {
    // Online: quem escreve é o autor; o nome vem da sala e o time, da ação.
    // Na revanche, a mesma pessoa escreve de novo com o mesmo id e time.
    const existente = estado.jogadores.find((j) => j.id === ctx.autor);
    if (existente) {
      if (estado.escreveram.includes(existente.id)) throw new AcaoInvalida('Você já escreveu.');
      jogador = existente;
    } else {
      const daSala = ctx.jogadores.find((j) => j.id === ctx.autor);
      if (!daSala) throw new AcaoInvalida('Jogador não encontrado.');
      jogador = { id: daSala.id, nome: daSala.nome, time: acao.time, papel: proximoPapel(estado.jogadores) };
      jogadores = [...jogadores, jogador];
    }
  } else if (acao.jogador) {
    // Revanche: um jogador que já existe escreve de novo (mesmo nome, time e papel).
    const existente = estado.jogadores.find((j) => j.id === acao.jogador);
    if (!existente) throw new AcaoInvalida('Jogador não encontrado.');
    if (estado.escreveram.includes(existente.id)) throw new AcaoInvalida(`${existente.nome} já escreveu.`);
    jogador = existente;
  } else {
    if (!nomeValido(acao.nome)) throw new AcaoInvalida('Escreva seu nome (até 20 letras).');
    const nome = limparNome(acao.nome);
    const repetido = estado.jogadores.find((j) => mesmoNome(j.nome, nome));
    if (repetido) throw new AcaoInvalida(`Já tem ${repetido.nome} na partida. Coloque a inicial do sobrenome.`);
    jogador = { id: `j${proximoId++}`, nome, time: acao.time, papel: proximoPapel(estado.jogadores) };
    jogadores = [...jogadores, jogador];
  }

  const novos = palavras.map((texto) => ({ id: `p${proximoId++}`, texto, autores: [jogador.id] }));
  return { ...estado, jogadores, escreveram: [...estado.escreveram, jogador.id], papelitos: [...estado.papelitos, ...novos], proximoId };
}

/**
 * O menor papel (cor + textura) que ninguém usa. Não é `jogadores.length`: numa revanche
 * quem não voltou sai da lista e deixa um buraco, e o próximo novo repetiria a cor de alguém.
 */
export function proximoPapel(jogadores: readonly JogadorDoPapelito[]): number {
  const usados = new Set(jogadores.map((j) => j.papel));
  let papel = 0;
  while (usados.has(papel)) papel++;
  return papel;
}

function fecharPote(estado: EstadoDoPapelito, aleatorio: () => number): EstadoDoPapelito {
  exigirFase(estado, 'preparando');
  const pendencias = pendenciasParaFechar(estado);
  if (pendencias.length > 0) throw new AcaoInvalida('Ainda faltam pessoas em algum time.');

  // Quem não escreveu nesta preparação (revanche) fica de fora.
  const jogadores = estado.jogadores.filter((j) => estado.escreveram.includes(j.id));

  // Palavras repetidas entre pessoas viram um papelito só, com todos os autores.
  const porTexto = new Map<string, Papelito>();
  for (const papelito of estado.papelitos) {
    const chave = normalizar(papelito.texto);
    const igual = porTexto.get(chave);
    if (igual) igual.autores = [...new Set([...igual.autores, ...papelito.autores])];
    else porTexto.set(chave, { ...papelito, autores: [...papelito.autores] });
  }

  return {
    ...estado,
    fase: { tipo: 'roleta' },
    jogadores,
    papelitos: [...porTexto.values()],
    ordem: embaralhar(timesEmJogo(jogadores), aleatorio),
  };
}

/** Começa uma rodada (normal ou extra): pote inteiro, reembaralhado. */
function iniciarRodada(estado: EstadoDoPapelito, rodada: number, abriu: number, aleatorio: () => number): EstadoDoPapelito {
  return {
    ...estado,
    fase: { tipo: 'abertura' },
    rodada,
    abriu,
    vez: abriu,
    pote: embaralhar(
      estado.papelitos.map((p) => p.id),
      aleatorio,
    ),
  };
}

function comecarTurno(estado: EstadoDoPapelito, agora: number): EstadoDoPapelito {
  const fase = exigirFase(estado, 'chamada');
  if (estado.pote.length === 0) throw new AcaoInvalida('O pote está vazio.');
  if (fase.retomar) {
    return { ...estado, fase: { tipo: 'turno', fimEm: agora + fase.retomar.restanteMs, pulado: null } };
  }
  const time = ordemAtiva(estado)[estado.vez];
  const turno: Turno = { rodada: estado.rodada, time, jogador: jogadorDaVez(estado, time, [], fase.passados).id, lances: [] };
  return {
    ...estado,
    fase: { tipo: 'turno', fimEm: agora + estado.config.tempo * 1000, pulado: null },
    turnos: [...estado.turnos, turno],
  };
}

/** Troca o último turno (o que está sendo jogado). */
function comTurno(estado: EstadoDoPapelito, mudar: (turno: Turno) => Turno): Turno[] {
  return [...estado.turnos.slice(0, -1), mudar(estado.turnos.at(-1)!)];
}

/** Toque atrasado: a palavra que a tela mostrava já não é a da vez. */
function conferirPalavra(enviada: string | undefined, esperada: string | null | undefined) {
  if (enviada !== undefined && enviada !== esperada) throw new AcaoInvalida('Essa palavra já passou.');
}

function acertou(estado: EstadoDoPapelito, naTela: string | undefined): EstadoDoPapelito {
  exigirFase(estado, 'turno');
  conferirPalavra(naTela, estado.pote[0]);
  const [papelito, ...resto] = estado.pote;
  const turnos = comTurno(estado, (t) => ({ ...t, lances: [...t.lances, { papelito, resultado: 'acerto' }] }));
  if (resto.length === 0) return { ...estado, turnos, pote: [], fase: { tipo: 'resumo', esvaziou: true } };
  const fase = estado.fase as Extract<Fase, { tipo: 'turno' }>;
  return { ...estado, turnos, pote: resto, fase: { ...fase, pulado: null } };
}

function pular(estado: EstadoDoPapelito, naTela: string | undefined): EstadoDoPapelito {
  const fase = exigirFase(estado, 'turno');
  conferirPalavra(naTela, estado.pote[0]);
  const [papelito, ...resto] = estado.pote;
  return {
    ...estado,
    turnos: comTurno(estado, (t) => ({ ...t, lances: [...t.lances, { papelito, resultado: 'pulo' }] })),
    pote: [...resto, papelito],
    fase: { ...fase, pulado: resto.length > 0 ? papelito : null },
  };
}

function voltar(estado: EstadoDoPapelito, naTela: string | undefined): EstadoDoPapelito {
  const fase = exigirFase(estado, 'turno');
  conferirPalavra(naTela, fase.pulado);
  const pulado = fase.pulado;
  if (!pulado || estado.pote.at(-1) !== pulado) throw new AcaoInvalida('Não há pulo para desfazer.');
  // A palavra pulada volta para a tela; a que estava na tela volta para a fila (logo depois).
  const pote = [pulado, ...estado.pote.slice(0, -1)];
  const turnos = comTurno(estado, (t) => {
    let indice = t.lances.length - 1;
    while (indice >= 0 && !(t.lances[indice].papelito === pulado && t.lances[indice].resultado === 'pulo')) indice--;
    return { ...t, lances: t.lances.filter((_, i) => i !== indice) };
  });
  return { ...estado, pote, turnos, fase: { ...fase, pulado: null } };
}

/** Tolerância para o relógio da tela chegar ao zero um pouco antes. */
const TOLERANCIA_MS = 300;

function tempoEsgotado(estado: EstadoDoPapelito, agora: number, aleatorio: () => number): EstadoDoPapelito {
  const fase = exigirFase(estado, 'turno');
  if (agora < fase.fimEm - TOLERANCIA_MS) throw new AcaoInvalida('O tempo ainda não acabou.');
  // A palavra da tela e as restantes voltam ao pote, reembaralhadas.
  return { ...estado, pote: embaralhar(estado.pote, aleatorio), fase: { tipo: 'resumo', esvaziou: false } };
}

/** A sala encerra o turno sozinha quando chega o prazo (fimEm + tolerância). */
function prazoDoTurno(estado: EstadoDoPapelito): number | null {
  return estado.fase.tipo === 'turno' ? estado.fase.fimEm + TOLERANCIA_MS : null;
}

function prazoChegou(estado: EstadoDoPapelito, agora: number, aleatorio: () => number): EstadoDoPapelito {
  exigirFase(estado, 'turno');
  if (agora < prazoDoTurno(estado)!) throw new AcaoInvalida('O tempo ainda não acabou.');
  return tempoEsgotado(estado, agora, aleatorio);
}

/** Pelo menos tantos participantes para poder passar a vez (com o mínimo de 4, só esperando). */
const MINIMO_PARA_PASSAR = 5;

/**
 * Por que a vez não pode ser passada agora (`null`: pode). As telas usam para mostrar o
 * "Passar a vez" só quando ele vale; a ação `passarVez` recusa com a mesma mensagem.
 * Serve também na visão (a chamada não esconde nada que a conta usa).
 */
export function motivoParaNaoPassarVez(estado: EstadoDoPapelito, sala: readonly Jogador[]): string | null {
  if (estado.fase.tipo !== 'chamada') return 'Isso não vale agora.';
  const atual = quemDaADica(estado)!;
  const presente = (id: string) => sala.some((j) => j.id === id && j.conectado);
  if (presente(atual)) return 'Quem tem a vez está na sala.';
  if (estado.jogadores.length < MINIMO_PARA_PASSAR) return 'Com 4 jogadores, é preciso esperar.';
  const time = ordemAtiva(estado)[estado.vez];
  const doTime = estado.jogadores.filter((j) => j.time === time);
  if (doTime.filter((j) => j.id !== atual && presente(j.id)).length < 2) return 'O time ficaria com menos de 2 pessoas: é preciso esperar.';
  return null;
}

/**
 * Quem tem a vez está ausente (○): a vez vai para o próximo do mesmo time, pela rotação justa.
 * Quem foi passado não perde nada: continua com menos jogadas e é o primeiro da próxima vez.
 */
function passarVez(estado: EstadoDoPapelito, jogador: string, sala: readonly Jogador[], aleatorio: () => number): EstadoDoPapelito {
  const fase = exigirFase(estado, 'chamada');
  if (quemDaADica(estado) !== jogador) throw new AcaoInvalida('A vez já mudou.');
  const motivo = motivoParaNaoPassarVez(estado, sala);
  if (motivo) throw new AcaoInvalida(motivo);
  const atual = quemDaADica(estado)!;
  const time = ordemAtiva(estado)[estado.vez];
  const doTime = estado.jogadores.filter((j) => j.time === time);
  let passados = [...(fase.passados ?? []), atual];
  // Todos do time já foram passados: recomeça a volta, pulando só quem saiu agora.
  if (doTime.every((j) => passados.includes(j.id))) passados = [atual];
  if (!fase.retomar) return { ...estado, fase: { ...fase, passados } };
  // Turno pausado: o próximo continua o mesmo turno, com o tempo que restava. O pote é
  // reembaralhado: quem saiu viu a ordem dele (e a palavra da tela) e agora vai adivinhar.
  const semEsteTurno = { ...estado, turnos: estado.turnos.slice(0, -1) };
  const proximo = jogadorDaVez(semEsteTurno, time, [], passados).id;
  return {
    ...estado,
    pote: embaralhar(estado.pote, aleatorio),
    turnos: comTurno(estado, (t) => ({ ...t, jogador: proximo })),
    fase: { ...fase, passados },
  };
}

function pausar(estado: EstadoDoPapelito, agora: number, aleatorio: () => number): EstadoDoPapelito {
  const fase = exigirFase(estado, 'turno');
  const restanteMs = fase.fimEm - agora;
  if (restanteMs <= TOLERANCIA_MS) return tempoEsgotado(estado, fase.fimEm, aleatorio);
  return { ...estado, fase: { tipo: 'chamada', retomar: { restanteMs } } };
}

function desmarcar(estado: EstadoDoPapelito, papelito: string, aleatorio: () => number): EstadoDoPapelito {
  exigirFase(estado, 'resumo');
  const turno = estado.turnos.at(-1)!;
  const lance = turno.lances.find((l) => l.papelito === papelito && l.resultado !== 'pulo');
  if (!lance) throw new AcaoInvalida('Essa palavra não foi acertada neste turno.');

  const desmarcando = lance.resultado === 'acerto';
  const turnos = comTurno(estado, (t) => ({
    ...t,
    lances: t.lances.map((l) => (l === lance ? { ...l, resultado: desmarcando ? 'desmarcado' : 'acerto' } : l)),
  }));
  let pote: string[];
  if (desmarcando) {
    // Volta ao pote numa posição sorteada (o pote é misturado mesmo).
    const posicao = Math.floor(aleatorio() * (estado.pote.length + 1));
    pote = [...estado.pote.slice(0, posicao), papelito, ...estado.pote.slice(posicao)];
  } else {
    pote = estado.pote.filter((id) => id !== papelito);
  }
  return { ...estado, turnos, pote };
}

function seguir(estado: EstadoDoPapelito): EstadoDoPapelito {
  exigirFase(estado, 'resumo');
  if (estado.pote.length === 0) return { ...estado, fase: { tipo: 'fimDeRodada' } };
  return { ...estado, vez: (estado.vez + 1) % ordemAtiva(estado).length, fase: { tipo: 'chamada' } };
}

function proximaRodada(estado: EstadoDoPapelito, aleatorio: () => number): EstadoDoPapelito {
  exigirFase(estado, 'fimDeRodada');
  if (estado.extra) {
    const empatados = lideres(estado, estado.extra.times);
    if (empatados.length > 1) return { ...estado, fase: { tipo: 'empate', times: empatados } };
    return { ...estado, fase: { tipo: 'vitoria', campeoes: empatados } };
  }
  if (estado.rodada < RODADAS) {
    // Abre o próximo time da ordem depois de quem abriu a anterior.
    return iniciarRodada(estado, estado.rodada + 1, (estado.abriu + 1) % estado.ordem.length, aleatorio);
  }
  const topo = lideres(estado, estado.ordem);
  if (topo.length > 1) return { ...estado, fase: { tipo: 'empate', times: topo } };
  return { ...estado, fase: { tipo: 'vitoria', campeoes: topo } };
}

function resolverEmpate(
  estado: EstadoDoPapelito,
  acao: Extract<AcaoDoPapelito, { tipo: 'empate' }>,
  aleatorio: () => number,
): EstadoDoPapelito {
  const fase = exigirFase(estado, 'empate');
  if (acao.escolha === 'aceitar') return { ...estado, fase: { tipo: 'vitoria', campeoes: fase.times } };
  const formato = acao.formato ?? ((Math.floor(aleatorio() * RODADAS) + 1) as Formato);
  const extra: Extra = { times: fase.times, ordem: embaralhar(fase.times, aleatorio), formato };
  // A roleta mostra a ordem dos empatados; depois, a rodada extra começa.
  return { ...estado, extra, fase: { tipo: 'roleta' } };
}

function comecar(estado: EstadoDoPapelito, aleatorio: () => number): EstadoDoPapelito {
  exigirFase(estado, 'roleta');
  if (estado.extra) return iniciarRodada(estado, Math.max(estado.rodada, RODADAS) + 1, 0, aleatorio);
  return iniciarRodada(estado, 1, 0, aleatorio);
}

function revanche(estado: EstadoDoPapelito): EstadoDoPapelito {
  exigirFase(estado, 'vitoria');
  return {
    ...estado,
    fase: { tipo: 'preparando' },
    escreveram: [],
    papelitos: [],
    ordem: [],
    rodada: 0,
    abriu: 0,
    vez: 0,
    pote: [],
    turnos: [],
    extra: null,
    // Online, o anfitrião confirma de novo (pode mudar o tempo ou a quantidade).
    configurada: false,
  };
}

/* ------------------------------------------------------------------ Quem pode (seção 3.1) */

/** Recusa a ação se o autor não pode fazê-la. No modo um celular (`local`), pode tudo. */
function conferirAutor(estado: EstadoDoPapelito, acao: AcaoDoPapelito, { autor, jogadores }: Contexto) {
  if (acao.tipo === 'prazo') {
    if (autor !== AUTOR_DA_SALA) throw new AcaoInvalida('Só a sala encerra o turno pelo prazo.');
    return;
  }
  if (autor === AUTOR_LOCAL) return;
  switch (acao.tipo) {
    case 'configurar':
    case 'fecharPote':
    case 'revanche':
      if (autor !== anfitriao(jogadores)) throw new AcaoInvalida('Só o anfitrião da sala pode fazer isso.');
      return;
    case 'escrever':
      if (!jogadores.some((j) => j.id === autor)) throw new AcaoInvalida('Jogador não encontrado.');
      return;
  }
  // Daqui em diante, só quem escreveu antes de fechar o pote; os outros da sala assistem.
  if (!estado.jogadores.some((j) => j.id === autor)) throw new AcaoInvalida('Você está só assistindo esta partida.');
  switch (acao.tipo) {
    case 'comecarTurno':
    case 'acertou':
    case 'pular':
    case 'voltar':
    case 'tempoEsgotado':
      if (estado.fase.tipo !== 'chamada' && estado.fase.tipo !== 'turno') throw new AcaoInvalida('Isso não vale agora.');
      if (autor !== quemDaADica(estado)) throw new AcaoInvalida('Só quem dá a dica pode fazer isso.');
      return;
    case 'desmarcar':
      if (estado.fase.tipo !== 'resumo') throw new AcaoInvalida('Isso não vale agora.');
      if (autor !== quemDaADica(estado)) throw new AcaoInvalida('Só quem deu a dica pode desmarcar.');
      return;
  }
}

/* ------------------------------------------------------------------ Visão (seções 3.2 e 3.4) */

function esconder(p: Papelito): Papelito {
  return { id: p.id, texto: '', autores: [], oculto: true };
}

/** Quais papelitos `para` pode ler, sem contar a palavra da vez de quem dá a dica. */
function podeLer(estado: EstadoDoPapelito, para: string): (p: Papelito) => boolean {
  // Preparação: só as próprias palavras.
  if (estado.fase.tipo === 'preparando') return (p) => p.autores.includes(para);
  // Depois da rodada 1, todos conhecem todas ("elas vão voltar").
  if (estado.rodada > 1) return () => true;
  // Rodada 1: só as acertadas (foram ditas em voz alta). Uma desmarcada continua à mostra
  // no resumo do turno dela (para refazer) e depois volta a ser segredo do pote.
  const vistos = new Set<string>();
  for (const turno of estado.turnos) for (const l of turno.lances) if (l.resultado === 'acerto') vistos.add(l.papelito);
  if (estado.fase.tipo === 'resumo') for (const l of turnoAtual(estado)?.lances ?? []) if (l.resultado === 'desmarcado') vistos.add(l.papelito);
  return (p) => vistos.has(p.id);
}

function visao(estado: EstadoDoPapelito, para: string, sala: readonly Jogador[]): VisaoDoPapelito {
  if (para === AUTOR_LOCAL) return { ...estado, eu: para, anfitriao: null };
  const quem = { eu: para, anfitriao: anfitriao(sala) };
  const fase = estado.fase;

  // Quem dá a dica, durante o turno: a palavra da tela e a pulada (para o Voltar), e a ordem do pote.
  if (fase.tipo === 'turno' && turnoAtual(estado)?.jogador === para) {
    const ler = podeLer(estado, para);
    const daVez = new Set([estado.pote[0], fase.pulado]);
    return { ...estado, ...quem, papelitos: estado.papelitos.map((p) => (ler(p) || daVez.has(p.id) ? p : esconder(p))) };
  }

  // Todos os outros (o time, os adversários, quem só assiste, e quem vai dar a dica antes de começar):
  // o pote vira só uma contagem e somem a pulada e os pulos do turno em andamento.
  // Mesmo conhecendo os textos, ligar um id à tela entregaria a palavra.
  const ler = podeLer(estado, para);
  const emAndamento = fase.tipo === 'turno' || (fase.tipo === 'chamada' && fase.retomar !== undefined);
  const turnos =
    emAndamento && estado.turnos.length > 0
      ? comTurno(estado, (t) => ({ ...t, lances: t.lances.map((l) => (l.resultado === 'pulo' ? { ...l, papelito: '?' } : l)) }))
      : estado.turnos;
  return {
    ...estado,
    ...quem,
    fase: fase.tipo === 'turno' ? { ...fase, pulado: null } : fase,
    papelitos: estado.papelitos.map((p) => (ler(p) ? p : esconder(p))),
    pote: estado.pote.map((_, i) => `?${i + 1}`),
    turnos,
  };
}

/* ------------------------------------------------------------------ Regras */

export function estadoInicial(): EstadoDoPapelito {
  return {
    v: VERSAO,
    fase: { tipo: 'preparando' },
    config: { tempo: 60, porPessoa: 5, modo: 'normal', temas: [] },
    jogadores: [],
    escreveram: [],
    papelitos: [],
    ordem: [],
    rodada: 0,
    abriu: 0,
    vez: 0,
    pote: [],
    turnos: [],
    extra: null,
    proximoId: 1,
    configurada: false,
  };
}

export const regrasDoPapelito = definirRegras<EstadoDoPapelito, AcaoDoPapelito, VisaoDoPapelito>({
  inicial: estadoInicial,
  lerAcao,
  aplicar(estado, acao, ctx) {
    conferirAutor(estado, acao, ctx);
    const { agora, aleatorio } = ctx;
    switch (acao.tipo) {
      case 'configurar':
        return configurar(estado, acao);
      case 'escrever':
        return escrever(estado, acao, ctx);
      case 'fecharPote':
        return fecharPote(estado, aleatorio);
      case 'comecar':
        return comecar(estado, aleatorio);
      case 'entendi':
        exigirFase(estado, 'abertura');
        return { ...estado, fase: { tipo: 'chamada' } };
      case 'comecarTurno':
        return comecarTurno(estado, agora);
      case 'acertou':
        return acertou(estado, acao.papelito);
      case 'pular':
        return pular(estado, acao.papelito);
      case 'voltar':
        return voltar(estado, acao.papelito);
      case 'tempoEsgotado':
        return tempoEsgotado(estado, agora, aleatorio);
      case 'prazo':
        return prazoChegou(estado, agora, aleatorio);
      case 'passarVez':
        return passarVez(estado, acao.jogador, ctx.jogadores, aleatorio);
      case 'pausar':
        return pausar(estado, agora, aleatorio);
      case 'desmarcar':
        return desmarcar(estado, acao.papelito, aleatorio);
      case 'seguir':
        return seguir(estado);
      case 'proximaRodada':
        return proximaRodada(estado, aleatorio);
      case 'empate':
        return resolverEmpate(estado, acao, aleatorio);
      case 'revanche':
        return revanche(estado);
    }
  },
  visao,
  prazo: prazoDoTurno,
});

/** Lê um save (modo um celular): só aceita um estado desta versão (a da Fase 2 continua valendo). */
export function lerSave(dados: unknown): EstadoDoPapelito | null {
  if (typeof dados !== 'object' || dados === null) return null;
  const estado = dados as Partial<EstadoDoPapelito>;
  if (estado.v !== VERSAO || !estado.fase || !Array.isArray(estado.turnos) || !Array.isArray(estado.pote)) return null;
  return estado as EstadoDoPapelito;
}
