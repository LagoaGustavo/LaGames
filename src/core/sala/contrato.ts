/**
 * Contrato das salas online, compartilhado entre o celular e o servidor
 * (docs/fase-1-salas.md, seções 4 e 5).
 *
 * Este arquivo roda nos dois lados: nada de DOM, React ou APIs só de navegador.
 */

/* ---------------------------------------------------------------- Constantes */

/**
 * Versão do protocolo. Aumentar à mão sempre que mudar o formato das mensagens
 * ou das ações/visões de algum jogo online: celulares com o app antigo são
 * avisados e se atualizam, em vez de conversar errado com o servidor novo.
 */
export const PROTOCOLO = 2;

/**
 * Autor das ações que a própria sala aplica no relógio dela (ex.: o fim de um turno),
 * sem ninguém tocar em nada. Nunca é o id de um jogador (esses são `j1`, `j2`...).
 */
export const AUTOR_DA_SALA = 'sala';

/** A ação que a sala aplica quando chega o `prazo` pedido pelas regras. */
export const ACAO_DO_PRAZO = { tipo: 'prazo' } as const;

export const LIMITES = {
  jogadores: 16,
  nome: 20,
  /** Tamanho máximo de uma mensagem do celular, em caracteres. */
  mensagem: 8192,
} as const;

export const PING = 'ping';
export const PONG = 'pong';

/** O celular manda `ping` a cada 25 s (a Cloudflare responde `pong` sem acordar a sala). */
export const INTERVALO_PING_MS = 25_000;
/** Sem ping por mais que isso, o servidor não conta o jogador como conectado (●). */
export const SINAL_VALIDO_MS = 60_000;

/** Fechamentos com código 4000–4999 querem dizer "não tente reconectar" (seção 4.4). */
export const FECHAMENTO = {
  substituida: 4001,
  inexistente: 4004,
  nomeEmUso: 4009,
  cheia: 4013,
  versao: 4026,
} as const;

export type MotivoDoFechamento = keyof typeof FECHAMENTO;

export const MENSAGENS_DE_FECHAMENTO: Record<MotivoDoFechamento, string> = {
  substituida: 'Esta vaga foi aberta em outra aba ou aparelho.',
  inexistente: 'Essa sala não existe mais.',
  nomeEmUso: 'Já tem alguém com esse nome na sala.',
  cheia: 'A sala está cheia.',
  versao: 'O app foi atualizado.',
};

export function fechamentoDefinitivo(codigo: number): boolean {
  return codigo >= 4000 && codigo <= 4999;
}

export function motivoDoFechamento(codigo: number): MotivoDoFechamento | undefined {
  return (Object.keys(FECHAMENTO) as MotivoDoFechamento[]).find((motivo) => FECHAMENTO[motivo] === codigo);
}

/* ---------------------------------------------------------------- Jogadores */

export interface Jogador {
  id: string;
  nome: string;
  conectado: boolean;
}

/** Apara e junta espaços repetidos. O resultado é o nome guardado e mostrado. */
export function limparNome(nome: string): string {
  return nome.trim().replace(/\s+/g, ' ');
}

export function nomeValido(nome: string): boolean {
  const limpo = limparNome(nome);
  return limpo.length >= 1 && limpo.length <= LIMITES.nome;
}

/** Dois nomes são o mesmo quando iguais ignorando maiúsculas e espaços extras. */
export function mesmoNome(a: string, b: string): boolean {
  return limparNome(a).toLocaleLowerCase('pt-BR') === limparNome(b).toLocaleLowerCase('pt-BR');
}

export function codigoValido(codigo: string): boolean {
  return /^\d{4}$/.test(codigo);
}

/* ---------------------------------------------------------------- Regras de um jogo */

/** O que a regra sabe sobre a ação que está aplicando. */
export interface Contexto {
  /** Id de quem fez a ação. */
  autor: string;
  /** Todos os jogadores da sala, na ordem em que entraram. */
  jogadores: readonly Jogador[];
  /** Relógio do servidor (ms). Nunca use Date.now() direto nas regras. */
  agora: number;
  /** Número em [0, 1) para sorteios. Nunca use Math.random() direto nas regras. */
  aleatorio: () => number;
}

/** Lance para recusar uma ação. A mensagem chega ao celular de quem tentou. */
export class AcaoInvalida extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'AcaoInvalida';
  }
}

/**
 * As regras de um jogo online. Funções puras: sem rede, sem tela, sem relógio
 * ou sorteio próprios (vêm do Contexto). O mesmo código roda no servidor e,
 * no modo de um aparelho, no celular.
 */
export interface RegrasOnline<Estado = unknown, Acao = unknown, Visao = unknown> {
  /** Estado de uma sala recém-criada. */
  inicial(): Estado;
  /** Valida o que veio da rede e devolve uma ação tipada; lança AcaoInvalida se não servir. */
  lerAcao(entrada: unknown): Acao;
  /** Aplica a ação e devolve o novo estado (sem modificar o anterior); lança AcaoInvalida para recusar. */
  aplicar(estado: Estado, acao: Acao, ctx: Contexto): Estado;
  /** O que o jogador `para` pode ver do estado (informação escondida fica de fora). */
  visao(estado: Estado, para: string, jogadores: readonly Jogador[]): Visao;
  /**
   * Opcional. Quando (relógio do servidor, ms) a sala deve aplicar sozinha a
   * `ACAO_DO_PRAZO`, com o autor `AUTOR_DA_SALA` — por exemplo, o fim de um turno
   * mesmo que o celular de quem joga tenha caído. `null`: nada agendado.
   * As regras recebem a ação por `lerAcao`/`aplicar` como qualquer outra e devem
   * conferir de novo se o prazo chegou (o alarme pode atrasar, nunca adiantar).
   */
  prazo?(estado: Estado): number | null;
}

/** Só ajuda o editor a checar as regras. Não faz nada em tempo de execução. */
export function definirRegras<Estado, Acao, Visao>(regras: RegrasOnline<Estado, Acao, Visao>): RegrasOnline<Estado, Acao, Visao> {
  return regras;
}

/* ---------------------------------------------------------------- Mensagens */

export type MensagemDoCelular =
  | { t: 'entrar'; protocolo: number; nome: string; chave: string }
  | { t: 'acao'; acao: unknown }
  /**
   * "Voltei" (o app voltou para a tela). O ping não acorda a sala, então sem
   * isso os outros continuariam vendo esta pessoa como ○ até alguém agir.
   */
  | { t: 'presenca' };

export interface InfoDaSala {
  codigo: string;
  jogo: string;
  jogadores: Jogador[];
}

export type CodigoDeErro =
  | 'mensagem-invalida'
  | 'acao-invalida'
  | 'precisa-entrar'
  | 'nome-invalido'
  | MotivoDoFechamento;

export type MensagemDaSala =
  | { t: 'bem-vindo'; jogadorId: string }
  /** `agora`: relógio do servidor no envio, para o celular acertar o dele (cronômetros). */
  | { t: 'estado'; versao: number; agora: number; sala: InfoDaSala; visao: unknown }
  | { t: 'erro'; codigo: CodigoDeErro; mensagem: string };

/** Lê uma mensagem do celular; `undefined` se não for válida. Usado pelo servidor. */
export function lerMensagemDoCelular(texto: string): MensagemDoCelular | undefined {
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return undefined;
  }
  if (typeof dados !== 'object' || dados === null) return undefined;
  const m = dados as Record<string, unknown>;
  if (m.t === 'entrar') {
    if (typeof m.protocolo !== 'number' || typeof m.nome !== 'string' || typeof m.chave !== 'string') return undefined;
    if (m.chave.length < 8 || m.chave.length > 64) return undefined;
    return { t: 'entrar', protocolo: m.protocolo, nome: m.nome, chave: m.chave };
  }
  if (m.t === 'acao' && 'acao' in m) return { t: 'acao', acao: m.acao };
  if (m.t === 'presenca') return { t: 'presenca' };
  return undefined;
}
