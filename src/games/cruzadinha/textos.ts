/** O nome do jogo e os textos da tela (design 4.1). O nome fica só aqui. */
import type { Guardado, Partida } from './regras';

export const NOME = 'Ciranda';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const partes = (data: string) => data.split('-').map(Number);

export const plural = (n: number, um: string, varios: string): string => (n === 1 ? um : varios);
export const contar = (n: number, um: string, varios: string): string => `${n} ${plural(n, um, varios)}`;
export const maiuscula = (p: string): string => p.toUpperCase();
/** "avó/avô" → "AVÓ / AVÔ". */
export const mostrarExtra = (e: string): string => maiuscula(e).replace('/', ' / ');

/** "23 de dezembro". */
export function diaEMes(data: string): string {
  const [, m, d] = partes(data);
  return `${d === 1 ? '1º' : d} de ${MESES[m - 1]}`;
}
/** "Quarta, 23 de dezembro". */
export function diaPorExtenso(data: string): string {
  const [a, m, d] = partes(data);
  return `${DIAS[new Date(a, m - 1, d).getDay()]}, ${diaEMes(data)}`;
}
export const mesEAno = (ano: number, mes: number): string => `${MESES[mes - 1]} de ${ano}`;
/** Quantos vãos antes do dia 1, com a semana começando na segunda. */
export const vaosDoMes = (ano: number, mes: number): number => (new Date(ano, mes - 1, 1).getDay() + 6) % 7;

export const andamento = (p: Partida): string => `${p.achadas.length} de ${p.quantas} palavras`;
/** "Desafio de hoje", "Desafio de 5 de dezembro" ou "Jogo livre". */
export const deQue = (p: Partida, hoje: string): string => (p.data ? `Desafio de ${p.data === hoje ? 'hoje' : diaEMes(p.data)}` : 'Jogo livre');
/** A linha do "Continuar partida" no catálogo. Com duas guardadas, cita as duas: o × de lá apaga ambas. */
export function resumo(g: Guardado): string {
  const nome = (p: Partida) => (p.data ? 'Desafio do dia' : 'Jogo livre');
  const p = g[g.ativa]!;
  const outra = g[g.ativa === 'livre' ? 'dia' : 'livre'];
  const partes = outra ? [p, outra].map((x) => `${nome(x)} ${x.achadas.length} de ${x.quantas}`) : [nome(p), andamento(p)];
  return partes.join(' · ');
}
/** "8 palavras · 3 extras · sem dica". */
export function placarFinal(palavras: number, extras: number, dicas: number): string {
  return [contar(palavras, 'palavra', 'palavras'), extras ? contar(extras, 'extra', 'extras') : '', dicas ? contar(dicas, 'dica', 'dicas') : 'sem dica'].filter(Boolean).join(' · ');
}

export const TROCAR_LIVRE = 'Trocar a partida guardada por uma nova?';
export const PERDE_LIVRE = 'O que você já fez nela será perdido.';
export const trocarDia = (guardado: string, hoje: string): string => `O desafio de ${guardado === hoje ? 'hoje' : diaEMes(guardado)} está pela metade. Trocar por este?`;
export const PERDE_DIA = 'O que você já fez nele será perdido.';

/** O texto da tela de créditos (ferramentas/cruzadinha/CREDITOS.md), antes e depois do endereço dele. */
export const CREDITO_DAS_PALAVRAS = [
  'lista derivada do VERO 3.2, o verificador ortográfico do LibreOffice. Copyright © 2006–2013 Raimundo Santos Moura e colaboradores. Licenças LGPL 3 e MPL 2.0, sem garantia; a lista, o programa que a gerou e as licenças estão no repositório',
  '. O uso das palavras foi conferido com FrequencyWords, de Hermit Dave (CC BY-SA 4.0), feito das legendas do OpenSubtitles.',
] as const;

export const medida = (letras: number, quantas: number): string => `${letras} letras, ${quantas} palavras`;
export const PARTIDA_DESCARTADA = 'A partida guardada não abriu e foi descartada.';
export const MUDOU_FORA = 'Esta partida mudou em outra aba.';
export const VIRE_O_CELULAR = 'Vire o celular em pé para jogar';
/** "23 de dezembro, hoje: pronto". */
export const diaFalado = (data: string, hoje: string, como: 'pronto' | 'pela metade' | 'em aberto'): string => `${diaEMes(data)}${data === hoje ? ', hoje' : ''}: ${como}`;
/** "RAP, AVÓ / AVÔ e mais 3". */
export function listaDeExtras(extras: readonly string[], cabem = Infinity): string {
  const sobra = extras.length - cabem;
  return extras.slice(0, cabem).map(mostrarExtra).join(', ') + (sobra > 0 ? ` e mais ${sobra}` : '');
}
