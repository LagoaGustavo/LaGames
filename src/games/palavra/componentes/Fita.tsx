/**
 * A fita da corrida (design 7.4), no lugar do recado: 3 pessoas, na ordem do placar, só com nome e
 * acertos, e a peça de cada uma enche rumo à meta. A de quem acaba de acertar pulsa. Tocar nela abre e
 * fecha o placar inteiro.
 */
import { memo } from 'react';
import { fitaDo } from '../corrida/placar';
import type { LinhaDoPlacar } from '../corrida/tipos';
import { usePulso } from '../ganchos';
import { nomeCurto } from '../textos';
import { Trilha } from './Progresso';

interface Props {
  placar: readonly LinhaDoPlacar[];
  meta: number;
  eu: string;
  nomeDe: (id: string) => string;
  reduzido: boolean;
  /** O placar inteiro está aberto. */
  aberta: boolean;
  aoTocar: () => void;
}

export const Fita = memo(function Fita({ placar, meta, eu, nomeDe, reduzido, aberta, aoTocar }: Props) {
  return (
    <button type="button" className="pl-recado pl-fita" aria-label="Ver o placar" aria-expanded={aberta} onClick={aoTocar}>
      {fitaDo(placar, eu).map(({ id, certas }) => (
        <Peca key={id} nome={nomeCurto(nomeDe(id))} certas={certas} meta={meta} minha={id === eu} reduzido={reduzido} />
      ))}
    </button>
  );
});

function Peca({ nome, certas, meta, minha, reduzido }: { nome: string; certas: number; meta: number; minha: boolean; reduzido: boolean }) {
  const peca = usePulso<HTMLSpanElement>(certas, reduzido);
  return (
    <span ref={peca} className={minha ? 'pl-eu' : undefined}>
      <Trilha certas={certas} meta={meta} />
      <i>{nome}</i> <b>{certas}</b>
    </span>
  );
}
