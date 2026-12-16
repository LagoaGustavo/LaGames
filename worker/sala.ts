/**
 * Uma sala = um Durable Object (um por código). Esta classe só cuida de
 * conexões, disco e do alarme (limpeza e prazo do jogo); quem decide é o motor
 * (src/core/sala/motor.ts). Desenho: docs/fase-1-salas.md, seção 3, e
 * docs/fase-3-papelito.md, seção 2 (relógio da sala).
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
  type RegrasOnline,
} from '../src/core/sala/contrato';
import {
  agir,
  aplicarPrazo,
  criarRegistro,
  entrar,
  estadoPara,
  listaDeJogadores,
  prazoDe,
  proximoAlarme,
  type RegistroDaSala,
} from '../src/core/sala/motor';
import { regrasDe } from './jogos';

const CHAVE_DO_REGISTRO = 'sala';
/**
 * Quando (ms) a próxima conferência de limpeza deve rodar. Guardada à parte porque
 * o alarme (um só por sala) também toca nos prazos do jogo, e esses toques não
 * podem mudar o ritmo da limpeza. Faltando, a conferência roda no próximo toque.
 */
const CHAVE_DA_LIMPEZA = 'limpeza';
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
    const agora = Date.now();
    const registro = criarRegistro(codigo, jogo, regras, agora);
    this.gravar(registro);
    this.ctx.storage.kv.put(CHAVE_DA_LIMPEZA, agora + INTERVALO_DE_LIMPEZA_MS);
    await this.armarAlarme(registro, regras);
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
      this.transmitir(resultado.registro);
      const regras = regrasDe(resultado.registro.jogo);
      if (regras) await this.armarAlarme(resultado.registro, regras);
      return;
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
    await this.armarAlarme(resultado.registro, regras); // a ação pode ter mudado o prazo
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    this.aoDesconectar(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.aoDesconectar(ws);
  }

  /* ------------------------------------------------------------ Alarme: limpeza e prazo */

  /**
   * Alarme sempre armado, no menor entre a próxima limpeza e o prazo do jogo.
   * - Limpeza (a cada 30 min, pelo horário guardado): apaga a sala quando ninguém
   *   está nela nem mexeu nela há horas. Um toque do prazo não a adianta nem atrasa.
   * - Prazo: se chegou, a sala aplica a ação do prazo, grava e transmite.
   */
  async alarm(): Promise<void> {
    const registro = this.ler();
    if (!registro) return;
    const regras = regrasDe(registro.jogo);
    if (!regras) return;
    const agora = Date.now();

    const proximaLimpeza = this.ctx.storage.kv.get<number>(CHAVE_DA_LIMPEZA);
    if (proximaLimpeza === undefined || agora >= proximaLimpeza) {
      const alguemConectado = this.conectados().size > 0;
      const atividadeRecente = agora - registro.ultimaAtividade < SALA_ABANDONADA_MS;
      if (!alguemConectado && !atividadeRecente) {
        for (const ws of this.ctx.getWebSockets()) this.fechar(ws, 'inexistente');
        await this.ctx.storage.deleteAll();
        return;
      }
      this.ctx.storage.kv.put(CHAVE_DA_LIMPEZA, agora + INTERVALO_DE_LIMPEZA_MS);
    }

    let atual = registro;
    let prazoTentado: number | null = null;
    const resultado = aplicarPrazo(registro, regras, this.conectados(), agora, Math.random);
    if (resultado) {
      prazoTentado = prazoDe(registro, regras);
      if (resultado.ok) {
        atual = resultado.registro;
        this.gravar(atual);
        this.transmitir(atual);
      } else if (resultado.inesperado) {
        console.error(`Prazo de "${registro.jogo}" falhou:`, resultado.inesperado);
      } else {
        console.warn(`Prazo de "${registro.jogo}" recusado: ${resultado.mensagem}`);
      }
    }
    await this.armarAlarme(atual, regras, prazoTentado, true);
  }

  /**
   * Arma o alarme no menor entre a próxima limpeza e o prazo do jogo. Chamado
   * depois de cada gravação que pode mudar o prazo. `prazoTentado`: o prazo que
   * o alarme acabou de tentar (não é armado de novo se continuar igual).
   * `dentroDoAlarme`: arma sempre (o alarme que está tocando já foi consumido).
   */
  private async armarAlarme(
    registro: RegistroDaSala,
    regras: RegrasOnline,
    prazoTentado: number | null = null,
    dentroDoAlarme = false,
  ): Promise<void> {
    const agora = Date.now();
    const proximaLimpeza = this.ctx.storage.kv.get<number>(CHAVE_DA_LIMPEZA) ?? agora;
    const quando = proximoAlarme(registro, regras, proximaLimpeza, agora, prazoTentado);
    if (dentroDoAlarme || (await this.ctx.storage.getAlarm()) !== quando) await this.ctx.storage.setAlarm(quando);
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
      this.ctx.storage.kv.delete(CHAVE_DA_LIMPEZA);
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
    const agora = Date.now(); // relógio do servidor, para os celulares acertarem o deles
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === ignorar || ws.readyState !== WebSocket.OPEN) continue;
      const { jogadorId } = this.anexo(ws);
      if (!jogadorId) continue;
      try {
        this.enviar(ws, estadoPara(registro, regras, jogadorId, jogadores, agora));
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
