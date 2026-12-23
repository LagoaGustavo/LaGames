/** O piso num momento qualquer, só para ver: a partida guardada e os cartões do Como jogar. */
import { useMemo } from 'react';
import type { Caminho, Fase } from '../motor/geometria';
import { quadroDe, svgDoPiso } from '../piso';

interface Props {
  fase: Fase;
  caminhos: readonly Caminho[];
  vazias?: readonly number[];
  /** Vazio: é só enfeite, e o texto ao lado já diz tudo. */
  rotulo: string;
}

export function PisoParado({ fase, caminhos, vazias, rotulo }: Props) {
  const html = useMemo(() => ({ __html: svgDoPiso(fase, caminhos, vazias) }), [fase, caminhos, vazias]);
  const papel = rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true };
  return <svg className="cn-piso" viewBox={quadroDe(fase.n)} {...papel} dangerouslySetInnerHTML={html} />;
}
