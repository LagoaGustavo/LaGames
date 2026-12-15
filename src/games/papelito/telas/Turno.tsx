/**
 * O turno (design, tela 13): a palavra na zona sagrada, Acertou no polegar,
 * Pular separado, Voltar logo depois de um pulo, e o cronômetro em fases
 * (calma → aviso → alerta → crítico → TEMPO!). O tempo restante é calculado
 * pelo relógio, nunca contando tiques.
 */
import { useEffect, useRef, useState } from 'react';
import { Bilhete, CORES_DOS_TIMES, Simbolo, classeDoTime, soltarParticulas } from '../componentes';
import { jogador, nomeDaRodada, papelito, sequenciaAtual } from '../consultas';
import { usePapelito } from '../contexto';
import { placar, turnoAtual, type Fase } from '../regras';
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
  const { estado, enviar, abrirPausa } = usePapelito();
  const fase = estado.fase as Extract<Fase, { tipo: 'turno' }>;
  const turno = turnoAtual(estado)!;
  const quem = jogador(estado, turno.jogador)!;
  const atual = papelito(estado, estado.pote[0]);
  const pulado = fase.pulado ? papelito(estado, fase.pulado) : undefined;
  const totalMs = estado.config.tempo * 1000;

  const [restanteMs, setRestanteMs] = useState(() => fase.fimEm - Date.now());
  const [congelado, setCongelado] = useState(false);
  const [selo, setSelo] = useState<string | null>(null);
  const tira = useRef<HTMLDivElement>(null);
  const botaoAcertou = useRef<HTMLButtonElement>(null);
  const ultimoToque = useRef(0);
  const cartaEntrouEm = useRef(Date.now());
  const enviouZero = useRef(false);

  // Relógio: atualiza o número só quando o segundo muda; a tira anima sozinha.
  useEffect(() => {
    let ultimoSegundo = Math.ceil((fase.fimEm - Date.now()) / 1000);
    let timerDoZero: ReturnType<typeof setTimeout> | undefined;
    const intervalo = setInterval(() => {
      const r = fase.fimEm - Date.now();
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
  }, [fase.fimEm, enviar]);

  // Sons do cronômetro agendados no relógio do áudio; cancelados ao sair (pausa, fim).
  useEffect(() => agendarCronometro(Math.max(0, fase.fimEm - Date.now()), totalMs), [fase.fimEm, totalMs]);

  // A tira de papel encolhe do ponto atual até zero (só transform).
  useEffect(() => {
    const restante = Math.max(0, fase.fimEm - Date.now());
    const animacao = tira.current?.animate([{ transform: `scaleX(${restante / totalMs})` }, { transform: 'scaleX(0)' }], { duration: restante, easing: 'linear', fill: 'forwards' });
    return () => animacao?.cancel();
  }, [fase.fimEm, totalMs]);

  useEffect(() => {
    cartaEntrouEm.current = Date.now();
  }, [atual?.id]);

  useEffect(() => {
    if (!selo) return;
    const timer = setTimeout(() => setSelo(null), 900);
    return () => clearTimeout(timer);
  }, [selo]);

  const fc = faseDoCronometro(restanteMs, totalMs);
  const segundos = Math.max(0, Math.ceil(restanteMs / 1000));

  const podeTocar = () => {
    const agora = Date.now();
    if (congelado || agora - ultimoToque.current < TRAVA_ENTRE_TOQUES_MS) return false;
    ultimoToque.current = agora;
    return true;
  };

  const acertou = () => {
    if (!podeTocar() || Date.now() - cartaEntrouEm.current < TRAVA_CARTA_NOVA_MS) return;
    const sequencia = sequenciaAtual(turno) + 1;
    if (!enviar({ tipo: 'acertou' })) return;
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
    if (!podeTocar() || !enviar({ tipo: 'pular' })) return;
    tocar('pular');
    vibrar('pular');
  };

  const voltar = () => {
    if (!podeTocar() || !enviar({ tipo: 'voltar' })) return;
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
