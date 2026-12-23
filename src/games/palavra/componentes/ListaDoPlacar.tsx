/**
 * O placar inteiro (design, telas [14] e [16]): lugar, nome, acertos e uma trilha que enche até a meta;
 * a minha em azul. Só esta lista rola, e já se abre na minha linha.
 */
import { useLayoutEffect, useRef } from 'react';
import { chegouAntes } from '../corrida/placar';
import type { LinhaDoPlacar } from '../corrida/tipos';
import { chegouAntesA, entrouAos } from '../textos';
import { Trilha } from './Progresso';

interface Props {
  placar: readonly LinhaDoPlacar[];
  meta: number;
  eu: string;
  nomeDe: (id: string) => string;
  /** Quem entrou com a corrida andando: quanto depois da largada (ms). */
  atrasos?: Readonly<Record<string, number>>;
}

export function ListaDoPlacar({ placar, meta, eu, nomeDe, atrasos = {} }: Props) {
  const lista = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    // Sem scrollIntoView, que rolaria também o que está em volta.
    const { current: el } = lista;
    const minha = el!.querySelector<HTMLElement>('.pl-eu');
    if (minha) el!.scrollTop = minha.offsetTop - (el!.clientHeight - minha.offsetHeight) / 2;
  }, []);

  return (
    <ol ref={lista} className="pl-placar pl-rola">
      {placar.map(({ id, certas, lugar }, i) => {
        const nota = atrasos[id] !== undefined ? entrouAos(atrasos[id]) : chegouAntes(placar, i) ? chegouAntesA(certas) : null;
        return (
          <li key={id} className={id === eu ? 'pl-eu' : undefined}>
            <b>{lugar}</b>
            <span>
              {nomeDe(id)} {nota && <small>{nota}</small>}
            </span>
            <b>{certas}</b>
            <Trilha certas={certas} meta={meta} />
          </li>
        );
      })}
    </ol>
  );
}
