/**
 * Uma casa do tabuleiro (design 2.4, 7.9). Memoizada e só com valores simples: um toque
 * redesenha apenas as casas cujo visual mudou. O visual vai em data-* e o CSS faz o resto.
 * Na grade (com `ativa`), é uma `gridcell` com o rótulo falado (design 6); só a ativa entra no Tab.
 */
import { memo } from 'react';
import { rotuloDaCelula } from '../anuncios';
import type { Fundo } from '../consultas';

export interface PropsDaCelula {
  indice: number;
  valor: number;
  /** Máscara das anotações (dígito d = bit d − 1). */
  notas: number;
  fundo: Fundo;
  tinta: 'pista' | 'jogador' | 'erro' | null;
  conflito: boolean;
  erro: boolean;
  igual: boolean;
  /** Máscara das anotações acesas. */
  acesas: number;
  grafite: number;
  /** Casa que prova a dica (degrau 3): contorno pontilhado. */
  porque: boolean;
  /** Na grade ARIA: a casa que recebe o Tab (ausente: só desenho, como na prévia da Config). */
  ativa?: boolean;
}

const NOVE = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const Celula = memo(function Celula(p: PropsDaCelula) {
  const { indice, valor, notas, fundo, tinta, conflito, erro, igual, acesas, grafite, porque, ativa } = p;
  const naGrade = ativa !== undefined;
  return (
    <div
      className="sd-c"
      role={naGrade ? 'gridcell' : undefined}
      tabIndex={naGrade ? (ativa ? 0 : -1) : undefined}
      aria-label={naGrade ? rotuloDaCelula(indice, p) : undefined}
      aria-selected={naGrade ? fundo === 'selecionada' : undefined}
      data-i={indice}
      data-fundo={fundo}
      data-tinta={tinta ?? undefined}
      data-conflito={conflito || undefined}
      data-erro={erro || undefined}
      data-igual={igual || undefined}
      data-porque={porque || undefined}
    >
      {/* A luz das ondas e do clarão: abaixo das anotações e do número (design 5.3). */}
      <span className="sd-luz" aria-hidden="true" />
      {valor ? (
        // A chave refaz o número a cada troca: a tinta assentando (120 ms).
        <span key={valor} className="sd-num" aria-hidden="true">
          {valor}
        </span>
      ) : grafite ? (
        <span className="sd-num sd-grafite" aria-hidden="true">{grafite}</span>
      ) : notas ? (
        <span className="sd-notas" aria-hidden="true">
          {NOVE.map((d) => {
            const b = 1 << (d - 1);
            return (
              <span key={d} data-acesa={acesas & b ? true : undefined}>
                {notas & b ? d : ''}
              </span>
            );
          })}
        </span>
      ) : null}
    </div>
  );
});
