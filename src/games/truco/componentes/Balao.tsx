/**
 * Os balões da mesa ([6]): a vira ("Vira J. Manilhas: os K…"), a lousa (o placar por extenso).
 * Tocar abre; tocar de novo, tocar fora dele ou o "voltar" do celular fecha. E o naipe desenhado
 * (o mesmo `<symbol>` das cartas, nunca o caractere, que muda de celular para celular).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { garantirSimbolos } from '../cartas/naPagina';
import { ID_DO_NAIPE, naipeVermelho, type Naipe } from '../cartas/pecas';
import { useFechaNoVoltar } from '../contexto';

export interface Balao<T extends HTMLElement> {
  aberto: boolean;
  alternar: () => void;
  fechar: () => void;
  /** O que conta como "dentro" (o alvo e o balão): tocar fora fecha. */
  ref: RefObject<T | null>;
}

export function useBalao<T extends HTMLElement>(): Balao<T> {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<T>(null);
  const fechar = useCallback(() => setAberto(false), []);
  const alternar = useCallback(() => setAberto((a) => !a), []);
  useFechaNoVoltar(aberto, fechar);
  useEffect(() => {
    if (!aberto) return;
    const foraDele = (evento: PointerEvent) => {
      if (!ref.current?.contains(evento.target as Node)) setAberto(false);
    };
    document.addEventListener('pointerdown', foraDele, true);
    return () => document.removeEventListener('pointerdown', foraDele, true);
  }, [aberto]);
  return { aberto, alternar, fechar, ref };
}

/** O naipe desenhado, na cor dele (vermelho ou tinta). */
export function NaipeDesenhado({ naipe, className }: { naipe: Naipe; className?: string }) {
  useLayoutEffect(garantirSimbolos, []);
  return (
    <svg
      className={`tc-naipe tc-naipe--${naipeVermelho(naipe) ? 'vermelho' : 'preto'}${className ? ` ${className}` : ''}`}
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <use href={`#${ID_DO_NAIPE[naipe]}`} x="-50" y="-50" width="100" height="100" />
    </svg>
  );
}
