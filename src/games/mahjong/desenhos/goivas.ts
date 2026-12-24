/**
 * Os traços da gravura, para todos os desenhos terem a mesma mão. Cada função devolve um pedaço de SVG.
 *
 * Três "goivas": preto, o segundo tom e o corte (a cor da peça ou do papel). São variáveis do CSS: quem mostra o
 * desenho escolhe as cores, e o folheto usa outras.
 */
export const P = 'var(--tinta1)';
export const V = 'var(--tinta2)';
export const C = 'var(--face)';

/** Um desenho em gravura. `svg` é o miolo de um viewBox="0 0 64 80". */
export interface Desenho {
  /** Vai para os folhetos guardados: nunca muda. */
  id: string;
  nome: string;
  svg: string;
}

export const n = (v: number): number => +v.toFixed(1);
export const forma = (cor: string, d: string): string => `<path fill="${cor}" d="${d}"/>`;
export const traco = (cor: string, d: string, w = 3): string =>
  `<path fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
export const bola = (cor: string, x: number, y: number, r: number): string => `<circle fill="${cor}" cx="${x}" cy="${y}" r="${r}"/>`;
/** O ponto de uma elipse a tantos graus, contados do alto. */
export const giro = (x: number, y: number, rx: number, ry: number, graus: number): string => {
  const a = ((graus - 90) * Math.PI) / 180;
  return `${n(x + rx * Math.cos(a))} ${n(y + ry * Math.sin(a))}`;
};
/** O desenho e o seu reflexo. */
export const espelho = (svg: string): string => svg + `<g transform="matrix(-1 0 0 1 64 0)">${svg}</g>`;
