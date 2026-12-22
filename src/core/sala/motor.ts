/**
 * Motor da sala: a lógica de entrar, retomar o lugar e aplicar ações,
 * separada do servidor (que só cuida de conexões e disco). Funções puras,
 * testadas sem precisar de servidor: em motor.test.ts e, as que vieram com o
 * Truco, em arquivos próprios (efemero.test.ts, presenca.test.ts, voltou.test.ts).
 */
import {
  ACAO_DO_PRAZO,
  AUTOR_DA_SALA,
  AcaoInvalida,
  LIMITES,
  LIMITE_DE_EFEMEROS,
  PROTOCOLO,
  SINAL_VALIDO_MS,
  limparNome,
  mesmoNome,
  nomeValido,
  type AvisoDeVolta,
  type InfoDaSala,
  type Jogador,
  type LimiteDeEfemeros,
  type MensagemDaSala,
  type RegrasOnline,
} from './contrato';

export interface JogadorSalvo {
  id: string;
  nome: string;
  /** Segredo criado pelo celular; nunca sai do servidor. */
  chave: string;
}

/** Tudo o que a sala guarda em disco. */
export interface RegistroDaSala {
  /** Versão do protocolo que gravou o registro: de outra versão, a sala é descartada. */
  protocolo: number;
  codigo: string;
  jogo: string;
  criadaEm: number;
  /** Última entrada ou ação; usada para decidir quando apagar a sala. */
  ultimaAtividade: number;
  /** Na ordem em que entraram. Ninguém sai da lista enquanto a sala existe. */
  jogadores: JogadorSalvo[];
  proximoJogador: number;
  estado: unknown;
  /** Aumenta a cada mudança no estado ou nos jogadores. */
  versao: number;
}

export function criarRegistro(codigo: string, jogo: string, regras: RegrasOnline, agora: number): RegistroDaSala {
  return {
    protocolo: PROTOCOLO,
    codigo,
    jogo,
    criadaEm: agora,
    ultimaAtividade: agora,
    jogadores: [],
    proximoJogador: 1,
    estado: regras.inicial(),
    versao: 1,
  };
}

/* ---------------------------------------------------------------- Entrar */

/** Como alguém entrou: pela chave guardada, retomando pelo nome o lugar de um desconectado, ou novo. */
export type ComoEntrou = 'chave' | 'nome' | 'novo';

export type ResultadoDeEntrar =
  | { ok: true; registro: RegistroDaSala; jogadorId: string; como: ComoEntrou }
  | { ok: false; motivo: 'nome-invalido' | 'nomeEmUso' | 'cheia' };

/**
 * Decide quem é quem chega (docs/fase-1-salas.md, 4.2):
 *   1. chave conhecida            → é esse jogador                         (`como: 'chave'`)
 *   2. nome de um desconectado    → retoma o lugar dele (com a chave nova) (`como: 'nome'`)
 *   3. nome de um conectado       → recusa: nome em uso
 *   4. senão                      → jogador novo, se couber               (`como: 'novo'`)
 *
 * `conectados`: ids com conexão viva, sem contar a conexão que está entrando.
 */
export function entrar(
  registro: RegistroDaSala,
  pedido: { nome: string; chave: string },
  conectados: ReadonlySet<string>,
  agora: number,
): ResultadoDeEntrar {
  const pelaChave = registro.jogadores.find((j) => j.chave === pedido.chave);
  if (pelaChave) {
    return { ok: true, jogadorId: pelaChave.id, como: 'chave', registro: { ...registro, ultimaAtividade: agora } };
  }

  if (!nomeValido(pedido.nome)) return { ok: false, motivo: 'nome-invalido' };
  const nome = limparNome(pedido.nome);

  const peloNome = registro.jogadores.find((j) => mesmoNome(j.nome, nome));
  if (peloNome) {
    if (conectados.has(peloNome.id)) return { ok: false, motivo: 'nomeEmUso' };
    return {
      ok: true,
      jogadorId: peloNome.id,
      como: 'nome',
      registro: {
        ...registro,
        ultimaAtividade: agora,
        jogadores: registro.jogadores.map((j) => (j.id === peloNome.id ? { ...j, chave: pedido.chave } : j)),
      },
    };
  }

  if (registro.jogadores.length >= LIMITES.jogadores) return { ok: false, motivo: 'cheia' };

  const novo: JogadorSalvo = { id: `j${registro.proximoJogador}`, nome, chave: pedido.chave };
  return {
    ok: true,
    jogadorId: novo.id,
    como: 'novo',
    registro: {
      ...registro,
      ultimaAtividade: agora,
      jogadores: [...registro.jogadores, novo],
      proximoJogador: registro.proximoJogador + 1,
      versao: registro.versao + 1,
    },
  };
}

/**
 * O texto do `nomeEmUso` em jogos com `presencaImporta`. Quem retoma pelo nome o lugar
 * de um desconectado fica com a chave nova; quando o aparelho antigo tenta voltar, a
 * chave dele não vale mais e o nome já está conectado. A sala não guarda chaves antigas,
 * então o mesmo texto vale para quem escolhe o nome de alguém que está na sala.
 * Usa o nome como está guardado (não como foi digitado).
 */
export function mensagemDeNomeEmUso(registro: RegistroDaSala, nome: string): string {
  const quem = registro.jogadores.find((j) => mesmoNome(j.nome, nome))?.nome ?? limparNome(nome);
  return `Alguém entrou como ${quem}. Se não foi você, avise a mesa.`;
}

/**
 * O aviso que a sala manda a todos quando `jogador`, que já existia, entra de novo (só
 * em jogos com `presencaImporta`). `foraDesde`: o de antes de ele entrar; sem registro
 * dele lá, a sala nem chegou a vê-lo fora e `foraMs` é 0.
 */
export function avisoDeVolta(
  jogador: string,
  como: 'chave' | 'nome',
  foraDesde: Readonly<Record<string, number>>,
  agora: number,
): AvisoDeVolta {
  const desde = foraDesde[jogador];
  return { tipo: 'voltou', jogador, como, foraMs: desde === undefined ? 0 : Math.max(0, agora - desde) };
}

/**
 * Quem volta pela mesma conexão (o "voltei" do celular, `{ t: 'presenca' }`) depois de a
 * sala já tê-lo visto fora: a conexão não fechou, mas venceu (o celular dormiu sem
 * avisar) e a mesa chegou a vê-lo ○. Também é "voltou", pela chave. `foraDesdeGravado`:
 * o da chave `foraDesde`, lido antes de renovar o sinal (o ping que o celular manda junto
 * com o "voltei" já renovou o sinal, então recalcular daria "nunca saiu"). `null`: a sala
 * não o tinha visto fora (o caso comum: só voltou para a tela), nada a anunciar.
 */
export function avisoDeVoltaPelaPresenca(
  jogador: string,
  foraDesdeGravado: Readonly<Record<string, number>>,
  agora: number,
): AvisoDeVolta | null {
  return Object.hasOwn(foraDesdeGravado, jogador) ? avisoDeVolta(jogador, 'chave', foraDesdeGravado, agora) : null;
}

/* ---------------------------------------------------------------- Agir */

export type ResultadoDeAgir =
  | { ok: true; registro: RegistroDaSala }
  /** `inesperado`: a regra quebrou (bug), não foi uma recusa normal. */
  | { ok: false; mensagem: string; inesperado?: unknown };

/** `foraDesde`: só em jogos com `presencaImporta` (ver `foraDesdeAtualizado`); vai em `ctx.jogadores`. */
export function agir(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  autor: string,
  entrada: unknown,
  conectados: ReadonlySet<string>,
  agora: number,
  aleatorio: () => number,
  foraDesde: Readonly<Record<string, number>> = {},
): ResultadoDeAgir {
  try {
    const acao = regras.lerAcao(entrada);
    const jogadores = listaDeJogadores(registro, conectados, foraDesde);
    const estado = regras.aplicar(registro.estado, acao, { autor, jogadores, agora, aleatorio });
    // Um estado que quebra a visão de alguém nunca chega a ser gravado: a ação é recusada.
    for (const jogador of jogadores) regras.visao(estado, jogador.id, jogadores, agora);
    return { ok: true, registro: { ...registro, estado, ultimaAtividade: agora, versao: registro.versao + 1 } };
  } catch (erro) {
    if (erro instanceof AcaoInvalida) return { ok: false, mensagem: erro.message };
    return { ok: false, mensagem: 'Algo deu errado com essa ação.', inesperado: erro };
  }
}

/* ---------------------------------------------------------------- Relógio da sala */

/**
 * Quando as regras pedem para a sala agir sozinha (ms, relógio do servidor);
 * `null` se não pedem nada. Uma regra que quebra ou devolve lixo conta como `null`.
 */
export function prazoDe(registro: RegistroDaSala, regras: RegrasOnline): number | null {
  if (!regras.prazo) return null;
  try {
    const prazo = regras.prazo(registro.estado);
    return typeof prazo === 'number' && Number.isFinite(prazo) ? prazo : null;
  } catch {
    return null;
  }
}

/**
 * Se o prazo chegou, aplica a `ACAO_DO_PRAZO` em nome da sala, com a mesma
 * conferência das visões de qualquer ação. `null`: nada a fazer (sem prazo, ou
 * ainda não chegou). A ação da sala não conta como atividade: um jogo que
 * reagenda o prazo para sempre não impede a limpeza de uma sala abandonada.
 */
export function aplicarPrazo(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  conectados: ReadonlySet<string>,
  agora: number,
  aleatorio: () => number,
  foraDesde: Readonly<Record<string, number>> = {},
): ResultadoDeAgir | null {
  const prazo = prazoDe(registro, regras);
  if (prazo === null || agora < prazo) return null;
  const resultado = agir(registro, regras, AUTOR_DA_SALA, ACAO_DO_PRAZO, conectados, agora, aleatorio, foraDesde);
  if (!resultado.ok) return resultado;
  return { ok: true, registro: { ...resultado.registro, ultimaAtividade: registro.ultimaAtividade } };
}

/** O que o alarme precisa saber da presença (só em jogos com `presencaImporta`). */
export interface PresencaDoAlarme {
  /** Quem está ○ e desde quando (ver `foraDesdeAtualizado`). */
  foraDesde: Readonly<Record<string, number>>;
  /** O último sinal (`max(último ping, entrada)`) de cada conexão viva. */
  sinais: readonly number[];
  /** `toleranciaDe(regras)`. */
  tolerancia: number;
}

/**
 * Quando armar o alarme (a sala tem um só): o menor entre o prazo do jogo e a
 * próxima conferência de limpeza. Prazo vencido toca já, a não ser que seja o
 * `prazoTentado` (o alarme acabou de tentar e a regra recusou ou não o mudou):
 * esse fica de fora, senão o alarme tocaria sem parar.
 *
 * Com `presenca` e `presencaImporta`, um terceiro motivo, a conferência de presença:
 * o vencimento do sinal de cada conexão viva (`sinal + SINAL_VALIDO_MS`: o celular que
 * some sem avisar) e o fim da tolerância de quem está ○ (`foraDesde + tolerância`). Só
 * contam os que ainda estão por vir: os que já passaram foram conferidos. Sem `presenca`
 * ou sem a flag, é exatamente o de antes.
 */
export function proximoAlarme(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  proximaLimpeza: number,
  agora: number,
  prazoTentado: number | null = null,
  presenca?: PresencaDoAlarme,
): number {
  let quando = proximaLimpeza;
  const prazo = prazoDe(registro, regras);
  if (prazo !== null && !(prazo === prazoTentado && prazo <= agora)) quando = Math.min(Math.max(prazo, agora), proximaLimpeza);
  if (!presenca || !regras.presencaImporta) return quando;
  const vencimentos = [
    ...presenca.sinais.map((sinal) => sinal + SINAL_VALIDO_MS),
    ...Object.values(presenca.foraDesde).map((desde) => desde + presenca.tolerancia),
  ];
  for (const vence of vencimentos) if (vence > agora && vence < quando) quando = vence;
  return quando;
}

/* ---------------------------------------------------------------- Presença */

/** A tolerância de saída das regras (ms); 0 se não definem ou definem algo sem sentido. */
export function toleranciaDe(regras: RegrasOnline): number {
  const tolerancia = regras.toleranciaDeSaidaMs;
  return typeof tolerancia === 'number' && Number.isFinite(tolerancia) && tolerancia > 0 ? tolerancia : 0;
}

/**
 * Quem está ○ e desde quando (só em jogos com `presencaImporta`; a sala guarda à parte,
 * na chave `foraDesde`). `sinais`: o último sinal (`max(último ping, entrada)`) de cada
 * jogador com conexão aberta, viva ou não. Para cada jogador da sala:
 *   - conexão viva (sinal há menos de `SINAL_VALIDO_MS`): está ●, sai da lista (voltou);
 *   - já estava na lista: fica com a hora de antes (a primeira em que saiu);
 *   - conexão aberta mas vencida (o celular sumiu sem avisar): fora desde o último sinal,
 *     não desde a hora em que a sala notou. Assim ele para a mesa em 60 s, não em 60 + 15;
 *   - nenhuma conexão (fechou agora, ou a sala perdeu as conexões numa atualização):
 *     fora desde `agora`.
 * Quem não é jogador da sala sai da lista.
 */
export function foraDesdeAtualizado(
  registro: RegistroDaSala,
  foraDesde: Readonly<Record<string, number>>,
  sinais: Readonly<Record<string, number>>,
  agora: number,
): Record<string, number> {
  const atualizado: Record<string, number> = {};
  for (const { id } of registro.jogadores) {
    const sinal = Object.hasOwn(sinais, id) ? sinais[id] : undefined;
    if (sinal !== undefined && agora - sinal < SINAL_VALIDO_MS) continue;
    if (Object.hasOwn(foraDesde, id)) atualizado[id] = foraDesde[id];
    else atualizado[id] = sinal ?? agora;
  }
  return atualizado;
}

/**
 * A presença como saiu numa transmissão (a sala guarda a última, na chave `presenca`):
 * quem estava ● e quem estava fora além da tolerância. Quem está ○ e ainda na
 * tolerância é o resto. Listas em ordem, para comparar.
 */
export interface PresencaTransmitida {
  conectados: string[];
  fora: string[];
}

/** A presença que sairia agora. `conectados`: os ids com conexão viva. */
export function presencaTransmitida(
  conectados: ReadonlySet<string>,
  foraDesde: Readonly<Record<string, number>>,
  agora: number,
  tolerancia: number,
): PresencaTransmitida {
  const fora = Object.keys(foraDesde).filter((id) => !conectados.has(id) && agora - foraDesde[id] >= tolerancia);
  return { conectados: [...conectados].sort(), fora: fora.sort() };
}

/**
 * Se a presença mudou desde a última transmissão (`anterior`; sem ela, como se ninguém
 * estivesse): alguém entrou, saiu ou passou da tolerância. É o que faz o alarme
 * transmitir de novo. `atual`: os ids com conexão viva agora.
 */
export function presencaMudou(
  anterior: PresencaTransmitida | undefined,
  atual: ReadonlySet<string>,
  foraDesde: Readonly<Record<string, number>>,
  agora: number,
  tolerancia: number,
): boolean {
  const agoraTransmitiria = presencaTransmitida(atual, foraDesde, agora, tolerancia);
  const antes = anterior ?? { conectados: [], fora: [] };
  return !mesmaLista(antes.conectados, agoraTransmitiria.conectados) || !mesmaLista(antes.fora, agoraTransmitiria.fora);
}

function mesmaLista(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/* ---------------------------------------------------------------- Mensagens efêmeras */

/** A janela (deslizante) do limite `porMinuto`. Só o que cai nela fica no histórico. */
const JANELA_DO_LIMITE_MS = 60_000;

/**
 * Limite de taxa das mensagens efêmeras de uma conexão. `historico`: quando (ms)
 * chegaram as mensagens aceitas antes, da mais antiga para a mais nova.
 *   - Por minuto: no máximo `porMinuto` aceitas em qualquer janela de 60 s.
 *   - Rajada e intervalo (balde de fichas): o balde começa cheio, com `rajada` fichas;
 *     cada mensagem gasta uma e uma ficha volta a cada `intervaloMs`.
 * Devolve o histórico novo (só o último minuto, com `agora` no fim), ou `null` se a
 * mensagem de `agora` estoura o limite (o histórico de antes continua valendo).
 */
export function limiteDeTaxa(historico: readonly number[], agora: number, limite: LimiteDeEfemeros): number[] | null {
  const recentes = historico.filter((em) => agora - em < JANELA_DO_LIMITE_MS);
  if (recentes.length >= limite.porMinuto) return null;
  // O balde contado em ms de espera (inteiros, sem erro de arredondamento): cada ficha vale `intervaloMs`.
  const cheio = limite.rajada * limite.intervaloMs;
  let saldo = cheio;
  let anterior = -Infinity;
  for (const em of recentes) {
    saldo = Math.min(cheio, saldo + Math.max(0, em - anterior)) - limite.intervaloMs;
    anterior = em;
  }
  saldo = Math.min(cheio, saldo + Math.max(0, agora - anterior));
  if (saldo < limite.intervaloMs) return null;
  return [...recentes, agora];
}

export type ResultadoDeEfemero =
  | { ok: true; dados: unknown; historico: number[] }
  /** `inesperado`: a regra quebrou (bug), não foi uma recusa normal. */
  | { ok: false; mensagem: string; inesperado?: unknown };

/**
 * Decide uma mensagem efêmera (arremesso, emoji) de `autor`: jogo sem `lerEfemero`
 * recusa, entrada recusada pelas regras recusa, limite de taxa estourado recusa.
 * Aceita, devolve o que repassar a todos os conectados e o histórico novo da conexão.
 * O registro não muda: a mensagem não é gravada, não muda a `versao` nem conta como
 * atividade. `historico`: o da conexão que mandou (ver `limiteDeTaxa`). `foraDesde`:
 * só em jogos com `presencaImporta`; vai nos jogadores entregues às regras.
 */
export function efemeroDe(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  autor: string,
  entrada: unknown,
  conectados: ReadonlySet<string>,
  agora: number,
  historico: readonly number[],
  foraDesde: Readonly<Record<string, number>> = {},
): ResultadoDeEfemero {
  if (!regras.lerEfemero) return { ok: false, mensagem: 'Este jogo não aceita mensagens rápidas.' };
  let dados: unknown;
  try {
    dados = regras.lerEfemero(entrada, registro.estado, autor, listaDeJogadores(registro, conectados, foraDesde));
  } catch (erro) {
    if (erro instanceof AcaoInvalida) return { ok: false, mensagem: erro.message };
    return { ok: false, mensagem: 'Algo deu errado com essa mensagem.', inesperado: erro };
  }
  const novoHistorico = limiteDeTaxa(historico, agora, regras.limiteDeEfemeros ?? LIMITE_DE_EFEMEROS);
  if (!novoHistorico) return { ok: false, mensagem: 'Calma! Espere um pouquinho antes de mandar outra.' };
  return { ok: true, dados, historico: novoHistorico };
}

/* ---------------------------------------------------------------- O que cada um vê */

/**
 * Os jogadores como as regras e os celulares os veem. `foraDesde` (só em jogos com
 * `presencaImporta`): vira `Jogador.foraDesde`, só para quem está ○; sem ele, a lista
 * é a de sempre.
 */
export function listaDeJogadores(
  registro: RegistroDaSala,
  conectados: ReadonlySet<string>,
  foraDesde: Readonly<Record<string, number>> = {},
): Jogador[] {
  return registro.jogadores.map(({ id, nome }) => {
    if (conectados.has(id)) return { id, nome, conectado: true };
    return Object.hasOwn(foraDesde, id) ? { id, nome, conectado: false, foraDesde: foraDesde[id] } : { id, nome, conectado: false };
  });
}

export function infoDaSala(registro: RegistroDaSala, jogadores: Jogador[]): InfoDaSala {
  return { codigo: registro.codigo, jogo: registro.jogo, jogadores };
}

/** A mensagem de estado para um jogador: só o que ele pode ver. `agora`: relógio do servidor. */
export function estadoPara(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  jogadorId: string,
  jogadores: Jogador[],
  agora: number,
): MensagemDaSala {
  return {
    t: 'estado',
    versao: registro.versao,
    agora,
    sala: infoDaSala(registro, jogadores),
    visao: regras.visao(registro.estado, jogadorId, jogadores, agora),
  };
}
