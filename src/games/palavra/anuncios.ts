/**
 * O que o leitor de tela lê e fala (design, seção 8). Puro: quem fala é a região viva de cada tela
 * (componentes/Falado.tsx); o texto de cada linha da grade também sai daqui.
 */
import { LETRAS, TENTATIVAS, type Dica } from './motor/dicas';
import { letrasDe, type Rascunho } from './rascunho';
import { emLista, NOME_DA_DICA, progresso } from './textos';

/** Um palpite respondido, com a grafia certa. */
interface Dito {
  grafia: string;
  dicas: readonly Dica[];
}

/**
 * "O no lugar. T em outro lugar. E, M e P não estão." Letra repetida: com dicas diferentes, diz qual é
 * ("1º R no lugar. E em outro lugar. 2º R, A e 3º R não estão."); acesas igual, quantas ("os 2 S no lugar").
 */
function dicasFaladas({ grafia, dicas }: Dito): string {
  const letras = [...grafia.toUpperCase()];
  // Á e A são a mesma letra para as dicas; na fala, cada uma sai como está escrita.
  const base = letras.map((l) => l.normalize('NFD')[0]);
  const nomes = letras.map((letra, i) => {
    const iguais = base.flatMap((b, j) => (b === base[i] ? [j] : []));
    if (iguais.some((j) => dicas[j] !== dicas[i])) return `${iguais.indexOf(i) + 1}º ${letra}`;
    return iguais.length > 1 && dicas[i] ? `os ${iguais.length} ${base[i]}` : letra;
  });
  return ([2, 1, 0] as const)
    .map((dica) => {
      const quais = [...new Set(nomes.filter((_, i) => dicas[i] === dica))];
      return quais.length ? `${emLista(quais)} ${quais.length > 1 && dica === 0 ? 'não estão' : NOME_DA_DICA[dica]}.` : null;
    })
    .filter((frase) => frase !== null)
    .join(' ');
}

const certa = ({ dicas }: Dito): boolean => dicas.every((d) => d === 2);

/** Um palpite: "Tentativa 1 de 6, TEMPO. O no lugar…" ou, na certa, "Acertou: CANTO, em 3 de 6." `n` conta de 1. */
export function lanceFalado(n: number, lance: Dito): string {
  const palavra = lance.grafia.toUpperCase();
  return certa(lance) ? `Acertou: ${palavra}, em ${n} de ${TENTATIVAS}.` : `Tentativa ${n} de ${TENTATIVAS}, ${palavra}. ${dicasFaladas(lance)}`;
}

/** O que se escreve agora: "C, A, N, faltam 2"; com uma casa vazia no meio, "C, vazia, N, faltam 3". */
export function rascunhoFalado(rascunho: Rascunho): string {
  const { casas, tocada } = rascunho;
  const faltam = LETRAS - letrasDe(rascunho).length;
  if (faltam === LETRAS) return `Linha da vez, faltam ${LETRAS}`;
  const ate = casas.map(Boolean).lastIndexOf(true) + 1;
  const partes = casas.slice(0, ate).map((l, i) => (l ? l.toUpperCase() : 'vazia') + (tocada === i ? ' escolhida' : ''));
  if (faltam) partes.push(`falta${faltam > 1 ? 'm' : ''} ${faltam}`);
  return partes.join(', ');
}

/** Uma linha da grade, do jeito que ela está. */
export function linhaFalada(n: number, lance: Dito | undefined, enviado: string | null, rascunho: Rascunho | null): string {
  if (lance) return lanceFalado(n, lance);
  if (enviado) return `${enviado.toUpperCase()}, esperando a resposta`;
  return rascunho ? rascunhoFalado(rascunho) : 'Linha livre';
}

/** Na corrida, o acerto já diz como fica: "Acertou: LIVRO, em 3 de 6. 4 de 10." */
export const acertoNaCorrida = (n: number, lance: Dito, certas: number, meta: number): string => `${lanceFalado(n, lance)} ${progresso(certas, meta)}.`;

/** O fim da corrida: quem ganhou, em quanto tempo e em que lugar fiquei. `eu` null: só assisti. */
export function fimFalado(titulo: string, resumo: string, eu: { lugar: number; certas: number } | null): string {
  return `${titulo} ${resumo}${/[.!]$/.test(resumo) ? '' : '.'}${eu ? ` Você ficou em ${eu.lugar}º lugar, com ${eu.certas}.` : ''}`;
}
