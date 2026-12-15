/**
 * Conexão de um celular com uma sala (docs/fase-1-salas.md, 4.3 e 4.4).
 *
 * - Reconecta sozinho quando a rede cai (0,5 s, 1 s, 2 s... até 8 s).
 * - Manda `ping` a cada 25 s; sem `pong` em 10 s, dá a conexão como morta.
 * - Ao voltar para o app ou para a internet, confere a conexão na hora (3 s).
 * - Fechamentos 4000–4999 são definitivos: não reconecta, mostra o motivo.
 * - Nunca reenvia ações: o estado completo que chega corrige a tela.
 */
import type { EstadoDaSala, Sala } from '../core/jogo';
import {
  FECHAMENTO,
  INTERVALO_PING_MS,
  MENSAGENS_DE_FECHAMENTO,
  PING,
  PONG,
  PROTOCOLO,
  fechamentoDefinitivo,
  motivoDoFechamento,
  type MensagemDaSala,
  type MotivoDoFechamento,
} from '../core/sala/contrato';

const ESPERAS_DE_RECONEXAO_MS = [500, 1_000, 2_000, 4_000, 8_000];
/** Uma conexão que não abre nesse prazo (rede trocando, por exemplo) é refeita. */
const PRAZO_PARA_ABRIR_MS = 10_000;
const PRAZO_DO_PONG_MS = 10_000;
const PRAZO_AO_VOLTAR_MS = 3_000;

export interface OpcoesDoCliente {
  codigo: string;
  nome: string;
  chave: string;
}

export class ClienteDaSala<Visao = unknown> implements Sala<Visao> {
  readonly codigo: string;
  atual: EstadoDaSala<Visao> = {
    status: 'conectando',
    eu: null,
    jogo: null,
    jogadores: [],
    visao: null,
    fim: null,
    aviso: null,
  };

  private readonly opcoes: OpcoesDoCliente;
  private readonly ouvintes = new Set<() => void>();
  private socket: WebSocket | null = null;
  private tentativas = 0;
  private fechadoDePropósito = false;
  /** Mensagem do `erro` que antecede um fechamento definitivo. */
  private mensagemDoFim: string | undefined;
  private timerReconexao: ReturnType<typeof setTimeout> | undefined;
  private timerAbertura: ReturnType<typeof setTimeout> | undefined;
  private timerPing: ReturnType<typeof setInterval> | undefined;
  private timerPong: ReturnType<typeof setTimeout> | undefined;
  /** Quando a conexão atual começou a abrir. */
  private abertaEm = 0;
  /** Último aviso de presença ("voltei"). */
  private presencaEm = 0;

  constructor(opcoes: OpcoesDoCliente) {
    this.opcoes = opcoes;
    this.codigo = opcoes.codigo;
  }

  /* ------------------------------------------------------------ Interface Sala */

  assinar = (aoMudar: () => void): (() => void) => {
    this.ouvintes.add(aoMudar);
    return () => this.ouvintes.delete(aoMudar);
  };

  enviar(acao: unknown): void {
    if (this.socket?.readyState === WebSocket.OPEN && this.atual.eu) {
      this.socket.send(JSON.stringify({ t: 'acao', acao }));
    } else {
      this.avisar('Sem conexão com a sala. Tente de novo em instantes.');
    }
  }

  /* ------------------------------------------------------------ Ciclo de vida */

  conectar(): void {
    this.fechadoDePropósito = false;
    document.addEventListener('visibilitychange', this.aoVoltar);
    window.addEventListener('pageshow', this.aoVoltar);
    window.addEventListener('online', this.aoVoltar);
    this.abrir();
  }

  /** Sai de propósito: não reconecta mais. */
  fechar(): void {
    this.fechadoDePropósito = true;
    document.removeEventListener('visibilitychange', this.aoVoltar);
    window.removeEventListener('pageshow', this.aoVoltar);
    window.removeEventListener('online', this.aoVoltar);
    clearTimeout(this.timerReconexao);
    const socket = this.socket;
    this.descartarSocket();
    socket?.close(1000, 'saiu');
  }

  /** Depois de "aberta em outro lugar": toma a vaga de volta, de propósito. */
  usarAqui(): void {
    this.tentativas = 0;
    this.mensagemDoFim = undefined;
    this.atualizar({ status: 'conectando', fim: null });
    this.abrir();
  }

  /* ------------------------------------------------------------ Conexão */

  private abrir(): void {
    clearTimeout(this.timerReconexao);
    const anterior = this.socket;
    this.descartarSocket();
    anterior?.close(); // uma conexão presa abrindo, substituída por esta
    const protocolo = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocolo}//${window.location.host}/api/salas/${encodeURIComponent(this.codigo)}/ws`);
    this.socket = ws;
    this.abertaEm = Date.now();
    this.timerAbertura = setTimeout(() => this.derrubar(ws), PRAZO_PARA_ABRIR_MS);

    ws.onopen = () => {
      if (this.socket !== ws) return;
      clearTimeout(this.timerAbertura);
      const { nome, chave } = this.opcoes;
      ws.send(JSON.stringify({ t: 'entrar', protocolo: PROTOCOLO, nome, chave }));
      this.timerPing = setInterval(() => this.conferir(ws, PRAZO_DO_PONG_MS), INTERVALO_PING_MS);
    };
    ws.onmessage = (evento) => {
      if (this.socket === ws && typeof evento.data === 'string') this.receber(evento.data);
    };
    ws.onclose = (evento) => {
      if (this.socket !== ws) return; // conexão antiga, já substituída
      this.descartarSocket();
      this.aoFechar(evento.code);
    };
  }

  private receber(dados: string): void {
    if (dados === PONG) {
      clearTimeout(this.timerPong);
      return;
    }
    let mensagem: MensagemDaSala;
    try {
      mensagem = JSON.parse(dados) as MensagemDaSala;
    } catch {
      return;
    }
    switch (mensagem.t) {
      case 'bem-vindo':
        this.tentativas = 0;
        this.atualizar({ eu: mensagem.jogadorId });
        break;
      case 'estado':
        this.atualizar({
          status: 'conectado',
          jogo: mensagem.sala.jogo,
          jogadores: mensagem.sala.jogadores,
          visao: mensagem.visao as Visao,
        });
        break;
      case 'erro':
        if (Object.hasOwn(FECHAMENTO, mensagem.codigo) || mensagem.codigo === 'nome-invalido') {
          this.mensagemDoFim = mensagem.mensagem; // o fechamento definitivo vem logo em seguida
        } else {
          this.avisar(mensagem.mensagem);
        }
        break;
    }
  }

  private aoFechar(codigo: number): void {
    if (this.fechadoDePropósito) return;

    if (fechamentoDefinitivo(codigo)) {
      const motivo: MotivoDoFechamento = motivoDoFechamento(codigo) ?? 'inexistente';
      this.atualizar({
        status: 'encerrada',
        fim: { motivo, mensagem: this.mensagemDoFim ?? MENSAGENS_DE_FECHAMENTO[motivo] },
      });
      this.mensagemDoFim = undefined;
      return;
    }

    this.atualizar({ status: 'reconectando' });
    const espera = ESPERAS_DE_RECONEXAO_MS[Math.min(this.tentativas, ESPERAS_DE_RECONEXAO_MS.length - 1)];
    this.tentativas++;
    this.timerReconexao = setTimeout(() => this.abrir(), espera);
  }

  /** Manda um ping; sem pong no prazo, a conexão é dada como morta e é refeita. */
  private conferir(ws: WebSocket, prazo: number): void {
    if (this.socket !== ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(PING);
    clearTimeout(this.timerPong);
    this.timerPong = setTimeout(() => this.derrubar(ws), prazo);
  }

  /** Dá a conexão como morta (sem resposta) e reconecta, como numa queda de rede. */
  private derrubar(ws: WebSocket): void {
    if (this.socket !== ws) return;
    this.descartarSocket();
    ws.close();
    this.aoFechar(1006);
  }

  /** Voltou para o app ou para a internet: não confia na conexão antiga. */
  private aoVoltar = (): void => {
    if (document.visibilityState === 'hidden' || this.fechadoDePropósito || this.atual.status === 'encerrada') return;
    const ws = this.socket;
    if (ws?.readyState === WebSocket.OPEN) {
      this.conferir(ws, PRAZO_AO_VOLTAR_MS);
      // Avisa a sala que voltei: o ping sozinho não acorda a sala, e os outros (e eu
      // mesmo) continuariam me vendo como ○. Uma vez só, mesmo que vários eventos cheguem juntos.
      if (this.atual.eu && Date.now() - this.presencaEm > PRAZO_AO_VOLTAR_MS) {
        this.presencaEm = Date.now();
        ws.send(JSON.stringify({ t: 'presenca' }));
      }
    } else if (!ws || Date.now() - this.abertaEm > PRAZO_AO_VOLTAR_MS) {
      // Esperando a próxima tentativa, ou uma conexão presa abrindo: tenta já.
      // (O prazo evita abrir duas vezes quando pageshow e visibilitychange chegam juntos.)
      this.tentativas = 0;
      this.abrir();
    }
  };

  /** Esquece a conexão atual (os eventos dela passam a ser ignorados). */
  private descartarSocket(): void {
    clearTimeout(this.timerAbertura);
    clearInterval(this.timerPing);
    clearTimeout(this.timerPong);
    this.socket = null;
  }

  /* ------------------------------------------------------------ Estado */

  private avisar(mensagem: string): void {
    this.atualizar({ aviso: { mensagem, em: Date.now() } });
  }

  private atualizar(mudanca: Partial<EstadoDaSala<Visao>>): void {
    this.atual = { ...this.atual, ...mudanca };
    for (const ouvinte of this.ouvintes) ouvinte();
  }
}
