/** Os desenhos parados: a roda pequena, a grade pequena, a grade pronta e a flor. */
import { bracos, flor } from '../desenhos';
import { centros } from '../gesto';
import { todasAsCasas, type Grade } from '../motor/grade';
import { maiuscula } from '../textos';

/** Uma roda de letras com o traço já feito, para a abertura e o Como jogar. */
export function Rodinha({ letras, traco, fala }: { letras: string; traco: readonly number[]; fala?: string }) {
  const [M, RAIO] = [100, 72];
  const cs = centros(letras.length, RAIO);
  return (
    <svg className="cz-rodinha" viewBox="0 0 200 200" {...(fala ? { role: 'img', 'aria-label': fala } : { 'aria-hidden': true })}>
      <g dangerouslySetInnerHTML={{ __html: bracos(letras.length, RAIO, M, 9) }} />
      <polyline className="cz-fita" points={traco.map((i) => `${cs[i][0] + M},${cs[i][1] + M}`).join(' ')} />
      {cs.map(([x, y], i) => (
        <g key={i} className={traco.includes(i) ? 'cz-on' : undefined}>
          <circle className="cz-bolinha" cx={x + M} cy={y + M} r="22" />
          <text className="cz-mini-letra" x={x + M} y={y + M + 1}>
            {letras[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Só os braços e as bolinhas: a escolha de 5, 6 ou 7 letras. */
export function RodaVazia({ letras }: { letras: number }) {
  return (
    <svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true">
      <g dangerouslySetInnerHTML={{ __html: bracos(letras, 22, 30, 3.5) }} />
      {centros(letras, 22).map(([x, y], i) => (
        <circle key={i} className="cz-ponto" cx={x + 30} cy={y + 30} r="6.5" />
      ))}
    </svg>
  );
}

/** O desenho da grade, sem letras, num quadrado. */
export function Miniatura({ grade }: { grade: Grade }) {
  const lado = Math.max(grade.colunas, grade.linhas);
  return (
    <svg className="cz-miniatura" viewBox={`0 0 ${lado} ${lado}`} aria-hidden="true">
      {todasAsCasas(grade).map((c) => (
        <rect key={c.i} x={c.x + (lado - grade.colunas) / 2 + 0.06} y={c.y + (lado - grade.linhas) / 2 + 0.06} width=".88" height=".88" rx=".2" fill="currentColor" />
      ))}
    </svg>
  );
}

/** A grade pronta, com as letras. */
export function GradePronta({ grade }: { grade: Grade }) {
  const U = 44;
  return (
    <svg
      className="cz-grade-pronta"
      viewBox={`0 0 ${grade.colunas * U} ${grade.linhas * U}`}
      style={{ maxWidth: grade.colunas * U }}
      role="img"
      aria-label={`Palavras da grade: ${grade.palavras.map((w) => w.p).join(', ')}`}
    >
      {todasAsCasas(grade).map((c) => (
        <g key={c.i}>
          <rect x={c.x * U + 1} y={c.y * U + 1} width={U - 2} height={U - 2} rx="9" />
          <text x={(c.x + 0.5) * U} y={(c.y + 0.5) * U + 1}>
            {maiuscula(c.letra)}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Flor({ cor, lado }: { cor: string; lado: number }) {
  return <svg viewBox="-20 -20 40 40" width={lado} height={lado} aria-hidden="true" dangerouslySetInnerHTML={{ __html: flor(cor, 19) }} />;
}
