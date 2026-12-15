/**
 * Peças comuns das telas do Papelito: papel dos jogadores, botão de segurar,
 * símbolos e placar dos times, partículas, confete e tela acesa.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { SIMBOLOS, classificacao, nomesDosAutores } from './consultas';
import type { EstadoDoPapelito, JogadorDoPapelito, Papelito, Time } from './regras';

/* ------------------------------------------------------------------ Papéis dos jogadores */

/** 12 tons pastel (tinta com 11,7 a 15,8:1 de contraste). */
const TONS = ['#FFF3D6', '#FFE680', '#FFC4DA', '#BFE0FF', '#C4F0C2', '#E0CCFF', '#FFCFA3', '#AEEEDF', '#E6F59A', '#FFD6CC', '#CFF3FF', '#F0D6FF'];
/** 4 tipos de papel, para quem não distingue bem as cores. */
const TEXTURAS = [
  '',
  'repeating-linear-gradient(transparent 0 26px, rgba(30,23,38,0.10) 26px 28px)',
  'linear-gradient(rgba(30,23,38,0.07) 1px, transparent 1px) 0 0 / 18px 18px, linear-gradient(90deg, rgba(30,23,38,0.07) 1px, transparent 1px) 0 0 / 18px 18px',
  'radial-gradient(rgba(30,23,38,0.14) 1.2px, transparent 1.4px) 0 0 / 14px 14px',
];

export function tomDoPapel(papel: number): string {
  return TONS[papel % TONS.length];
}

function fundo(papel: number): string {
  const textura = TEXTURAS[Math.floor(papel / TONS.length) % TEXTURAS.length];
  return textura ? `${textura}, ${tomDoPapel(papel)}` : tomDoPapel(papel);
}

/** Estilo de um papelito: o papel do autor, ou faixas com as cores de todos os autores. */
export function estiloDoPapelito(estado: EstadoDoPapelito, p: Papelito): CSSProperties {
  const papeis = p.autores.map((id) => estado.jogadores.find((j) => j.id === id)?.papel ?? 0);
  if (papeis.length <= 1) return { '--fundo-papel': fundo(papeis[0] ?? 0) } as CSSProperties;
  const faixa = 100 / papeis.length;
  const paradas = papeis.map((papel, i) => `${tomDoPapel(papel)} ${i * faixa}% ${(i + 1) * faixa}%`).join(', ');
  return { '--fundo-papel': `linear-gradient(120deg, ${paradas})` } as CSSProperties;
}

export function estiloDoJogador(j: JogadorDoPapelito): CSSProperties {
  return { '--fundo-papel': fundo(j.papel) } as CSSProperties;
}

export function Bilhete({ estado, papelito, autor = false, className = '' }: { estado: EstadoDoPapelito; papelito: Papelito; autor?: boolean; className?: string }) {
  return (
    <div className={`pp-bilhete ${className}`} style={estiloDoPapelito(estado, papelito)}>
      <div className="pp-palavra" data-longa={papelito.texto.length > 22 ? '' : undefined}>
        {papelito.texto}
      </div>
      {autor && <div className="pp-autor">de {nomesDosAutores(estado, papelito)}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Times */

export function Simbolo({ time, tamanho = '1em' }: { time: Time; tamanho?: string }) {
  return (
    <span className="pp-simbolo" style={{ fontSize: tamanho }} aria-hidden>
      {SIMBOLOS[time]}
    </span>
  );
}

export function classeDoTime(time: Time | undefined): string {
  return time ? `pp-time-${time}` : '';
}

/** Placar em barras, do primeiro ao último. `destaque` mostra quanto cada time fez agora. */
export function Placar({ estado, destaque }: { estado: EstadoDoPapelito; destaque?: Partial<Record<Time, number>> }) {
  return (
    <div className="pp-placar">
      {classificacao(estado).map(({ time, pontos }, i) => (
        <div key={time} className={`pp-barra pp-entrar ${classeDoTime(time)}`} style={{ animationDelay: `${i * 90}ms` }}>
          <Simbolo time={time} />
          <span>{destaque?.[time] ? `+${destaque[time]}` : ''}</span>
          <span>{pontos}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Segurar para confirmar */

/**
 * Botão "segure para...": um anel enche enquanto o dedo está apertado; soltar
 * antes cancela. Robusto a dedo mexendo (captura do ponteiro, sem rolagem,
 * sem menu de copiar). O gesto termina no soltar, que destrava o áudio.
 */
export function BotaoSegurar({ ms, aoConfirmar, children }: { ms: number; aoConfirmar: () => void; children: ReactNode }) {
  const anel = useRef<HTMLSpanElement>(null);
  const animacao = useRef<Animation | null>(null);
  // Quando o dedo desceu: o tempo segurado vem do relógio, não do fim da animação
  // (que pode atrasar num celular em economia de bateria).
  const desceuEm = useRef<number | null>(null);
  // Só o primeiro dedo conta: um segundo dedo no botão é ignorado.
  const dedo = useRef<number | null>(null);

  const cancelar = () => {
    animacao.current?.cancel();
    animacao.current = null;
    desceuEm.current = null;
    dedo.current = null;
  };

  useEffect(() => cancelar, []);

  return (
    <button
      type="button"
      className="pp-segurar"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (dedo.current !== null) return;
        dedo.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId); // o dedo pode escorregar sem soltar o botão
        } catch {
          // ponteiro já solto: segue sem a captura
        }
        desceuEm.current = performance.now();
        animacao.current = anel.current?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' }) ?? null;
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== dedo.current) return;
        const confirmou = desceuEm.current !== null && performance.now() - desceuEm.current >= ms;
        cancelar();
        if (confirmou) aoConfirmar();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId === dedo.current) cancelar();
      }}
      onKeyDown={(e) => {
        // Teclado (acessibilidade): Enter ou espaço confirmam.
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          aoConfirmar();
        }
      }}
    >
      <span className="pp-segurar-anel" ref={anel} />
      <span>{children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ Partículas e confete */

/** 8 a 14 partículas na cor do time saindo de um elemento (nunca sobre a palavra). */
export function soltarParticulas(origem: HTMLElement | null, cor: string): void {
  // As partículas vivem no body (fora do .pp): conferem aqui o "movimento reduzido".
  if (!origem || movimentoReduzidoNaTela()) return;
  const caixa = origem.getBoundingClientRect();
  const quantidade = 8 + Math.floor(Math.random() * 7);
  for (let i = 0; i < quantidade; i++) {
    const p = document.createElement('span');
    p.className = 'pp-particula';
    p.style.background = cor;
    p.style.left = `${caixa.left + caixa.width / 2}px`;
    p.style.top = `${caixa.top + caixa.height * 0.3}px`;
    document.body.appendChild(p);
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const distancia = 60 + Math.random() * 90;
    const vida = 400 + Math.random() * 300;
    p.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angulo) * distancia}px), calc(-50% + ${Math.sin(angulo) * distancia}px)) scale(0.4) rotate(${Math.random() * 360}deg)`, opacity: 0 },
      ],
      { duration: vida, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)', fill: 'forwards' },
    ).onfinish = () => p.remove();
    setTimeout(() => p.remove(), vida + 500); // garantia: nunca fica partícula parada na tela
  }
}

/** "Efeitos: reduzidos" (preferência do jogo) ou movimento reduzido do sistema, na tela agora. */
function movimentoReduzidoNaTela(): boolean {
  return document.querySelector(".pp[data-movimento='reduzido']") !== null;
}

/** Confete (carregado só quando usado): no ESVAZIOU! e na vitória. */
export async function confete(cores: string[], intensidade: 'rodada' | 'vitoria' = 'rodada'): Promise<void> {
  if (movimentoReduzidoNaTela()) return;
  const { default: canvasConfetti } = await import('canvas-confetti');
  const disparar = canvasConfetti.create(undefined, { resize: true, useWorker: true, disableForReducedMotion: true });
  if (intensidade === 'rodada') {
    void disparar({ particleCount: 80, spread: 75, origin: { y: 0.65 }, colors: cores });
    return;
  }
  for (const x of [0.15, 0.85]) void disparar({ particleCount: 110, angle: x < 0.5 ? 60 : 120, spread: 70, origin: { x, y: 0.7 }, colors: cores });
  setTimeout(() => void disparar({ particleCount: 120, spread: 100, origin: { y: 0.55 }, colors: cores }), 450);
}

/* ------------------------------------------------------------------ Tela acesa */

let trava: WakeLockSentinel | null = null;
let pedido: Promise<void> | null = null;
/** Muda a cada liberarTela: um pedido que chega depois de liberado é solto na hora. */
let geracao = 0;

/**
 * Pede para a tela não apagar. Chamar num toque (o iPhone exige) ou ao voltar para a tela
 * (o navegador solta a trava quando o app sai da tela). Falha em silêncio; nunca pede duas vezes.
 */
export function manterTelaAcesa(): Promise<void> {
  if (!('wakeLock' in navigator) || (trava && !trava.released)) return Promise.resolve();
  if (pedido) return pedido;
  const minha = geracao;
  pedido = navigator.wakeLock
    .request('screen')
    .then((nova) => {
      if (minha !== geracao) void nova.release().catch(() => undefined);
      else trava = nova;
    })
    .catch(() => undefined) // bateria baixa ou recusado: segue sem
    .finally(() => {
      pedido = null;
    });
  return pedido;
}

export function liberarTela(): void {
  geracao++;
  void trava?.release().catch(() => undefined);
  trava = null;
}

/** As cores (CSS) dos times, para confete e partículas. */
export const CORES_DOS_TIMES: Record<Time, string> = { quadrado: '#3e9bff', circulo: '#ffd23f', triangulo: '#ff5a4e', estrela: '#38d9a9' };
