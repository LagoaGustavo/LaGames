/**
 * A forma de cada dupla (design 2.5): ● bolinha para a azul, ◆ losango para a laranja. Sempre
 * SVG, nunca caractere (o caractere muda de celular para celular). Pinta com `--tc-cor`.
 */
import type { Dupla } from './Carta';

export function Forma({ dupla, className }: { dupla: Dupla; className?: string }) {
  return (
    <svg className={`tc-forma tc-dupla-${dupla}${className ? ` ${className}` : ''}`} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      {dupla === 'azul' ? <circle cx="6" cy="6" r="5.2" /> : <path d="M6 0.3 L11.7 6 L6 11.7 L0.3 6 Z" />}
    </svg>
  );
}
