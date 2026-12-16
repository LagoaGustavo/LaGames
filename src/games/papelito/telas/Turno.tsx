/**
 * O turno (design, tela 13): a palavra na zona sagrada, Acertou no polegar,
 * Pular separado, Voltar logo depois de um pulo, e o cronômetro em fases
 * (calma → aviso → alerta → crítico → TEMPO!). O tempo restante é calculado
 * pelo relógio (o da sala, em vários celulares), nunca contando tiques.
 *
 * Em vários celulares, só quem dá a dica vê esta tela (e ouve o crescendo do
 * cronômetro, decisão C). Os outros veem o cronômetro grande (TurnoDeFora).
 */
import { useEffect, useRef, useState } from 'react';
import { Bilhete, CORES_DOS_TIMES, Simbolo, classeDoTime, soltarParticulas } from '../componentes';
import { FORMATOS, NOMES_DOS_TIMES, acertos, jogador, nomeDaRodada, papelito, sequenciaAtual } from '../consultas';
import { usePapelito } from '../contexto';
import { formatoDaRodada, placar, turnoAtual, type Fase } from '../regras';
import { agendarCronometro, tocar, vibrar } from '../som';

type FaseDoCronometro = 'calma' | 'aviso' | 'alerta' | 'critico' | 'zero';

const TRAVA_ENTRE_TOQUES_MS = 250;
const TRAVA_CARTA_NOVA_MS = 150;
const CONGELAR_NO_ZERO_MS = 200;

function faseDoCronometro(restanteMs: number, totalMs: number): FaseDoCronometro {
  const avisoMs = Math.min(20_000, totalMs / 3);
  if (restanteMs <= 0) return 'zero';
  if (restanteMs <= 5_000) return 'critico';
  if (restanteMs <= 10_000) return 'alerta';
  if (avisoMs > 10_000 && restanteMs <= avisoMs) return 'aviso';
  return 'calma';
}

export function Turno() {
  const { papel } = usePapelito();
  return papel === 'dica' ? <TurnoDaDica /> : <TurnoDeFora />;
}

/** Online: depois de mandar um toque para uma carta, outro toque nela espera a resposta da sala. */
const ESPERA_DA_SALA_MS = 1200;

function TurnoDaDica() {
  const { estado, enviar, abrirPausa, online, agora } = usePapelito();
  const fase = estado.fase as Extract<Fase, { tipo: 'turno' }>;
  const turno = turnoAtual(estado)!;
  const quem = jogador(estado, turno.jogador)!;
  const atual = papelito(estado, estado.pote[0]);
  const pulado = fase.pulado ? papelito(estado, fase.pulado) : undefined;
  const totalMs = estado.config.tempo * 1000;

  const [restanteMs, setRestanteMs] = useState(() => fase.fimEm - agora());
  const [congelado, setCongelado] = useState(false);
  const [selo, setSelo] = useState<string | null>(null);
  const tira = useRef<HTMLDivElement>(null);
  const botaoAcertou = useRef<HTMLButtonElement>(null);
  const ultimoToque = useRef(0);
  const cartaEntrouEm = useRef(agora());
  const enviouZero = useRef(false);
  // Online: a carta que já recebeu um toque (até a sala responder, a tela ainda a mostra).
  const tocada = useRef<{ id: string; em: number } | null>(null);

  // Relógio: atualiza o número só quando o segundo muda; a tira anima sozinha.
  useEffect(() => {
    let ultimoSegundo = Math.ceil((fase.fimEm - agora()) / 1000);
    let timerDoZero: ReturnType<typeof setTimeout> | undefined;
    const intervalo = setInterval(() => {
      const r = fase.fimEm - agora();
      const segundo = Math.ceil(r / 1000);
      if (segundo !== ultimoSegundo) {
        ultimoSegundo = segundo;
        setRestanteMs(r);
        if (segundo <= 5 && segundo > 0) vibrar('critico');
      }
      if (r <= 0 && !enviouZero.current) {
        enviouZero.current = true;
        setRestanteMs(0);
        setCongelado(true);
        vibrar('tempo');
        // Congela um instante (o "impacto"), depois o turno acaba.
        // (Se a pausa chegar antes, a regra já encerra o turno e este timer é limpo.)
        timerDoZero = setTimeout(() => enviar({ tipo: 'tempoEsgotado' }), CONGELAR_NO_ZERO_MS);
      }
    }, 100);
    return () => {
      clearInterval(intervalo);
      clearTimeout(timerDoZero);
    };
  }, [fase.fimEm, enviar, agora]);

  // Sons do cronômetro agendados no relógio do áudio; cancelados ao sair (pausa, fim).
  useEffect(() => agendarCronometro(Math.max(0, fase.fimEm - agora()), totalMs), [fase.fimEm, totalMs, agora]);

  // A tira de papel encolhe do ponto atual até zero (só transform).
  useEffect(() => {
    const restante = Math.max(0, fase.fimEm - agora());
    const animacao = tira.current?.animate([{ transform: `scaleX(${restante / totalMs})` }, { transform: 'scaleX(0)' }], { duration: restante, easing: 'linear', fill: 'forwards' });
    return () => animacao?.cancel();
  }, [fase.fimEm, totalMs, agora]);

  useEffect(() => {
    cartaEntrouEm.current = agora();
  }, [atual?.id, agora]);

  // A sala respondeu ao toque (a carta trocou ou o turno ganhou um lance; com uma carta só
  // no pote, pular a deixa na tela): libera a carta para o próximo toque.
  const lances = turno.lances.length;
  useEffect(() => {
    tocada.current = null;
  }, [atual?.id, lances]);

  useEffect(() => {
    if (!selo) return;
    const timer = setTimeout(() => setSelo(null), 900);
    return () => clearTimeout(timer);
  }, [selo]);

  const fc = faseDoCronometro(restanteMs, totalMs);
  const segundos = Math.max(0, Math.ceil(restanteMs / 1000));

  const podeTocar = () => {
    const agoraMs = agora();
    if (congelado || agoraMs - ultimoToque.current < TRAVA_ENTRE_TOQUES_MS) return false;
    // Online: esta carta já foi tocada e a sala ainda não respondeu (um segundo toque cairia
    // na mesma carta e seria recusado: "Essa palavra já passou").
    const t = tocada.current;
    if (online && atual && t && t.id === atual.id && agoraMs - t.em < ESPERA_DA_SALA_MS) return false;
    ultimoToque.current = agoraMs;
    return true;
  };

  /** Online, a ação leva o id da carta na tela (seção 3.3); no modo um celular, como sempre. */
  const naTela = (id: string | undefined) => {
    if (!online || !id) return {};
    tocada.current = { id, em: agora() };
    return { papelito: id };
  };

  const acertou = () => {
    if (!podeTocar() || agora() - cartaEntrouEm.current < TRAVA_CARTA_NOVA_MS) return;
    const sequencia = sequenciaAtual(turno) + 1;
    if (!enviar({ tipo: 'acertou', ...naTela(atual?.id) })) return;
    tocar('acerto', { tom: Math.min(sequencia - 1, 12) });
    vibrar('acerto');
    soltarParticulas(botaoAcertou.current, CORES_DOS_TIMES[turno.time]);
    if (sequencia === 3 || sequencia === 5 || sequencia === 8) {
      setSelo(`${sequencia} seguidas!`);
      tocar('selo');
    }
    if (estado.pote.length === 2 && fc !== 'critico') tocar('ultimo');
  };

  const pular = () => {
    if (!podeTocar() || !enviar({ tipo: 'pular', ...naTela(atual?.id) })) return;
    tocar('pular');
    vibrar('pular');
  };

  const voltar = () => {
    if (!podeTocar() || !enviar({ tipo: 'voltar', ...(online && pulado ? { papelito: pulado.id } : {}) })) return;
    tocar('voltar');
  };

  if (!atual) return null;
  const restantes = estado.pote.length;

  return (
    <div className={`pp-mao ${classeDoTime(turno.time)}`} style={{ padding: 6 }}>
      <div className="pp-vinheta" data-fase={fc === 'zero' ? 'critico' : fc} />
      <div className="pp-turno">
        <div className="pp-turno-topo">
          <span className="pp-selo-time" style={{ fontSize: '1.1rem' }}>
            <Simbolo time={turno.time} /> {quem.nome} · {placar(estado)[turno.time]}
          </span>
          <button type="button" className="pp-menu-botao" aria-label="Pausar" disabled={congelado} onClick={abrirPausa}>
            ⏸
          </button>
        </div>
        <div className="pp-turno-info">
          <span>{nomeDaRodada(estado)}</span>
          <span>{restantes <= 3 ? (restantes === 1 ? 'Último papelito!' : `${restantes} no pote`) : ''}</span>
          {pulado && (
            <button type="button" className="pp-voltar" onClick={voltar}>
              ⟲ {pulado.texto}
            </button>
          )}
        </div>

        <div className="pp-zona-sagrada">
          <Bilhete key={atual.id} estado={estado} papelito={atual} className="pp-entrar" />
        </div>

        {/* Sempre presente (invisível na calma): o espaço reservado não empurra os botões. */}
        <div className="pp-segundos" data-fase={fc === 'zero' ? 'critico' : fc} aria-live="off" style={{ visibility: fc === 'calma' ? 'hidden' : undefined }}>
          {fc === 'zero' ? 'TEMPO!' : segundos}
        </div>
        <div className="pp-cronometro" aria-label={`${segundos} segundos`}>
          <div className="pp-cronometro-tira" ref={tira} />
        </div>

        <div className="pp-acoes">
          <button type="button" className="pp-pular" disabled={congelado} onClick={pular}>
            Pular
          </button>
          <button type="button" ref={botaoAcertou} className="pp-acertou" disabled={congelado} onClick={acertou}>
            {selo && <span className="pp-selo-sequencia pp-entrar">{selo}</span>}
            ACERTOU
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Quem não dá a dica (vários celulares) */

/** Quando a buzina do TEMPO! tocou por último neste celular (o resumo não a repete). */
let buzinaEm = 0;

/** Toca a buzina do TEMPO! (em todos os celulares), uma vez só por fim de turno. */
export function buzinaDoTempo(): void {
  if (Date.now() - buzinaEm < 3000) return;
  buzinaEm = Date.now();
  tocar('buzina');
  vibrar('tempo');
}

/**
 * O time da vez adivinha; os outros fiscalizam (gritem "falta!"); quem entrou depois assiste.
 * Cronômetro grande, tira e vinheta na cor do time da vez, vibração nos 5 s finais, os
 * acertos do turno (com o efeito de acerto em cada celular) e a buzina no zero.
 * Nunca a palavra: a visão nem a traz.
 */
function TurnoDeFora() {
  const { estado, abrirPausa, papel, agora } = usePapelito();
  const fase = estado.fase as Extract<Fase, { tipo: 'turno' }>;
  const turno = turnoAtual(estado)!;
  const quem = jogador(estado, turno.jogador);
  const totalMs = estado.config.tempo * 1000;
  const feitos = acertos(turno).length;
  const regra = FORMATOS[formatoDaRodada(estado)];

  const [restanteMs, setRestanteMs] = useState(() => fase.fimEm - agora());
  const tira = useRef<HTMLDivElement>(null);
  const contador = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let ultimoSegundo = Math.ceil((fase.fimEm - agora()) / 1000);
    let zerou = false;
    const intervalo = setInterval(() => {
      const r = fase.fimEm - agora();
      const segundo = Math.ceil(r / 1000);
      if (segundo !== ultimoSegundo) {
        ultimoSegundo = segundo;
        setRestanteMs(r);
        if (segundo <= 5 && segundo > 0) vibrar('critico');
      }
      if (r <= 0 && !zerou) {
        zerou = true;
        setRestanteMs(0);
        buzinaDoTempo();
      }
    }, 100);
    return () => {
      clearInterval(intervalo);
      // O turno acabou um instante antes do zero deste relógio (quem dá a dica encerra com
      // até 300 ms de folga): a buzina toca mesmo assim. Pausado antes disso, não.
      if (!zerou && fase.fimEm - agora() < 350) buzinaDoTempo();
    };
  }, [fase.fimEm, agora]);

  useEffect(() => {
    const restante = Math.max(0, fase.fimEm - agora());
    const animacao = tira.current?.animate([{ transform: `scaleX(${restante / totalMs})` }, { transform: 'scaleX(0)' }], { duration: restante, easing: 'linear', fill: 'forwards' });
    return () => animacao?.cancel();
  }, [fase.fimEm, totalMs, agora]);

  // Efeito de acerto em cada celular (o som sobe com a sequência, como no de quem dá a dica).
  const vistos = useRef(feitos);
  useEffect(() => {
    if (feitos > vistos.current) {
      tocar('acerto', { tom: Math.min(sequenciaAtual(turno) - 1, 12) });
      vibrar('acerto');
      soltarParticulas(contador.current, CORES_DOS_TIMES[turno.time]);
    }
    vistos.current = feitos;
  }, [feitos, turno]);

  const fc = faseDoCronometro(restanteMs, totalMs);
  const segundos = Math.max(0, Math.ceil(restanteMs / 1000));
  const restantes = estado.pote.length;
  const chamada =
    papel === 'adivinha' ? 'Adivinhem!' : papel === 'fiscaliza' ? 'Fiscalizem: gritem falta!' : `Vez do ${NOMES_DOS_TIMES[turno.time]}`;

  return (
    <div className={`pp-sala ${classeDoTime(turno.time)}`} style={{ gap: 14 }}>
      <div className="pp-vinheta" data-fase={fc === 'zero' ? 'critico' : fc} />
      {papel !== 'assiste' && (
        <button type="button" className="pp-menu-botao" style={{ position: 'absolute', top: 12, right: 12 }} aria-label="Pausar para todos" disabled={fc === 'zero'} onClick={abrirPausa}>
          ⏸
        </button>
      )}
      <span className="pp-selo-time" style={{ fontSize: '1.1rem' }}>
        <Simbolo time={turno.time} /> {quem?.nome ?? '?'} dá a dica · {placar(estado)[turno.time]}
      </span>
      <p className="pp-subtitulo">{nomeDaRodada(estado)}</p>
      <h1 className="pp-titulo" style={{ color: papel === 'adivinha' ? 'var(--time)' : undefined }}>
        {chamada}
      </h1>
      <div className="pp-relogio-grande" data-fase={fc === 'zero' ? 'critico' : fc} aria-live="off">
        {fc === 'zero' ? 'TEMPO!' : segundos}
      </div>
      <div className="pp-cronometro" style={{ width: '100%', maxWidth: 420 }} aria-label={`${segundos} segundos`}>
        <div className="pp-cronometro-tira" ref={tira} />
      </div>
      <span ref={contador} className="pp-contador">
        <Simbolo time={turno.time} /> {feitos} {feitos === 1 ? 'acerto' : 'acertos'} neste turno
      </span>
      {restantes <= 3 && <p className="pp-subtitulo">{restantes === 1 ? 'Último papelito!' : `${restantes} no pote`}</p>}
      {papel !== 'adivinha' && (
        <p className="pp-subtitulo" style={{ maxWidth: 420 }}>
          {regra.nome} · Pode: {regra.pode} · Proibido: {regra.proibido}
        </p>
      )}
    </div>
  );
}
