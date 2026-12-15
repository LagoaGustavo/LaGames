/**
 * Uma sala = um Durable Object (um por código). Esta classe só cuida de
 * conexões, disco e do alarme de limpeza; quem decide é o motor
 * (src/core/sala/motor.ts). Desenho: docs/fase-1-salas.md, seção 3.
 */
import { DurableObject } from 'cloudflare:workers';
import {
  FECHAMENTO,
  LIMITES,
  MENSAGENS_DE_FECHAMENTO,
  PING,
  PONG,
  PROTOCOLO,
  SINAL_VALIDO_MS,
  lerMensagemDoCelular,
  type CodigoDeErro,
  type MensagemDaSala,
  type MotivoDoFechamento,
} from '../src/core/sala/contrato';
import { agir, criarRegistro, entrar, estadoPara, listaDeJogadores, type RegistroDaSala } from '../src/core/sala/motor';
import { regrasDe } from './jogos';

const CHAVE_DO_REGISTRO = 'sala';
/** De quanto em quanto tempo o alarme confere se a sala foi abandonada. */
const INTERVALO_DE_LIMPEZA_MS = 30 * 60_000;
/**
 * Sem ninguém conectado e sem nenhuma atividade por esse tempo, a sala é apagada.
 * Longo de propósito: celular bloqueado não manda sinal, e uma pausa para o
 * jantar no meio do jogo não pode apagar a partida.
 */
const SALA_ABANDONADA_MS = 6 * 60 * 60_000;

/** Guardado em cada conexão (sobrevive à hibernação). */
interface Anexo {
  jogadorId?: string;
  /** Quando a conexão abriu ou entrou: conta como sinal de vida até o primeiro ping. */
  desde: number;
}

export class Sala extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // O celular manda "ping"; a Cloudflare responde "pong" sem acordar a sala.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /* ------------------------------------------------------------ Chamadas do Worker (RPC) */

  /** Reserva este código para um jogo. `false` se a sala já está em uso. */
  async reservar(codigo: string, jogo: string): Promise<boolean> {
    if (this.ler()) return false;
    const regras = regrasDe(jogo);
    if (!regras) throw new Error(`Jogo sem regras online: ${jogo}`);
    this.gravar(criarRegistro(codigo, jogo, regras, Date.now()));
    await this.ctx.storage.setAlarm(Date.now() + INTERVALO_DE_LIMPEZA_MS);
    return true;
  }

  /** De qual jogo é a sala; `null` se ela não existe. Nunca cria nada. */
  async info(): Promise<{ jogo: string } | null> {
    const registro = this.ler();
    return registro ? { jogo: registro.jogo } : null;
  }

  /** Abre o WebSocket. Sempre aceita: as recusas vêm depois, com código de fechamento. */
  async fetch(): Promise<Response> {
    const [celular, servidor] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(servidor);
    servidor.serializeAttachment({ desde: Date.now() } satisfies Anexo);
    return new Response(null, { status: 101, webSocket: celular });
  }

  /* ------------------------------------------------------------ Eventos das conexões */

  async webSocketMessage(ws: WebSocket, mensagem: string | ArrayBuffer): Promise<void> {
    if (typeof mensagem !== 'string' || mensagem.length > LIMITES.mensagem) {
      return this.enviarErro(ws, 'mensagem-invalida', 'Mensagem inválida.');
    }
    const pedido = lerMensagemDoCelular(mensagem);
    if (!pedido) return this.enviarErro(ws, 'mensagem-invalida', 'Mensagem inválida.');

    const registro = this.ler();
    if (!registro) return this.fechar(ws, 'inexistente');

    const anexo = this.anexo(ws);
    const agora = Date.now();

    if (pedido.t === 'entrar') {
      if (pedido.protocolo !== PROTOCOLO) return this.fechar(ws, 'versao');
      if (anexo.jogadorId) return this.enviarErro(ws, 'mensagem-invalida', 'Você já entrou.');

      const resultado = entrar(registro, pedido, this.conectados(ws), agora);
      if (!resultado.ok) {
        if (resultado.motivo === 'nome-invalido') {
          // Fecha como "nome em uso" (o celular pede outro nome), mas com a mensagem certa.
          return this.fechar(ws, 'nomeEmUso', {
            codigo: 'nome-invalido',
            mensagem: `O nome precisa ter de 1 a ${LIMITES.nome} letras.`,
          });
        }
        return this.fechar(ws, resultado.motivo);
      }

      ws.serializeAttachment({ jogadorId: resultado.jogadorId, desde: agora } satisfies Anexo);
      // A conexão nova vence: qualquer outra deste jogador (aba antiga, conexão zumbi) é fechada.
      for (const outra of this.ctx.getWebSockets()) {
        if (outra !== ws && this.anexo(outra).jogadorId === resultado.jogadorId) this.fechar(outra, 'substituida');
      }
      this.gravar(resultado.registro);
      this.enviar(ws, { t: 'bem-vindo', jogadorId: resultado.jogadorId });
      return this.transmitir(resultado.registro);
    }

    if (!anexo.jogadorId) return this.enviarErro(ws, 'precisa-entrar', 'Entre na sala primeiro.');

    if (pedido.t === 'presenca') {
      // Sinal de vida que acorda a sala: renova e avisa todos de que esta pessoa está ● de novo.
      ws.serializeAttachment({ ...anexo, desde: agora } satisfies Anexo);
      return this.transmitir(registro);
    }

    // pedido.t === 'acao'
    const regras = regrasDe(registro.jogo);
    if (!regras) return this.enviarErro(ws, 'acao-invalida', 'Jogo indisponível.');

    const resultado = agir(registro, regras, anexo.jogadorId, pedido.acao, this.conectados(), agora, Math.random);
    if (!resultado.ok) {
      if (resultado.inesperado) console.error(`Regra de "${registro.jogo}" falhou:`, resultado.inesperado);
      return this.enviarErro(ws, 'acao-invalida', resultado.mensagem);
    }
    this.gravar(resultado.registro);
    this.transmitir(resultado.registro);
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.aoDesconectar(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.aoDesconectar(ws);
  }

  /* ------------------------------------------------------------ Limpeza */

  /** Alarme sempre armado: apaga a sala quando ninguém está nela nem mexeu nela há horas. */
  async alarm(): Promise<void> {
    const registro = this.ler();
    if (!registro) return;
    const agora = Date.now();
    const alguemConectado = this.conectados().size > 0;
    const atividadeRecente = agora - registro.ultimaAtividade < SALA_ABANDONADA_MS;
    if (alguemConectado || atividadeRecente) {
      await this.ctx.storage.setAlarm(agora + INTERVALO_DE_LIMPEZA_MS);
      return;
    }
    for (const ws of this.ctx.getWebSockets()) this.fechar(ws, 'inexistente');
    await this.ctx.storage.deleteAll();
  }

  /* ------------------------------------------------------------ Auxiliares */

  /**
   * O registro da sala, se ela existe e ainda serve. Uma sala gravada por outra
   * versão do protocolo (as regras mudaram num deploy) ou de um jogo que saiu do
   * servidor é descartada: para os celulares, ela acabou (4004).
   */
  private ler(): RegistroDaSala | undefined {
    const registro = this.ctx.storage.kv.get<RegistroDaSala>(CHAVE_DO_REGISTRO);
    if (registro && (registro.protocolo !== PROTOCOLO || !regrasDe(registro.jogo))) {
      this.ctx.storage.kv.delete(CHAVE_DO_REGISTRO);
      return undefined;
    }
    return registro;
  }

  private gravar(registro: RegistroDaSala): void {
    this.ctx.storage.kv.put(CHAVE_DO_REGISTRO, registro);
  }

  private anexo(ws: WebSocket): Anexo {
    return (ws.deserializeAttachment() as Anexo | null) ?? { desde: 0 };
  }

  /**
   * Ids com uma conexão viva: aberta e com sinal (ping ou entrada) recente.
   * Uma conexão zumbi (celular sumiu sem avisar) deixa de contar sozinha.
   */
  private conectados(ignorar?: WebSocket): Set<string> {
    const agora = Date.now();
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === ignorar || ws.readyState !== WebSocket.OPEN) continue;
      const { jogadorId, desde } = this.anexo(ws);
      if (!jogadorId) continue;
      const ultimoPing = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
      if (agora - Math.max(ultimoPing, desde) < SINAL_VALIDO_MS) ids.add(jogadorId);
    }
    return ids;
  }

  /** Manda a cada jogador conectado a sua visão do estado. */
  private transmitir(registro: RegistroDaSala, ignorar?: WebSocket): void {
    const regras = regrasDe(registro.jogo);
    if (!regras) return;
    const jogadores = listaDeJogadores(registro, this.conectados(ignorar));
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === ignorar || ws.readyState !== WebSocket.OPEN) continue;
      const { jogadorId } = this.anexo(ws);
      if (!jogadorId) continue;
      try {
        this.enviar(ws, estadoPara(registro, regras, jogadorId, jogadores));
      } catch (erro) {
        // Bug na visão do jogo: os outros jogadores continuam recebendo.
        console.error(`Visão de "${registro.jogo}" falhou para ${jogadorId}:`, erro);
      }
    }
  }

  private aoDesconectar(ws: WebSocket): void {
    try {
      ws.close(1000, 'fechada'); // completa o fechamento do lado do servidor
    } catch {
      // já estava fechada
    }
    const registro = this.ler();
    if (registro && this.anexo(ws).jogadorId) this.transmitir(registro, ws); // os outros veem o ○
  }

  private enviar(ws: WebSocket, mensagem: MensagemDaSala): void {
    try {
      ws.send(JSON.stringify(mensagem));
    } catch {
      // conexão caindo: o celular vai reconectar e receber o estado completo
    }
  }

  private enviarErro(ws: WebSocket, codigo: CodigoDeErro, mensagem: string): void {
    this.enviar(ws, { t: 'erro', codigo, mensagem });
  }

  /** Fecha com um código definitivo (4xxx): o celular não tenta reconectar. */
  private fechar(
    ws: WebSocket,
    motivo: MotivoDoFechamento,
    erro: { codigo: CodigoDeErro; mensagem: string } = { codigo: motivo, mensagem: MENSAGENS_DE_FECHAMENTO[motivo] },
  ): void {
    this.enviarErro(ws, erro.codigo, erro.mensagem);
    try {
      ws.close(FECHAMENTO[motivo], motivo);
    } catch {
      // já estava fechada
    }
  }
}
