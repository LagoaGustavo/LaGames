/** O piso pronto, pequeno: o quintal chega a pôr 31 numa tela. */
import { memo, useMemo } from 'react';
import { codificar, type Caminho } from '../motor/geometria';
import { quadroDe, svgDoPisoPronto } from '../piso';

interface Props {
  n: number;
  solucao: readonly Caminho[];
  /** Vazio: o desenho é só enfeite, e o texto ao lado já diz tudo. */
  rotulo: string;
}

export const Miniatura = memo(
  function Miniatura({ n, solucao, rotulo }: Props) {
    const html = useMemo(() => ({ __html: svgDoPisoPronto(n, solucao) }), [n, solucao]);
    const papel = rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true };
    return <svg className="cn-piso cn-piso--pronto" viewBox={quadroDe(n)} {...papel} dangerouslySetInnerHTML={html} />;
  },
  // Quem usa costuma decodificar a solução a cada passada: outra lista com as mesmas casas não redesenha.
  (a, b) => a.n === b.n && a.rotulo === b.rotulo && (a.solucao === b.solucao || codificar(a.n, a.solucao) === codificar(b.n, b.solucao)),
);
