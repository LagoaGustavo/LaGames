/**
 * O teclado (design 3.4): três filas coladas no toque e o TENTAR numa barra própria.
 *
 * - **A tecla vale no toque**, não ao soltar, com vários dedos ao mesmo tempo. Um ouvinte só, no
 *   conjunto: o dedo que cai no vão entre duas teclas ainda está em cima de uma delas.
 * - Apertada, encolhe na hora, direto no elemento: não espera o React.
 * - Segurar o APAGAR limpa a linha.
 * - Soltar não vira `click`: a folha do resultado pode ter subido embaixo do dedo que ainda estava no
 *   TENTAR, e o navegador apertaria o botão dela.
 * - Enter num botão com foco, ou o toque duplo do leitor de tela, é um `click` sem dedo antes.
 */
import { memo, useEffect, useRef, type PointerEvent } from 'react';
import type { Dica } from '../motor/dicas';
import type { DicasDasTeclas } from '../motor/teclado';
import type { Tecla } from '../teclaFisica';
import { NOME_DA_DICA } from '../textos';
import { Icone } from './Icone';

const FILAS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const CLASSE_DA_DICA = ['pl-nao-esta', 'pl-noutro', 'pl-no-lugar'];
/** Quanto segurar o APAGAR para limpar a linha. */
const SEGURAR_MS = 450;
/** Um `click` até este tempo depois de um dedo é do mesmo toque, que já valeu. */
const CLIQUE_DO_DEDO_MS = 1000;

interface Props {
  dicas: DicasDasTeclas;
  /** Já há 5 letras: o TENTAR fica cheio. */
  completo: boolean;
  /** A folha do resultado está por cima: fora do alcance do Tab e do leitor de tela. */
  coberto: boolean;
  /** Letra, 'apaga', 'limpa', 'tenta' ou 'pula'. Precisa ser sempre a mesma função. */
  aoTocar: (tecla: Tecla) => void;
  /** Só na corrida: o Pular tem lugar fixo. */
  pular?: 'apagado' | 'pronto' | 'certeza';
  /** O TENTAR apagado: antes da largada, sem internet ou esperando a resposta. */
  parado?: boolean;
}

const teclaEm = (alvo: EventTarget) => (alvo as Element).closest<HTMLElement>('[data-tecla]');

export const Teclado = memo(function Teclado({ dicas, completo, coberto, aoTocar, pular, parado = false }: Props) {
  const segurando = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ultimoDedo = useRef(-Infinity);
  useEffect(() => () => clearTimeout(segurando.current), []);

  const aoDescer = (e: PointerEvent) => {
    const botao = teclaEm(e.target);
    if (!botao || e.button !== 0) return;
    ultimoDedo.current = performance.now();
    const tecla = botao.dataset.tecla!;
    botao.dataset.apertada = '';
    clearTimeout(segurando.current);
    if (tecla === 'apaga') segurando.current = setTimeout(() => aoTocar('limpa'), SEGURAR_MS);
    aoTocar(tecla);
    // O dedo que escorrega para fora ainda solta a tecla em que desceu.
    botao.setPointerCapture(e.pointerId);
  };
  const aoSubir = (e: PointerEvent) => {
    const botao = teclaEm(e.target);
    if (!botao) return;
    ultimoDedo.current = performance.now();
    delete botao.dataset.apertada;
    if (botao.dataset.tecla === 'apaga') clearTimeout(segurando.current);
  };

  return (
    <div
      className="pl-comandos"
      inert={coberto}
      onPointerDown={aoDescer}
      onPointerUp={aoSubir}
      onPointerCancel={aoSubir}
      onTouchEnd={(e) => e.preventDefault()}
      // O mouse não leva o foco: senão, depois de um clique, o Enter do teclado físico repetiria a tecla.
      onMouseDown={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        const botao = teclaEm(e.target);
        if (botao && performance.now() - ultimoDedo.current > CLIQUE_DO_DEDO_MS) aoTocar(botao.dataset.tecla!);
      }}
    >
      <div className="pl-teclado" role="group" aria-label="Teclado">
        {FILAS.map((fila, i) => (
          <div key={fila} className="pl-fila">
            {[...fila].map((letra) => (
              <TeclaDeLetra key={letra} letra={letra} dica={dicas.get(letra)} />
            ))}
            {i === 2 && (
              <button type="button" className="pl-tecla pl-larga" data-tecla="apaga" aria-label="Apagar">
                <i>
                  <Icone nome="apaga" />
                </i>
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="pl-pe">
        {pular && (
          <button type="button" className={`pl-botao pl-pular${pular === 'certeza' ? ' pl-cheio' : ''}`} data-tecla="pula" aria-disabled={pular === 'apagado'}>
            {pular === 'certeza' ? 'Certeza?' : 'Pular'}
          </button>
        )}
        <button type="button" className={`pl-botao pl-tentar${completo && !parado ? ' pl-cheio' : ''}`} data-tecla="tenta" aria-disabled={parado}>
          TENTAR
        </button>
      </div>
    </div>
  );
});

const TeclaDeLetra = memo(function TeclaDeLetra({ letra, dica }: { letra: string; dica: Dica | undefined }) {
  const maiuscula = letra.toUpperCase();
  return (
    <button
      type="button"
      className={`pl-tecla ${dica === undefined ? '' : CLASSE_DA_DICA[dica]}`}
      data-tecla={letra}
      aria-label={dica === undefined ? maiuscula : `${maiuscula}, ${NOME_DA_DICA[dica]}`}
    >
      <i>{maiuscula}</i>
    </button>
  );
});
