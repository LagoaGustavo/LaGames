/**
 * O selo "N assistindo" (design [6], decisão 10b): pílula escura no canto de cima à direita da
 * mesa, sempre que há alguém assistindo, com os olhos desenhados (nunca o emoji do sistema).
 * Em 320 px, `curto`: só os olhos e o número. Com `balao`, tocar abre o balão com os nomes
 * ("Assistindo: Edu, Fabi. Quem assiste vê as mãos de todos."); quem abre e fecha é a tela
 * (o "voltar" do celular também fecha). O número muda com um pulo (5.3; reduzido, só esmaece).
 */
import { useLayoutEffect, useRef } from 'react';
import { garantirSimbolos } from '../cartas/naPagina';
import { ID_DOS_OLHOS } from '../cartas/pecas';
import { pularChip } from '../efeitos';

export function OlhosDesenhados({ className }: { className?: string }) {
  useLayoutEffect(garantirSimbolos, []);
  return (
    <svg className={className} viewBox="0 0 40 24" aria-hidden="true" focusable="false">
      <use href={`#${ID_DOS_OLHOS}`} width="40" height="24" />
    </svg>
  );
}

export interface PropsDoSelo {
  quantos: number;
  curto?: boolean;
  aoTocar?: () => void;
  /** O texto do balão com os nomes; sem ele, o selo não abre nada. */
  balao?: string;
  /** O balão está aberto. */
  aberto?: boolean;
  /** O que o leitor de tela lê (design 6: "1 pessoa assistindo: Edu"); sem ele, o texto do selo. */
  falado?: string;
}

export function SeloAssistindo({ quantos, curto = false, aoTocar, balao, aberto = false, falado }: PropsDoSelo) {
  const numero = useRef<HTMLSpanElement>(null);
  const antes = useRef(quantos);
  useLayoutEffect(() => {
    if (antes.current === quantos) return;
    const pulou = antes.current > 0;
    antes.current = quantos;
    if (pulou) pularChip(numero.current, typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [quantos]);
  if (quantos <= 0) return null;
  const texto = quantos === 1 ? '1 assistindo' : `${quantos} assistindo`;
  const botao = (
    <button
      type="button"
      className="tc-selo-assistindo"
      onClick={aoTocar}
      aria-label={falado ?? (balao ? `${texto}. Toque para ver quem` : texto)}
      aria-expanded={balao ? aberto : undefined}
    >
      <OlhosDesenhados />
      <span className="tc-selo-numero" ref={numero}>
        {curto ? quantos : texto}
      </span>
    </button>
  );
  if (!balao) return botao;
  return (
    <span className="tc-selo-com-balao">
      {botao}
      {aberto && (
        <span className="tc-balao" role="status">
          {balao}
        </span>
      )}
    </span>
  );
}
