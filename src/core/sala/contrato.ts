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

/**
 * Quanto cada conexão pode mandar de mensagens efêmeras (arremessos, emojis): até
 * `rajada` seguidas, depois uma a cada `intervaloMs`, e nunca mais que `porMinuto`
 * em 60 s. É a rede de segurança do servidor; o ritmo normal é o que o celular segura.
 * O histórico guarda só o último minuto: a conta é exata enquanto
 * `intervaloMs × porMinuto ≤ 60 s` (o padrão: 30 s). Com um intervalo mais lento, a
 * rajada pode deixar passar até `rajada` a mais por minuto.
 */
export interface LimiteDeEfemeros {
  intervaloMs: number;
  rajada: number;
  /** Até ~100: o histórico do último minuto vai no anexo da conexão, que tem 2 KB. */
  porMinuto: number;
}

/** O limite de quem não define `limiteDeEfemeros` (docs/jogos/truco-design.md, 7.7, mudança 4). */
export const LIMITE_DE_EFEMEROS: Readonly<LimiteDeEfemeros> = { intervaloMs: 1_500, rajada: 3, porMinuto: 20 };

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
  /**
   * Só em jogos com `presencaImporta`, e só para quem está ○: desde quando (relógio do
   * servidor, ms) está fora, isto é, desde que a última conexão fechou ou deixou de dar
   * sinal. Com isso as regras sabem se a tolerância de saída já passou.
   */
  foraDesde?: number;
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
  /**
   * O que o jogador `para` pode ver do estado (informação escondida fica de fora).
   * `agora`: relógio do servidor (ms), para a visão calcular, por exemplo, quem já
   * passou da tolerância de saída. Opcional: as regras que não precisam o ignoram.
   */
  visao(estado: Estado, para: string, jogadores: readonly Jogador[], agora?: number): Visao;
  /**
   * Opcional. Quando (relógio do servidor, ms) a sala deve aplicar sozinha a
   * `ACAO_DO_PRAZO`, com o autor `AUTOR_DA_SALA` — por exemplo, o fim de um turno
   * mesmo que o celular de quem joga tenha caído. `null`: nada agendado.
   * As regras recebem a ação por `lerAcao`/`aplicar` como qualquer outra e devem
   * conferir de novo se o prazo chegou (o alarme pode atrasar, nunca adiantar).
   */
  prazo?(estado: Estado): number | null;
  /**
   * Opcional. Valida uma mensagem efêmera (um arremesso, um emoji) e devolve o que a
   * sala repassa a todos os conectados; lança AcaoInvalida para recusar. Efêmera:
   * não passa por `aplicar`, não é gravada e não muda a `versao`. Jogo sem
   * `lerEfemero` recusa toda mensagem efêmera.
   */
  lerEfemero?(entrada: unknown, estado: Estado, autor: string, jogadores: readonly Jogador[]): unknown;
  /** Opcional. O limite de mensagens efêmeras por conexão; padrão `LIMITE_DE_EFEMEROS`. */
  limiteDeEfemeros?: LimiteDeEfemeros;
  /**
   * Opcional. O jogo depende de quem está na sala (ex.: o Truco para quando alguém sai).
   * Com `true`, a sala:
   *   - entrega `Jogador.foraDesde` de quem está ○ (guardado à parte, no armazenamento);
   *   - confere a presença sozinha no alarme e transmite de novo quando alguém entra, sai
   *     (inclusive o celular que some sem avisar, em até `SINAL_VALIDO_MS`) ou passa da
   *     `toleranciaDeSaidaMs`;
   *   - avisa todos quando alguém que já existia volta (efêmero `AvisoDeVolta`) e explica o
   *     `nomeEmUso` de quem perdeu a identidade ("Alguém entrou como D...").
   * Sem a flag, nada disso acontece.
   */
  presencaImporta?: boolean;
  /**
   * Opcional, só com `presencaImporta`: quantos ms depois de sair alguém passa a contar
   * como fora (ex.: 15 000 no Truco, para a tela bloqueada por um instante não parar a
   * mesa). A sala transmite de novo quando ela vence. Padrão: 0 (fora na hora).
   */
  toleranciaDeSaidaMs?: number;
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
  | { t: 'presenca' }
  /** Mensagem efêmera (arremesso, emoji): repassada a todos, sem mudar o estado (`RegrasOnline.lerEfemero`). */
  | { t: 'efemero'; dados: unknown };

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
  | { t: 'erro'; codigo: CodigoDeErro; mensagem: string }
  /**
   * Mensagem efêmera, para todos os conectados (quem mandou incluso). `de`: id de quem
   * mandou, ou `AUTOR_DA_SALA` quando é a própria sala; `em`: relógio do servidor.
   * O celular não guarda: quem reconecta não recebe as de antes. Celulares antigos
   * ignoram o tipo (por isso o `PROTOCOLO` não precisou subir).
   */
  | { t: 'efemero'; de: string; em: number; dados: unknown };

/**
 * Os `dados` do efêmero que a própria sala (`de: AUTOR_DA_SALA`) manda a todos quando
 * alguém que já existia entra de novo, ou volta pela mesma conexão depois de a sala tê-lo
 * visto fora (a conexão venceu: o celular dormiu sem fechar), só em jogos com
 * `presencaImporta`. É cortesia: o estado não depende dele.
 *   - `como`: pela chave guardada no aparelho, ou digitando o nome de quem estava fora;
 *   - `foraMs`: quanto tempo ficou fora (0 se a sala nem chegou a vê-lo fora).
 */
export interface AvisoDeVolta {
  tipo: 'voltou';
  jogador: string;
  como: 'chave' | 'nome';
  foraMs: number;
}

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
  if (m.t === 'efemero' && 'dados' in m) return { t: 'efemero', dados: m.dados };
  return undefined;
}
