/** O alto das telas: voltar ou o menu, o título (na corrida, o progresso) no centro exato, e a ajuda. */
import type { ReactNode } from 'react';
import { useFoco } from '../ganchos';
import { Icone } from './Icone';

interface Props {
  /** Sem ele, o título está no corpo da tela (a entrada). */
  titulo?: ReactNode;
  /** Um dos dois; sem nenhum, a esquerda fica vazia. */
  voltar?: () => void;
  menu?: () => void;
  /** O "?": abre o Como jogar. */
  ajuda?: () => void;
}

export function Topo({ titulo, voltar, menu, ajuda }: Props) {
  // Tela nova: o leitor começa pelo nome dela, e o Tab segue dali.
  const nome = useFoco<HTMLHeadingElement>();
  const aoTocar = voltar ?? menu;
  return (
    <header className="pl-topo">
      {aoTocar && (
        <button type="button" className="pl-botao-icone" aria-label={voltar ? 'Voltar' : 'Menu'} onClick={aoTocar}>
          <Icone nome={voltar ? 'volta' : 'menu'} />
        </button>
      )}
      {titulo && (
        <h1 ref={nome} tabIndex={-1}>
          {titulo}
        </h1>
      )}
      {ajuda && (
        <button type="button" className="pl-botao-icone" aria-label="Como jogar" onClick={ajuda}>
          <Icone nome="ajuda" />
        </button>
      )}
    </header>
  );
}
