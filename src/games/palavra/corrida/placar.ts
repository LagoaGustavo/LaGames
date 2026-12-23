/**
 * O placar da corrida (design 7.1 e 7.4). Puro: o servidor ordena; o celular só recorta a fita.
 *
 * Na frente, quem acertou mais: quem completou a meta fica sozinho em 1º, porque a corrida acaba ali.
 * Empatou, fica na frente quem chegou ANTES àquele número, na hora do servidor; o mesmo milissegundo
 * divide o lugar, e quem termina com zero divide o último.
 */
import type { Corredor, Corrida, Fechada, LinhaDoPlacar } from './tipos';

/** As palavras que alguém acertou, na ordem: o que conta para a meta. */
export const certasDe = ({ fechadas }: Corredor): Fechada[] => fechadas.filter((f) => f.como === 'certa');

/** Todo mundo que entrou na corrida, na ordem: quem atrasou e quem caiu continuam aqui. */
export function placarDa({ pessoas }: Corrida): LinhaDoPlacar[] {
  const linhas = Object.entries(pessoas).map(([id, pessoa]) => {
    const certas = certasDe(pessoa);
    return { id, certas: certas.length, chegouEm: certas.at(-1)?.em ?? 0 };
  });
  linhas.sort((a, b) => b.certas - a.certas || a.chegouEm - b.chegouEm);
  let lugar = 0;
  return linhas.map(({ id, certas, chegouEm }, i) => {
    const deCima = linhas[i - 1];
    if (deCima?.certas !== certas || deCima.chegouEm !== chegouEm) lugar = i + 1;
    return { id, certas, lugar };
  });
}

/**
 * As 3 pessoas da fita: se eu lidero, eu e as duas seguintes; em 2º, quem lidera, eu e a seguinte; do
 * 3º em diante, quem lidera, quem está logo acima de mim, e eu.
 */
export function fitaDo(placar: readonly LinhaDoPlacar[], eu: string): LinhaDoPlacar[] {
  const onde = placar.findIndex((l) => l.id === eu);
  return onde < 2 ? placar.slice(0, 3) : [placar[0], placar[onde - 1], placar[onde]];
}

/** Quem ficou na frente de alguém com o mesmo número de acertos: chegou a ele antes. */
export function chegouAntes(placar: readonly LinhaDoPlacar[], i: number): boolean {
  const { certas, lugar } = placar[i];
  return placar.some((l) => l.certas === certas && l.lugar > lugar);
}
