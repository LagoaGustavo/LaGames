/** Peças usadas em várias telas. */
import { useEffect, useId, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { GUARDA_DA_PERGUNTA } from '../festa';

const DESENHOS = { voltar: 'M15 5l-7 7 7 7', avancar: 'M9 5l7 7-7 7', pausa: 'M9 6v12M15 6v12' } as const;

export function Icone({ nome }: { nome: keyof typeof DESENHOS }) {
  return (
    <svg className="cz-icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}

/** Uma tela que rola, com a seta e o título. O título recebe o foco quando a tela abre (jogo.tsx). */
export function Pagina({ titulo, voltar, children, classe = '' }: { titulo: string; voltar: () => void; children: ReactNode; classe?: string }) {
  return (
    <main className={`cz-pagina ${classe}`}>
      <header className="cz-barra">
        <button type="button" className="cz-ic" aria-label="Voltar" onClick={voltar}>
          <Icone nome="voltar" />
        </button>
        <h1 tabIndex={-1}>{titulo}</h1>
      </header>
      {children}
    </main>
  );
}

/** Quanto tempo depois de o dedo soltar ainda pode chegar o clique dele. */
const ECO = 500;

/**
 * Para o que aparece debaixo do dedo: só vale o toque que COMEÇOU no mesmo botão, e depois da guarda.
 * Assim o segundo toque de um toque duplo, ou um dedo que já estava na tela, não aperta nada.
 * Teclado e leitor de tela, que clicam sem encostar o dedo, valem sempre.
 */
function useToqueFirme(guarda: number) {
  const nasceu = useRef(Infinity);
  const soltou = useRef(-Infinity);
  const desceu = useRef<Element | null>(null);
  useEffect(() => {
    nasceu.current = performance.now();
    const aoSoltar = () => void (soltou.current = performance.now());
    window.addEventListener('pointerup', aoSoltar, true);
    return () => window.removeEventListener('pointerup', aoSoltar, true);
  }, []);
  if (!guarda) return {};
  const qual = (e: { target: EventTarget }) => (e.target as Element).closest('button, .cz-veu');
  return {
    onPointerDownCapture: (e: PointerEvent) => void (desceu.current = performance.now() - nasceu.current >= guarda ? qual(e) : null),
    onClickCapture: (e: MouseEvent) => {
      const doDedo = e.detail > 0 && performance.now() - soltou.current < ECO;
      if (doDedo && (!desceu.current || desceu.current !== qual(e))) e.stopPropagation();
    },
  };
}

interface PropsDaFolha {
  titulo: string;
  fechar: () => void;
  children: ReactNode;
  classe?: string;
  veu?: boolean;
  /** Para a que aparece onde o dedo pode estar: por quantos ms ela ignora o toque (useToqueFirme). */
  guarda?: number;
}

/** Folha que sobe por cima da tela. Esc fecha; ao sair, o foco volta para onde estava. */
export function Folha({ titulo, fechar, children, classe = '', veu = true, guarda = 0 }: PropsDaFolha) {
  const toque = useToqueFirme(guarda);
  const id = useId();
  const h2 = useRef<HTMLHeadingElement>(null);
  const aoFechar = useRef(fechar);
  useEffect(() => {
    aoFechar.current = fechar;
  });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const teclar = (e: KeyboardEvent) => {
      // Com Config, Como jogar ou uma pergunta por cima, a tecla não é desta folha.
      if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || h2.current?.closest('[hidden], [inert]')) return;
      e.preventDefault();
      aoFechar.current();
    };
    h2.current?.focus({ preventScroll: true });
    window.addEventListener('keydown', teclar);
    return () => {
      window.removeEventListener('keydown', teclar);
      if (antes?.isConnected) antes.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="cz-folhas" {...toque}>
      {veu && <div className="cz-veu" onClick={fechar} />}
      {/* Sobe uma vez só: não de novo quando a Config que abriu por cima fecha. */}
      <div className={`cz-folha ${classe}`} role="dialog" aria-modal="true" aria-labelledby={id} onAnimationEnd={(e) => void (e.currentTarget.style.animation = 'none')}>
        <h2 id={id} ref={h2} tabIndex={-1}>
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  );
}

export interface Pergunta {
  titulo: string;
  detalhe: string;
  /** A primeira é a principal. Cancelar vem sempre no fim. */
  opcoes: readonly { texto: string; fazer: () => void }[];
}

export function FolhaDaPergunta({ pergunta, cancelar }: { pergunta: Pergunta; cancelar: () => void }) {
  return (
    <Folha titulo={pergunta.titulo} fechar={cancelar} guarda={GUARDA_DA_PERGUNTA}>
      <p>{pergunta.detalhe}</p>
      {pergunta.opcoes.map(({ texto, fazer }, i) => (
        <button key={texto} type="button" className={`cz-bt ${i ? 'cz-claro' : 'cz-cheio'}`} onClick={fazer}>
          {texto}
        </button>
      ))}
      <button type="button" className="cz-bt" onClick={cancelar}>
        Cancelar
      </button>
    </Folha>
  );
}

export function Chave({ titulo, detalhe, ligada, mudar }: { titulo: string; detalhe?: string; ligada: boolean; mudar: (v: boolean) => void }) {
  return (
    <button type="button" className="cz-linha" role="switch" aria-checked={ligada} onClick={() => mudar(!ligada)}>
      <span>
        {titulo}
        {detalhe && <small>{detalhe}</small>}
      </span>
      <span className="cz-chave" aria-hidden="true" />
    </button>
  );
}
