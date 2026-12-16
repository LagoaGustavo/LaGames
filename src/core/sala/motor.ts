/**
 * Motor da sala: a lógica de entrar, retomar o lugar e aplicar ações,
 * separada do servidor (que só cuida de conexões e disco). Funções puras,
 * testadas em motor.test.ts sem precisar de servidor.
 */
import {
  ACAO_DO_PRAZO,
  AUTOR_DA_SALA,
  AcaoInvalida,
  LIMITES,
  PROTOCOLO,
  limparNome,
  mesmoNome,
  nomeValido,
  type InfoDaSala,
  type Jogador,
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

export type ResultadoDeEntrar =
  | { ok: true; registro: RegistroDaSala; jogadorId: string }
  | { ok: false; motivo: 'nome-invalido' | 'nomeEmUso' | 'cheia' };

/**
 * Decide quem é quem chega (docs/fase-1-salas.md, 4.2):
 *   1. chave conhecida            → é esse jogador
 *   2. nome de um desconectado    → retoma o lugar dele (com a chave nova)
 *   3. nome de um conectado       → recusa: nome em uso
 *   4. senão                      → jogador novo, se couber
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
    return { ok: true, jogadorId: pelaChave.id, registro: { ...registro, ultimaAtividade: agora } };
  }

  if (!nomeValido(pedido.nome)) return { ok: false, motivo: 'nome-invalido' };
  const nome = limparNome(pedido.nome);

  const peloNome = registro.jogadores.find((j) => mesmoNome(j.nome, nome));
  if (peloNome) {
    if (conectados.has(peloNome.id)) return { ok: false, motivo: 'nomeEmUso' };
    return {
      ok: true,
      jogadorId: peloNome.id,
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
    registro: {
      ...registro,
      ultimaAtividade: agora,
      jogadores: [...registro.jogadores, novo],
      proximoJogador: registro.proximoJogador + 1,
      versao: registro.versao + 1,
    },
  };
}

/* ---------------------------------------------------------------- Agir */

export type ResultadoDeAgir =
  | { ok: true; registro: RegistroDaSala }
  /** `inesperado`: a regra quebrou (bug), não foi uma recusa normal. */
  | { ok: false; mensagem: string; inesperado?: unknown };

export function agir(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  autor: string,
  entrada: unknown,
  conectados: ReadonlySet<string>,
  agora: number,
  aleatorio: () => number,
): ResultadoDeAgir {
  try {
    const acao = regras.lerAcao(entrada);
    const jogadores = listaDeJogadores(registro, conectados);
    const estado = regras.aplicar(registro.estado, acao, { autor, jogadores, agora, aleatorio });
    // Um estado que quebra a visão de alguém nunca chega a ser gravado: a ação é recusada.
    for (const jogador of jogadores) regras.visao(estado, jogador.id, jogadores);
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
): ResultadoDeAgir | null {
  const prazo = prazoDe(registro, regras);
  if (prazo === null || agora < prazo) return null;
  const resultado = agir(registro, regras, AUTOR_DA_SALA, ACAO_DO_PRAZO, conectados, agora, aleatorio);
  if (!resultado.ok) return resultado;
  return { ok: true, registro: { ...resultado.registro, ultimaAtividade: registro.ultimaAtividade } };
}

/**
 * Quando armar o alarme (a sala tem um só): o menor entre o prazo do jogo e a
 * próxima conferência de limpeza. Prazo vencido toca já, a não ser que seja o
 * `prazoTentado` (o alarme acabou de tentar e a regra recusou ou não o mudou):
 * esse fica de fora, senão o alarme tocaria sem parar.
 */
export function proximoAlarme(
  registro: RegistroDaSala,
  regras: RegrasOnline,
  proximaLimpeza: number,
  agora: number,
  prazoTentado: number | null = null,
): number {
  const prazo = prazoDe(registro, regras);
  if (prazo === null || (prazo === prazoTentado && prazo <= agora)) return proximaLimpeza;
  return Math.min(Math.max(prazo, agora), proximaLimpeza);
}

/* ---------------------------------------------------------------- O que cada um vê */

export function listaDeJogadores(registro: RegistroDaSala, conectados: ReadonlySet<string>): Jogador[] {
  return registro.jogadores.map(({ id, nome }) => ({ id, nome, conectado: conectados.has(id) }));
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
    visao: regras.visao(registro.estado, jogadorId, jogadores),
  };
}
