/**
 * Uma sala = um Durable Object (um por código). Esta classe só cuida de
 * conexões, disco e do alarme (limpeza, prazo do jogo e, nos jogos com
 * `presencaImporta`, conferência de presença); quem decide é o motor
 * (src/core/sala/motor.ts). Desenho: docs/fase-1-salas.md, seção 3,
 * docs/fase-3-papelito.md, seção 2 (relógio da sala), e docs/jogos/truco-design.md, 7.7.
 */
import { DurableObject } from 'cloudflare:workers';
import {
  AUTOR_DA_SALA,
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
  avisoDeVolta,
  avisoDeVoltaPelaPresenca,
  criarRegistro,
  efemeroDe,
  entrar,
  estadoPara,
  foraDesdeAtualizado,
  listaDeJogadores,
  mensagemDeNomeEmUso,
  prazoDe,
  presencaMudou,
  presencaTransmitida,
  proximoAlarme,
  toleranciaDe,
  type PresencaDoAlarme,
  type PresencaTransmitida,
  type RegistroDaSala,
} from '../src/core/sala/motor';
import { aleatorioSeguro } from '../src/core/sala/sorteio';
import { regrasDe } from './jogos';

const CHAVE_DO_REGISTRO = 'sala';
/**
 * Quando (ms) a próxima conferência de limpeza deve rodar. Guardada à parte porque
 * o alarme (um só por sala) também toca nos prazos do jogo, e esses toques não
 * podem mudar o ritmo da limpeza. Faltando, a conferência roda no próximo toque.
 */
const CHAVE_DA_LIMPEZA = 'limpeza';
/**
 * Só em jogos com `presencaImporta`. Quem está ○ e desde quando (`foraDesdeAtualizado`):
 * no armazenamento, não na memória, porque a sala hiberna. Fora do registro, que não
 * muda de formato (por isso o `PROTOCOLO` não precisou subir).
 */
const CHAVE_FORA_DESDE = 'foraDesde';
/** Só em jogos com `presencaImporta`. A presença da última transmissão (`PresencaTransmitida`). */
const CHAVE_DA_PRESENCA = 'presenca';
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
  /** Quando chegaram as mensagens efêmeras aceitas no último minuto (limite de taxa). */
  efemeros?: number[];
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

      const regras = regrasDe(registro.jogo);
      // Quem estava fora antes desta entrada (para o "voltou"); `{}` sem `presencaImporta`.
      const foraAntes = regras ? this.foraDesde(registro, regras) : {};
      const resultado = entrar(registro, pedido, this.conectados(ws), agora);
      if (!resultado.ok) {
        if (resultado.motivo === 'nome-invalido') {
          // Fecha como "nome em uso" (o celular pede outro nome), mas com a mensagem certa.
          return this.fechar(ws, 'nomeEmUso', {
            codigo: 'nome-invalido',
            mensagem: `O nome precisa ter de 1 a ${LIMITES.nome} letras.`,
          });
        }
        if (resultado.motivo === 'nomeEmUso' && regras?.presencaImporta) {
          // Quase sempre é o aparelho de quem teve o lugar retomado pelo nome: a chave dele não vale mais.
          return this.fechar(ws, 'nomeEmUso', { codigo: 'nomeEmUso', mensagem: mensagemDeNomeEmUso(registro, pedido.nome) });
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
      if (regras?.presencaImporta && resultado.como !== 'novo') {
        // "Fulano voltou": o jogo decide se mostra (pelo nome sempre; pela chave, se ficou fora bastante).
        const dados = avisoDeVolta(resultado.jogadorId, resultado.como, foraAntes, agora);
        this.transmitirEfemero({ t: 'efemero', de: AUTOR_DA_SALA, em: agora, dados });
      }
      if (regras) await this.armarAlarme(resultado.registro, regras);
      return;
    }

    if (!anexo.jogadorId) return this.enviarErro(ws, 'precisa-entrar', 'Entre na sala primeiro.');

    if (pedido.t === 'presenca') {
      const regras = regrasDe(registro.jogo);
      // Com `presencaImporta`: quem a sala já via fora, lido antes de renovar o sinal (para o "voltou").
      const foraAntes = regras?.presencaImporta ? (this.ctx.storage.kv.get<Record<string, number>>(CHAVE_FORA_DESDE) ?? {}) : {};
      // Sinal de vida que acorda a sala: renova e avisa todos de que esta pessoa está ● de novo.
      ws.serializeAttachment({ ...anexo, desde: agora } satisfies Anexo);
      this.transmitir(registro);
      if (regras?.presencaImporta) {
        // A conexão tinha vencido (celular dormindo sem fechar) e a mesa o viu fora: também é "voltou".
        const dados = avisoDeVoltaPelaPresenca(anexo.jogadorId, foraAntes, agora);
        if (dados) this.transmitirEfemero({ t: 'efemero', de: AUTOR_DA_SALA, em: agora, dados });
        // O sinal renovado vence mais tarde: a conferência de presença se arma de novo.
        await this.armarAlarme(registro, regras);
      }
      return;
    }

    const regras = regrasDe(registro.jogo);
    if (!regras) return this.enviarErro(ws, 'acao-invalida', 'Jogo indisponível.');

    if (pedido.t === 'efemero') {
      // Só repassa: não grava a sala, não muda a `versao`, não conta como atividade.
      const efemero = efemeroDe(
        registro,
        regras,
        anexo.jogadorId,
        pedido.dados,
        this.conectados(),
        agora,
        anexo.efemeros ?? [],
        this.foraDesde(registro, regras),
      );
      if (!efemero.ok) {
        if (efemero.inesperado) console.error(`Efêmero de "${registro.jogo}" falhou:`, efemero.inesperado);
        return this.enviarErro(ws, 'acao-invalida', efemero.mensagem);
      }
      ws.serializeAttachment({ ...anexo, efemeros: efemero.historico } satisfies Anexo);
      return this.transmitirEfemero({ t: 'efemero', de: anexo.jogadorId, em: agora, dados: efemero.dados });
    }

    // pedido.t === 'acao'
    const resultado = agir(
      registro,
      regras,
      anexo.jogadorId,
      pedido.acao,
      this.conectados(),
      agora,
      aleatorioSeguro,
      this.foraDesde(registro, regras),
    );
    if (!resultado.ok) {
      if (resultado.inesperado) console.error(`Regra de "${registro.jogo}" falhou:`, resultado.inesperado);
      return this.enviarErro(ws, 'acao-invalida', resultado.mensagem);
    }
    this.gravar(resultado.registro);
    this.transmitir(resultado.registro);
    await this.armarAlarme(resultado.registro, regras); // a ação pode ter mudado o prazo
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.aoDesconectar(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.aoDesconectar(ws);
  }

  /* ------------------------------------------------------------ Alarme: limpeza, prazo e presença */

  /**
   * Alarme sempre armado, no menor entre a próxima limpeza, o prazo do jogo e (só com
   * `presencaImporta`) a próxima conferência de presença.
   * - Limpeza (a cada 30 min, pelo horário guardado): apaga a sala quando ninguém
   *   está nela nem mexeu nela há horas. Um toque do prazo não a adianta nem atrasa.
   * - Prazo: se chegou, a sala aplica a ação do prazo, grava e transmite.
   * - Presença: grava quem ficou fora (conexão vencida) e transmite se alguém entrou,
   *   saiu ou passou da tolerância desde a última transmissão. Nenhum evento avisa a
   *   sala quando um celular some sem fechar a conexão (o ping vai pela auto-resposta e
   *   não a acorda): é esta conferência que nota.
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

    // Presença (`{}` sem `presencaImporta`): grava quem ficou fora desde a última vez.
    const foraDesde = this.foraDesde(registro, regras);
    let atual = registro;
    let prazoTentado: number | null = null;
    let transmitiu = false;
    const resultado = aplicarPrazo(registro, regras, this.conectados(), agora, aleatorioSeguro, foraDesde);
    if (resultado) {
      prazoTentado = prazoDe(registro, regras);
      if (resultado.ok) {
        atual = resultado.registro;
        this.gravar(atual);
        this.transmitir(atual);
        transmitiu = true;
      } else if (resultado.inesperado) {
        console.error(`Prazo de "${registro.jogo}" falhou:`, resultado.inesperado);
      } else {
        console.warn(`Prazo de "${registro.jogo}" recusado: ${resultado.mensagem}`);
      }
    }
    if (regras.presencaImporta && !transmitiu) {
      const anterior = this.ctx.storage.kv.get<PresencaTransmitida>(CHAVE_DA_PRESENCA);
      if (presencaMudou(anterior, this.conectados(), foraDesde, agora, toleranciaDe(regras))) this.transmitir(atual);
    }
    await this.armarAlarme(atual, regras, prazoTentado, true);
  }

  /**
   * Arma o alarme no menor entre a próxima limpeza, o prazo do jogo e (só com
   * `presencaImporta`) a próxima conferência de presença. Chamado depois de cada
   * gravação que pode mudar o prazo e, com a flag, de cada mudança de presença.
   * `prazoTentado`: o prazo que o alarme acabou de tentar (não é armado de novo se
   * continuar igual). `dentroDoAlarme`: arma sempre (o alarme que está tocando já foi
   * consumido). `ignorar`: a conexão que está fechando.
   */
  private async armarAlarme(
    registro: RegistroDaSala,
    regras: RegrasOnline,
    prazoTentado: number | null = null,
    dentroDoAlarme = false,
    ignorar?: WebSocket,
  ): Promise<void> {
    const agora = Date.now();
    const proximaLimpeza = this.ctx.storage.kv.get<number>(CHAVE_DA_LIMPEZA) ?? agora;
    const quando = proximoAlarme(registro, regras, proximaLimpeza, agora, prazoTentado, this.presencaDoAlarme(registro, regras, ignorar));
    if (dentroDoAlarme || (await this.ctx.storage.getAlarm()) !== quando) await this.ctx.storage.setAlarm(quando);
  }

  /* ------------------------------------------------------------ Presença (só com `presencaImporta`) */

  /**
   * Quem está ○ e desde quando; `{}` (sem ler nem gravar nada) para jogos sem
   * `presencaImporta`. Atualiza a chave `foraDesde`: grava quem acabou de ficar ○ (a
   * conexão fechou ou venceu) e apaga quem voltou. `ignorar`: a conexão que está fechando.
   */
  private foraDesde(registro: RegistroDaSala, regras: RegrasOnline, ignorar?: WebSocket): Record<string, number> {
    if (!regras.presencaImporta) return {};
    const gravado = this.ctx.storage.kv.get<Record<string, number>>(CHAVE_FORA_DESDE) ?? {};
    const atual = foraDesdeAtualizado(registro, gravado, this.sinais(ignorar), Date.now());
    const mudou =
      Object.keys(atual).length !== Object.keys(gravado).length ||
      Object.entries(atual).some(([id, desde]) => !Object.hasOwn(gravado, id) || gravado[id] !== desde);
    if (mudou) {
      if (Object.keys(atual).length > 0) this.ctx.storage.kv.put(CHAVE_FORA_DESDE, atual);
      else this.ctx.storage.kv.delete(CHAVE_FORA_DESDE);
    }
    return atual;
  }

  /** O que o alarme precisa saber da presença; `undefined` para jogos sem `presencaImporta`. */
  private presencaDoAlarme(registro: RegistroDaSala, regras: RegrasOnline, ignorar?: WebSocket): PresencaDoAlarme | undefined {
    if (!regras.presencaImporta) return undefined;
    const agora = Date.now();
    return {
      foraDesde: this.foraDesde(registro, regras, ignorar),
      sinais: Object.values(this.sinais(ignorar)).filter((sinal) => agora - sinal < SINAL_VALIDO_MS),
      tolerancia: toleranciaDe(regras),
    };
  }

  /**
   * O último sinal de cada jogador com conexão aberta, viva ou vencida (com duas
   * conexões abertas, a mais recente). É a conta de `conectados()`.
   */
  private sinais(ignorar?: WebSocket): Record<string, number> {
    const sinais: Record<string, number> = {};
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === ignorar || ws.readyState !== WebSocket.OPEN) continue;
      const { jogadorId } = this.anexo(ws);
      if (!jogadorId) continue;
      const sinal = this.sinalDe(ws);
      if (!Object.hasOwn(sinais, jogadorId) || sinal > sinais[jogadorId]) sinais[jogadorId] = sinal;
    }
    return sinais;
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
      this.ctx.storage.kv.delete(CHAVE_FORA_DESDE);
      this.ctx.storage.kv.delete(CHAVE_DA_PRESENCA);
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
      const { jogadorId } = this.anexo(ws);
      if (!jogadorId) continue;
      if (agora - this.sinalDe(ws) < SINAL_VALIDO_MS) ids.add(jogadorId);
    }
    return ids;
  }

  /** O último sinal de vida de uma conexão: o último ping ou, antes dele, a entrada. */
  private sinalDe(ws: WebSocket): number {
    const ultimoPing = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
    return Math.max(ultimoPing, this.anexo(ws).desde);
  }

  /**
   * Manda a cada jogador conectado a sua visão do estado. Com `presencaImporta`, os
   * jogadores levam o `foraDesde` e a presença transmitida fica guardada (para o alarme
   * saber se ela mudou).
   */
  private transmitir(registro: RegistroDaSala, ignorar?: WebSocket): void {
    const regras = regrasDe(registro.jogo);
    if (!regras) return;
    const conectados = this.conectados(ignorar);
    const foraDesde = this.foraDesde(registro, regras, ignorar);
    const jogadores = listaDeJogadores(registro, conectados, foraDesde);
    const agora = Date.now(); // relógio do servidor, para os celulares acertarem o deles
    if (regras.presencaImporta) {
      const tolerancia = toleranciaDe(regras);
      const anterior = this.ctx.storage.kv.get<PresencaTransmitida>(CHAVE_DA_PRESENCA);
      if (presencaMudou(anterior, conectados, foraDesde, agora, tolerancia)) {
        this.ctx.storage.kv.put(CHAVE_DA_PRESENCA, presencaTransmitida(conectados, foraDesde, agora, tolerancia));
      }
    }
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

  /** Manda uma mensagem efêmera igual a todos os que entraram (quem mandou incluso). */
  private transmitirEfemero(mensagem: Extract<MensagemDaSala, { t: 'efemero' }>): void {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState === WebSocket.OPEN && this.anexo(ws).jogadorId) this.enviar(ws, mensagem);
    }
  }

  private async aoDesconectar(ws: WebSocket): Promise<void> {
    try {
      ws.close(1000, 'fechada'); // completa o fechamento do lado do servidor
    } catch {
      // já estava fechada
    }
    const registro = this.ler();
    if (!registro || !this.anexo(ws).jogadorId) return;
    this.transmitir(registro, ws); // os outros veem o ○ (com `presencaImporta`, grava o `foraDesde`)
    // A tolerância de quem saiu vence daqui a pouco: o alarme confere de novo nessa hora.
    const regras = regrasDe(registro.jogo);
    if (regras?.presencaImporta) await this.armarAlarme(registro, regras, null, false, ws);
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
