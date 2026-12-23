/**
 * As 10 cores, na ordem em que entram em jogo (design, seção 3). Cor nunca aparece sozinha num
 * texto: vem sempre com o símbolo ("o Anil (quadrado)").
 */
export interface Cor {
  nome: string;
  simbolo: string;
  artigo: 'o' | 'a';
}

export const CORES: readonly Cor[] = [
  { nome: 'Telha', simbolo: 'bola', artigo: 'a' },
  { nome: 'Anil', simbolo: 'quadrado', artigo: 'o' },
  { nome: 'Mostarda', simbolo: 'triângulo', artigo: 'a' },
  { nome: 'Mata', simbolo: 'cruz', artigo: 'a' },
  { nome: 'Céu', simbolo: 'losango', artigo: 'o' },
  { nome: 'Rosa', simbolo: 'coração', artigo: 'a' },
  { nome: 'Uva', simbolo: 'estrela', artigo: 'a' },
  { nome: 'Café', simbolo: 'lua', artigo: 'o' },
  { nome: 'Capim', simbolo: 'ampulheta', artigo: 'o' },
  { nome: 'Pedra', simbolo: 'raio', artigo: 'a' },
];

/** "Anil (quadrado)". */
export function nomeDaCor(cor: number): string {
  return `${CORES[cor].nome} (${CORES[cor].simbolo})`;
}

/** "o Anil (quadrado)". */
export function aCor(cor: number): string {
  return `${CORES[cor].artigo} ${nomeDaCor(cor)}`;
}

/** "do Anil (quadrado)", "da Rosa (coração)". */
export function daCor(cor: number): string {
  return `d${aCor(cor)}`;
}
