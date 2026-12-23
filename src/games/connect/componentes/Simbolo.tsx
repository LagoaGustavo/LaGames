/** A peça de uma cor, para pôr num texto. É enfeite: o nome da cor vem sempre escrito junto. */
import { memo } from 'react';
import { svgDaPeca } from '../piso';

export const Simbolo = memo(function Simbolo({ cor }: { cor: number }) {
  return <svg className="cn-piso" viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svgDaPeca(cor) }} />;
});
