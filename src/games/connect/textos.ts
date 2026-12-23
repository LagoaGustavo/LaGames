/** Datas e contagens por extenso, sem depender do idioma do aparelho. */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const partes = (data: string) => data.split('-').map(Number);

/** "22 de dezembro". */
export function diaEMes(data: string): string {
  const [, m, d] = partes(data);
  return `${d === 1 ? '1º' : d} de ${MESES[m - 1]}`;
}

/** "terça, 22 de dezembro". */
export function diaPorExtenso(data: string): string {
  const [a, m, d] = partes(data);
  return `${DIAS[new Date(a, m - 1, d).getDay()]}, ${diaEMes(data)}`;
}

export function mesEAno(ano: number, mes: number): string {
  return `${MESES[mes - 1]} de ${ano}`;
}

/** Quantas casas vazias vêm antes do dia 1, com a semana começando na segunda. */
export function vaosDoMes(ano: number, mes: number): number {
  return (new Date(ano, mes - 1, 1).getDay() + 6) % 7;
}

export function textoDasDicas(dicas: number): string {
  return dicas === 0 ? 'nenhuma' : String(dicas);
}

/** O recado embaixo do tabuleiro. */
export function recadoDaPartida(cheias: number, casas: number, sobrou: boolean): string {
  const faltam = casas - cheias;
  if (sobrou) return `Tudo ligado! ${faltam === 1 ? 'Falta 1 casa' : `Faltam ${faltam} casas`}.`;
  return `${cheias} de ${casas} casas`;
}
