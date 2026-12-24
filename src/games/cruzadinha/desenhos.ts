/** As contas e o SVG dos desenhos: os braços da roda e a flor. Em texto, para a mesa e as telas usarem o mesmo. */
import { centros } from './gesto';

/** De letra a letra, pendendo um pouco para dentro, com as mãos juntas no meio. `m`: o centro do desenho. */
export function bracos(n: number, raio: number, m: number, grosso: number): string {
  const cs = centros(n, raio);
  const pende = Math.cos(Math.PI / n) * 0.82 * raio;
  return cs
    .map((a, i) => {
      const b = cs[(i + 1) % n];
      const t = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
      const c = [Math.cos(t) * pende, Math.sin(t) * pende];
      const maos = [(a[0] + b[0]) / 4 + c[0] / 2 + m, (a[1] + b[1]) / 4 + c[1] / 2 + m];
      const p = (v: number) => v.toFixed(1);
      return (
        `<path d="M${p(a[0] + m)} ${p(a[1] + m)}Q${p(c[0] + m)} ${p(c[1] + m)} ${p(b[0] + m)} ${p(b[1] + m)}" fill="none" stroke="var(--braco)" stroke-width="${grosso}"/>` +
        `<circle cx="${p(maos[0])}" cy="${p(maos[1])}" r="${p(grosso * 0.85)}" fill="var(--braco)"/>`
      );
    })
    .join('');
}

/** Seis pétalas em roda e o miolo, em volta do ponto (0, 0). */
export function flor(cor: string, raio: number): string {
  const petala = (i: number) => `<ellipse cy="${-raio * 0.58}" rx="${raio * 0.3}" ry="${raio * 0.42}" fill="${cor}" transform="rotate(${i * 60})"/>`;
  return [0, 1, 2, 3, 4, 5].map(petala).join('') + `<circle r="${raio * 0.24}" fill="var(--ouro)"/>`;
}
