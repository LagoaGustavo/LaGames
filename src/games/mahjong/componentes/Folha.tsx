import { useEffect, useRef, type ReactNode } from 'react';
import { useTranca } from './tranca';

interface Props {
  titulo: string;
  nome: 'pausa' | 'travou' | 'trocar' | 'dia';
  /** Tocar fora fecha. Sem isto, só os botões dela resolvem. */
  fechar?: () => void;
  children: ReactNode;
}

/** A folha que sobe de baixo, perto do polegar. Quem a abre deixa inerte o que ficou atrás e cuida do foco ao fechar. */
export function Folha({ titulo, nome, fechar, children }: Props) {
  const folha = useRef<HTMLElement>(null);
  const { guarda } = useTranca(true, nome === 'dia' || nome === 'trocar');
  useEffect(() => folha.current?.focus({ preventScroll: true }), []);
  return (
    <div className="mj-lugar-da-folha" data-nome={nome} {...guarda}>
      <div className="mj-fundo-folha" onClick={fechar} />
      <section ref={folha} className="mj-folha" role="dialog" aria-modal={fechar ? true : undefined} aria-label={titulo} tabIndex={-1}>
        <div>
          <h2>{titulo}</h2>
          {children}
        </div>
      </section>
    </div>
  );
}
