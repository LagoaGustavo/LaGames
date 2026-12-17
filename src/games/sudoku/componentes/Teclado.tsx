/**
 * O teclado de 1 a 9 (design 2.9, [7]). Toque curto age ao soltar, se o dedo ainda estiver em
 * cima da tecla (pointer capture). Segurar ~400 ms liga o foco e o pincel daquele número (a
 * tecla enche de baixo a partir dos 150 ms) e o soltar não faz mais nada.
 * Esgotada: apagada e bloqueada (sem contador, sem ✓), mas nunca some; segurar liga o foco só
 * para olhar. Com o lápis ligado, cada tecla mostra o número na posição da anotação.
 */
import { memo, useEffect, useRef, type PointerEvent } from 'react';
import { rotuloDaTecla } from '../anuncios';

interface Props {
  lapis: boolean;
  /** Máscara dos dígitos esgotados (bit d − 1). */
  esgotados: number;
  /** O dígito do pincel (tecla travada). */
  travada: number | null;
  aoTocar: (digito: number) => void;
  aoSegurar: (digito: number) => void;
}

const NOVE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Quanto segurar para ligar o pincel ([7]). */
export const SEGURAR_MS = 400;
/** Um `click` sem `pointerdown` antes (até este tempo) é do teclado ou do leitor de tela. */
const CLIQUE_DO_PONTEIRO_MS = 1000;

function dentro(e: PointerEvent<HTMLElement>): boolean {
  const r = e.currentTarget.getBoundingClientRect();
  return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
}

export const Teclado = memo(function Teclado({ lapis, esgotados, travada, aoTocar, aoSegurar }: Props) {
  // Um dedo por vez: a tecla que está sendo segurada e se o segurar já virou pincel.
  const segurando = useRef<{ id: number; timer: ReturnType<typeof setTimeout>; virou: boolean } | null>(null);
  const soltar = () => {
    if (segurando.current) clearTimeout(segurando.current.timer);
    segurando.current = null;
  };
  useEffect(() => soltar, []);
  const ponteiroEm = useRef(-Infinity);

  return (
    <div className="sd-teclado" role="group" aria-label="Números" data-lapis={lapis || undefined} onContextMenu={(e) => e.preventDefault()}>
      {NOVE.map((d) => {
        const esgotada = (esgotados & (1 << (d - 1))) !== 0;
        return (
          <button
            key={d}
            type="button"
            className="sd-tecla"
            data-esgotada={esgotada || undefined}
            data-travada={travada === d || undefined}
            aria-disabled={esgotada || undefined}
            aria-pressed={travada === d}
            aria-label={rotuloDaTecla(d, lapis, esgotada)}
            onPointerDown={(e) => {
              ponteiroEm.current = performance.now();
              if (e.button !== 0) return;
              soltar();
              const botao = e.currentTarget;
              try {
                botao.setPointerCapture(e.pointerId);
              } catch {
                // o ponteiro já sumiu: segue sem a captura
              }
              botao.dataset.apertada = '';
              const atual = {
                id: e.pointerId,
                virou: false,
                timer: setTimeout(() => {
                  atual.virou = true;
                  delete botao.dataset.apertada;
                  aoSegurar(d);
                }, SEGURAR_MS),
              };
              segurando.current = atual;
            }}
            onPointerUp={(e) => {
              // O click que o navegador manda depois deste soltar é do mesmo gesto: fica de fora.
              ponteiroEm.current = performance.now();
              delete e.currentTarget.dataset.apertada;
              const s = segurando.current;
              if (!s || s.id !== e.pointerId) return;
              soltar();
              if (!s.virou && dentro(e)) aoTocar(d);
            }}
            onPointerCancel={(e) => {
              ponteiroEm.current = performance.now();
              delete e.currentTarget.dataset.apertada;
              soltar();
            }}
            // Enter no botão focado, ou o toque duplo do TalkBack: um click sem ponteiro antes.
            onClick={() => performance.now() - ponteiroEm.current > CLIQUE_DO_PONTEIRO_MS && aoTocar(d)}
          >
            <span style={lapis ? { gridArea: `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}` } : undefined}>{d}</span>
          </button>
        );
      })}
    </div>
  );
});
