/**
 * O tabuleiro 9×9 (design 2.6): o fundo é a linha da caixa, as 9 caixas ficam separadas por
 * um vão de 3 px e as casas de cada caixa por um vão de 1 px. Tocar numa casa seleciona no
 * `pointerdown` (um ouvinte só, no tabuleiro).
 *
 * Leitor de tela (design 6): grade ARIA com 9 linhas (`row`) de 9 casas (`gridcell`); só a
 * casa ativa entra no Tab e as setas (na Partida) movem a seleção e o foco juntos. As caixas
 * são só desenho, por baixo das linhas. O toque duplo do TalkBack chega como `click` sem
 * `pointerdown`: também seleciona.
 */
import { memo, useEffect, useRef, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import { UNIDADES } from '../motor/geometria';
import type { VisualDaCelula } from '../consultas';
import { notasDe, valorDe } from '../regras';
import { Celula } from './Celula';

const NOVE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** A trilha (1–11) da linha ou coluna k: entre as caixas há uma trilha de 1 px. */
const trilha = (k: number) => k + 1 + Math.floor(k / 3);
/** O lugar de cada caixa (desenho) e de cada linha na grade de 11 × 11 trilhas. */
const LUGAR_DA_CAIXA: CSSProperties[] = NOVE.map((cx) => ({
  gridRow: `${trilha(Math.floor(cx / 3) * 3)} / span 3`,
  gridColumn: `${trilha((cx % 3) * 3)} / span 3`,
}));
const LUGAR_DA_LINHA: CSSProperties[] = NOVE.map((l) => ({ gridRow: trilha(l) }));
/** Um `click` sem `pointerdown` antes (até este tempo) é do leitor de tela ou do teclado. */
const CLIQUE_DO_PONTEIRO_MS = 1000;

/**
 * Onde começa a linha (ou coluna) k, contando os vãos: 3 px de borda, 3 px entre caixas e
 * 1 px entre casas. A casa mede (100% − 18 px) / 9.
 */
function inicio(k: number): string {
  const vaos = 3 + Math.floor(k / 3) * 5 + (k % 3);
  return `calc((100% - 18px) * ${k} / 9 + ${vaos}px)`;
}

function tamanho(de: number, ate: number): string {
  const vaos = (Math.floor(ate / 3) - Math.floor(de / 3)) * 5 + (ate % 3) - (de % 3);
  return `calc((100% - 18px) * ${ate - de + 1} / 9 + ${vaos}px)`;
}

/** O retângulo de uma unidade (0–26) sobre o tabuleiro. */
function retangulo(u: number): CSSProperties {
  const casas = UNIDADES[u];
  const l0 = Math.floor(casas[0] / 9);
  const c0 = casas[0] % 9;
  const l1 = Math.floor(casas[8] / 9);
  const c1 = casas[8] % 9;
  return { top: inicio(l0), left: inicio(c0), height: tamanho(l0, l1), width: tamanho(c0, c1) };
}

interface Props {
  celulas: readonly number[];
  visuais: readonly VisualDaCelula[];
  /** As unidades com o contorno tracejado da dica (degraus 1 e 2). */
  unidadesDaDica: readonly number[];
  /** A casa que recebe o Tab (a selecionada, ou a última que foi). */
  ativa: number;
  /** Coberto pela capa da pausa: fora do Tab e do leitor de tela. */
  inerte?: boolean;
  aoTocar: (celula: number) => void;
  /** O foco chegou numa casa pelo teclado (Tab): a Partida seleciona. */
  aoFocar: (celula: number) => void;
  /** "Folha concluída" (5.4): o azul de caneta vira tinta. */
  final?: boolean;
}

const casaDe = (e: { target: EventTarget }) => (e.target as HTMLElement).closest<HTMLElement>('[data-i]');

export const Tabuleiro = memo(function Tabuleiro({ celulas, visuais, unidadesDaDica, ativa, inerte = false, aoTocar, aoFocar, final = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const ponteiroEm = useRef(-Infinity);
  const tocar = (e: PointerEvent<HTMLDivElement>) => {
    ponteiroEm.current = performance.now();
    if (e.button !== 0) return;
    const alvo = casaDe(e);
    if (alvo) aoTocar(Number(alvo.dataset.i));
  };
  // O click que vem depois do soltar é do mesmo gesto (mesmo segurando mais de 1 s): fica de fora.
  const soltou = () => {
    ponteiroEm.current = performance.now();
  };
  const clicar = (e: MouseEvent<HTMLDivElement>) => {
    if (performance.now() - ponteiroEm.current < CLIQUE_DO_PONTEIRO_MS) return;
    const alvo = casaDe(e);
    if (alvo) aoTocar(Number(alvo.dataset.i));
  };
  const focar = (e: FocusEvent<HTMLDivElement>) => {
    const alvo = casaDe(e);
    // Só o foco do teclado seleciona (o do toque já selecionou no pointerdown).
    if (alvo && alvo.matches(':focus-visible') && performance.now() - ponteiroEm.current > CLIQUE_DO_PONTEIRO_MS) aoFocar(Number(alvo.dataset.i));
  };

  // As setas mudam a casa ativa: com o foco na grade, ele vai junto.
  useEffect(() => {
    const tab = ref.current;
    if (!tab || !tab.contains(document.activeElement) || document.activeElement === tab) return;
    const casa = tab.querySelector<HTMLElement>(`[data-i="${ativa}"]`);
    if (casa && casa !== document.activeElement) casa.focus({ preventScroll: true });
  }, [ativa]);

  return (
    <div
      ref={ref}
      className="sd-tab"
      role="grid"
      aria-label="Tabuleiro"
      data-final={final || undefined}
      inert={inerte || undefined}
      onPointerDown={tocar}
      onPointerUp={soltou}
      onPointerCancel={soltou}
      onClick={clicar}
      onFocus={focar}
    >
      {LUGAR_DA_CAIXA.map((lugar, cx) => (
        <div key={`cx${cx}`} className="sd-cx" style={lugar} aria-hidden="true" />
      ))}
      {NOVE.map((l) => (
        <div key={l} className="sd-linha" role="row" style={LUGAR_DA_LINHA[l]} data-l={l}>
          {NOVE.map((c) => {
            const i = l * 9 + c;
            const v = visuais[i];
            const cel = celulas[i];
            return (
              <Celula
                key={i}
                indice={i}
                valor={valorDe(cel)}
                notas={notasDe(cel)}
                fundo={v.fundo}
                tinta={v.tinta}
                conflito={v.conflito}
                erro={v.erro}
                igual={v.igual}
                acesas={v.notasAcesas}
                grafite={v.grafite}
                porque={v.porque}
                ativa={i === ativa}
              />
            );
          })}
        </div>
      ))}
      {unidadesDaDica.map((u) => (
        <div key={u} className="sd-dica-unidade" style={retangulo(u)} aria-hidden="true" />
      ))}
    </div>
  );
});
