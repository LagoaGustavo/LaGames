/** Os controles das telas fora da partida: a cápsula de escolher uma opção, a quantidade e a chave de ligar. */
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { MAIOR_META, MENOR_META, metaDigitada } from '../corrida/meta';
import type { Tema } from '../preferencias';
import { IGUAL_AO_CELULAR } from '../textos';
import { Icone } from './Icone';

interface PropsDaEscolha<T extends string | number> {
  nome: string;
  opcoes: readonly { valor: T; conteudo: ReactNode }[];
  valor: T;
  aoMudar: (valor: T) => void;
  /** Só mostra: quem escolhe é outra pessoa. */
  parada?: boolean;
}

const PASSO_DA_SETA: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

export function Escolha<T extends string | number>({ nome, opcoes, valor, aoMudar, parada = false }: PropsDaEscolha<T>) {
  // Como todo grupo de opções: o Tab para uma vez só, na escolhida, e as setas mudam.
  const aoTeclar = (e: KeyboardEvent<HTMLElement>) => {
    const passo = PASSO_DA_SETA[e.key];
    if (!passo || parada) return;
    e.preventDefault();
    const i = (opcoes.findIndex((o) => o.valor === valor) + passo + opcoes.length) % opcoes.length;
    (e.currentTarget.children[i] as HTMLElement).focus();
    aoMudar(opcoes[i].valor);
  };
  return (
    <div className="pl-escolha" role="radiogroup" aria-label={nome} aria-disabled={parada} onKeyDown={aoTeclar}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={o.valor === valor} tabIndex={o.valor === valor ? 0 : -1} disabled={parada} onClick={() => aoMudar(o.valor)}>
          {o.conteudo}
        </button>
      ))}
    </div>
  );
}

const TEMAS: readonly { valor: Tema; conteudo: string }[] = [
  { valor: 'sistema', conteudo: IGUAL_AO_CELULAR },
  { valor: 'claro', conteudo: 'Claro' },
  { valor: 'escuro', conteudo: 'Escuro' },
];

export function EscolhaDoTema({ valor, aoMudar }: { valor: Tema; aoMudar: (tema: Tema) => void }) {
  return <Escolha nome="Tema" opcoes={TEMAS} valor={valor} aoMudar={aoMudar} />;
}

/** Quantas palavras: no − e no +, ou digitando. Um campo vazio ainda não é escolha, e ao sair dele volta o número. */
export function Quantidade({ nome, valor, aoMudar }: { nome: string; valor: number; aoMudar: (valor: number) => void }) {
  const [vazio, setVazio] = useState(false);
  const aoDigitar = (texto: string) => {
    const meta = metaDigitada(texto);
    setVazio(meta === null);
    if (meta !== null && meta !== valor) aoMudar(meta);
  };
  return (
    <div className="pl-quantidade" role="group" aria-label={nome}>
      <button type="button" aria-label="Menos uma palavra" disabled={valor <= MENOR_META} onClick={() => aoMudar(valor - 1)}>
        <Icone nome="menos" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        aria-label={nome}
        value={vazio ? '' : valor}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => aoDigitar(e.currentTarget.value)}
        onBlur={() => setVazio(false)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button type="button" aria-label="Mais uma palavra" disabled={valor >= MAIOR_META} onClick={() => aoMudar(valor + 1)}>
        <Icone nome="mais" />
      </button>
    </div>
  );
}

export function Chave({ nome, ligada, aoMudar }: { nome: string; ligada: boolean; aoMudar: (ligada: boolean) => void }) {
  return (
    <button type="button" className="pl-chave" role="switch" aria-checked={ligada} onClick={() => aoMudar(!ligada)}>
      <span>{nome}</span>
      <i />
    </button>
  );
}
