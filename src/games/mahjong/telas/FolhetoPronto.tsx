import { useEffect, useLayoutEffect, useRef } from 'react';
import { Barra, Tela } from '../componentes/Comuns';
import { comemorar } from '../componentes/festa';
import { Papel, Resumo } from '../componentes/Papel';
import { useTranca } from '../componentes/tranca';
import type { Tema } from '../folheto';
import type { Folheto } from '../historia';
import { som } from '../som';

interface Props {
  folheto: Folheto;
  tema: Tema;
  reduzido: boolean;
  definirVoltar: (f: (() => void) | null) => void;
  voltar: () => void;
  /** Mesmo tamanho e nível. */
  outra: () => void;
  livre: () => void;
  folhetos: () => void;
}

/** A mesa ficou limpa: a festa e, depois dela, o que fazer. O folheto já está guardado quando esta tela abre. */
export function FolhetoPronto({ folheto, tema, reduzido, definirVoltar, voltar, outra, livre, folhetos }: Props) {
  const papel = useRef<HTMLDivElement>(null);
  const resumo = useRef<HTMLDivElement>(null);
  const botoes = useRef<HTMLDivElement>(null);
  const festa = useRef<ReturnType<typeof comemorar>>(null);
  const { trancar, guarda } = useTranca(true);

  const semMovimento = useRef(reduzido);
  // Antes de pintar: o papel já nasce fora da tela.
  useLayoutEffect(() => {
    if (semMovimento.current) return som.folheto([], 0);
    const esta = comemorar(papel.current!.querySelector<HTMLElement>('.mj-folheto')!, [resumo.current!, botoes.current!], () => {
      festa.current = null;
    });
    festa.current = esta;
    return () => esta.desistir();
  }, []);

  /** Verdadeiro se havia festa. O segundo toque de quem pulou não aperta botão. */
  const pular = () => {
    if (!festa.current) return false;
    festa.current.pular();
    trancar();
    return true;
  };
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => {
      if (!pular()) voltar();
    };
  });
  useEffect(() => {
    definirVoltar(() => aoVoltar.current());
    return () => definirVoltar(null);
  }, [definirVoltar]);

  return (
    <Tela
      nome="Folheto pronto"
      semEntrada
      guarda={{
        ...guarda,
        onPointerDownCapture: (ev) => {
          pular();
          guarda.onPointerDownCapture(ev);
        },
        // O leitor de tela pode clicar sem encostar.
        onClickCapture: (ev) => {
          if (pular()) ev.stopPropagation();
          else guarda.onClickCapture(ev);
        },
        onKeyDownCapture: (ev) => {
          // Enter ainda segurado do último par não pula.
          if (!ev.repeat && (ev.key === 'Enter' || ev.key === ' ') && pular()) ev.preventDefault();
        },
      }}
    >
      <Barra titulo="Folheto pronto" escondido voltar={voltar} />
      <div className="mj-pronto">
        <Papel ref={papel} folheto={folheto} tema={tema} />
        <div ref={resumo}>
          <Resumo folheto={folheto} />
        </div>
        <div ref={botoes} className="mj-dupla">
          {folheto.data === null && (
            <button type="button" className="mj-bt mj-principal" onClick={outra}>
              Outra mesa
            </button>
          )}
          <button type="button" className={`mj-bt${folheto.data === null ? '' : ' mj-principal'}`} onClick={folhetos}>
            Meus folhetos
          </button>
          {folheto.data !== null && (
            <button type="button" className="mj-bt" onClick={livre}>
              Jogo livre
            </button>
          )}
        </div>
      </div>
    </Tela>
  );
}
