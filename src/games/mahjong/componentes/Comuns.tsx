/** Peças pequenas usadas em várias telas. */
import type { HTMLAttributes, ReactNode } from 'react';
import { Icone } from './Icone';
import { useTranca } from './tranca';

interface PropsDaTela {
  /** O que o leitor de tela diz ao chegar nela. */
  nome: string;
  /** Quem cuida dos toques por conta própria passa a sua. */
  guarda?: HTMLAttributes<HTMLElement>;
  /** Já entra com a própria animação. */
  semEntrada?: boolean;
  children: ReactNode;
}

/** Uma tela inteira. O segundo toque de quem tocou duas vezes para chegar aqui não aperta nada. */
export function Tela({ nome, guarda, semEntrada, children }: PropsDaTela) {
  const propria = useTranca(true);
  return (
    <section className={`mj-tela${semEntrada ? ' mj-sem-entrada' : ''}`} aria-label={nome} tabIndex={-1} {...(guarda ?? propria.guarda)}>
      {children}
    </section>
  );
}

/** O botão que ocupa a linha: um nome e, se houver, uma linha menor embaixo. */
export function BotaoLargo({ titulo, sub, principal, aoTocar }: { titulo: string; sub?: string; principal?: boolean; aoTocar: () => void }) {
  return (
    <button type="button" className={`mj-bt mj-largo${principal ? ' mj-principal' : ''}`} onClick={aoTocar}>
      <span>
        <b>{titulo}</b>
        {/* O ponto que separa fica no fim da linha, nunca no começo da outra. */}
        {sub && <small>{sub.replaceAll(' ·', '\u00a0·')}</small>}
      </span>
    </button>
  );
}

/** O alto das telas: voltar e título. */
export function Barra({ titulo, escondido, voltar }: { titulo: string; escondido?: boolean; voltar: () => void }) {
  return (
    <header className="mj-barra">
      <button type="button" className="mj-so-icone" aria-label="Voltar" onClick={voltar}>
        <Icone nome="voltar" />
      </button>
      <h1 className={escondido ? 'mj-so-leitor' : undefined}>{titulo}</h1>
    </header>
  );
}
