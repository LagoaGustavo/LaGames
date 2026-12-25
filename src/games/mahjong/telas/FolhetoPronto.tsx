import { useEffect, useLayoutEffect, useRef, type SyntheticEvent } from 'react';
import { Barra, BotaoLargo, Tela } from '../componentes/Comuns';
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
  /** Há uma partida livre guardada, já começada: é ela que o botão grande abre. */
  pelaMetade: boolean;
  definirVoltar: (f: (() => void) | null) => void;
  voltar: () => void;
  proxima: () => void;
  folhetos: () => void;
}

/** O último toque da partida não aperta os botões que acabam de aparecer; daí em diante eles valem (ms). */
const TRANCA_DA_CHEGADA = 250;

const numBotao = (ev: SyntheticEvent) => (ev.target as Element).closest('button') !== null;

/** A mesa ficou limpa: a festa e, já valendo, a próxima. O folheto já está guardado quando esta tela abre. */
export function FolhetoPronto({ folheto, tema, reduzido, pelaMetade, definirVoltar, voltar, proxima, folhetos }: Props) {
  const papel = useRef<HTMLDivElement>(null);
  const festa = useRef<ReturnType<typeof comemorar>>(null);
  const { guarda } = useTranca(true, false, TRANCA_DA_CHEGADA);

  const semMovimento = useRef(reduzido);
  // Antes de pintar: o papel já nasce fora da tela.
  useLayoutEffect(() => {
    if (semMovimento.current) return som.folheto([], 0);
    const esta = comemorar(papel.current!.querySelector<HTMLElement>('.mj-folheto')!, () => {
      festa.current = null;
    });
    festa.current = esta;
    return () => esta.desistir();
  }, []);

  /** Verdadeiro se havia festa. */
  const pular = () => {
    if (!festa.current) return false;
    festa.current.pular();
    return true;
  };
  /** Um toque só corta a festa e já sai daqui. */
  const cortando = (fazer: () => void) => () => {
    pular();
    fazer();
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
        onPointerDown: (ev) => {
          if (!numBotao(ev)) pular();
        },
        onKeyDown: (ev) => {
          // Enter ainda segurado do último par não pula.
          if (!ev.repeat && (ev.key === 'Enter' || ev.key === ' ') && !numBotao(ev) && pular()) ev.preventDefault();
        },
      }}
    >
      <Barra titulo="Folheto pronto" escondido voltar={cortando(voltar)} />
      <div className="mj-pronto">
        <Papel ref={papel} folheto={folheto} tema={tema} />
        <Resumo folheto={folheto} />
        <div className="mj-depois">
          <BotaoLargo titulo={pelaMetade ? 'Continuar o jogo livre' : 'Próxima mesa'} principal aoTocar={cortando(proxima)} />
          <button type="button" className="mj-menor" onClick={cortando(folhetos)}>
            Meus folhetos
          </button>
        </div>
      </div>
    </Tela>
  );
}
