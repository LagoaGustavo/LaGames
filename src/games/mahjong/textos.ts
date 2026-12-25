/** As frases do jogo (docs/jogos/mahjong-design.md). Datas e contagens não dependem do idioma do aparelho. */
import type { Lugar } from './motor/geometria';
import type { TamanhoLivre } from './preferencias';
import type { DicaDoMahjong } from './regras';

export const NOME_DO_TAMANHO: Readonly<Record<TamanhoLivre, string>> = { curta: 'Curta', media: 'Média', sortida: 'Sortida' };

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "24 pares", "1 par". */
export const textoDosPares = (n: number) => contar(n, 'par', 'pares');
/** O tamanho de uma mesa. */
export const medida = textoDosPares;

/* ------------------------------------------------------------------ Datas */

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "22 de dezembro", "1º de janeiro". */
export function diaEMes(data: string): string {
  const [, m, d] = data.split('-').map(Number);
  return `${d === 1 ? '1º' : d} de ${MESES[m - 1]}`;
}

/** "22/12", na miniatura do jogo livre. */
export function diaCurto(data: string): string {
  const [, m, d] = data.split('-').map(Number);
  return `${d}/${m}`;
}

export function mesEAno(ano: number, mes: number): string {
  return `${MESES[mes - 1]} de ${ano}`;
}

/** Quantas casas vazias vêm antes do dia 1, com a semana começando no domingo. */
export function vaosDoMes(ano: number, mes: number): number {
  return new Date(ano, mes - 1, 1).getDay();
}

/** Que partida é esta: "Desafio do dia", "22 de dezembro" (um dia passado) ou "Jogo livre". */
export function nomeDaPartida(data: string | null, hoje: string): string {
  if (data === null) return 'Jogo livre';
  return data === hoje ? 'Desafio do dia' : diaEMes(data);
}

/* ------------------------------------------------------------------ Partida */

/** Na linha de recado, embaixo do espaço. */
export const RECADO_DO_RECOMECO = 'Desfazer traz a partida de volta.';
export const ESPACO_CHEIO = 'Espaço cheio. Toque numa para devolver.';

export const parDe = (desenho: string) => `Par de ${desenho}`;

/** A dica marca as peças na tela; a frase só diz o que fazer com elas. */
export function recadoDaDica({ mesa, espaco }: DicaDoMahjong, nome: (i: number) => string): string {
  if (!mesa.length) return 'Devolva esta.';
  return mesa.length + (espaco < 0 ? 0 : 1) === 2 ? parDe(nome(mesa[0])) : 'Pegue esta.';
}
/** O mesmo, para quem não vê a marca. */
export function falaDaDica(dica: DicaDoMahjong, nome: (i: number) => string): string {
  const { mesa, espaco } = dica;
  if (!mesa.length) return `Devolva ${nome(espaco)}, que está no espaço.`;
  if (espaco >= 0) return `${recadoDaDica(dica, nome)}. Uma está no espaço.`;
  return mesa.length === 2 ? `${recadoDaDica(dica, nome)}.` : `Pegue ${nome(mesa[0])}.`;
}

export const FOLHA_TROCAR = {
  titulo: 'Trocar a partida guardada por uma nova?',
  continuar: 'Continuar a guardada',
  trocar: 'Começar outra',
} as const;

export const PREPARANDO = 'Arrumando a mesa…';
export const PARTIDA_PERDIDA = 'A partida guardada se perdeu.';

export const COMO_JOGAR = [
  { titulo: 'Ache o par.', texto: 'Toque numa peça livre e ela sobe para o espaço. Achou a igual, as duas somem.' },
  { titulo: 'Só as livres.', texto: 'Uma peça está livre quando não tem nada em cima e um dos lados, esquerdo ou direito, está vazio.' },
  { titulo: 'Cabem 4 no espaço.', texto: 'Encheu? Toque numa delas para devolver. Sempre dá para terminar.' },
] as const;

/* ------------------------------------------------------------------ Folheto */

/** "1 min 35 s". */
export function duracao(ms: number): string {
  const total = Math.floor(ms / 1000);
  const minutos = Math.floor(total / 60);
  return minutos ? `${minutos} min ${total % 60} s` : `${total} s`;
}

export const textoDasDicas = (n: number) => (n ? contar(n, 'dica', 'dicas') : 'Sem dica');
export const textoDosRearranjos = (n: number) => `Embaralhou ${contar(n, 'vez', 'vezes')}`;

/** O que está escrito no papel: "23 de dezembro" ou "Jogo livre". */
export const tituloDoFolheto = (data: string | null) => (data === null ? 'Jogo livre' : diaEMes(data));

/** O folheto inteiro, para o leitor de tela. `ultimo` é o desenho grande. */
export function falaDoFolheto(data: string | null, ultimo: string): string {
  return `Folheto ${data === null ? 'do jogo livre' : `de ${diaEMes(data)}`}. No meio: ${ultimo}.`;
}

/** Embaixo do mês, em Meus folhetos. `faltam`: há dia que ainda pode ser jogado. */
export function textoDoMes(folhetos: number, faltam: boolean): string {
  const quantos = `${folhetos ? contar(folhetos, 'folheto', 'folhetos') : 'Nenhum folheto'} neste mês.`;
  return faltam ? `${quantos} Os dias tracejados ainda podem ser jogados.` : quantos;
}

/* ------------------------------------------------------------------ Leitor de tela */

/** A posição vem em meias peças: a que fica no meio de duas diz as duas. */
function onde(meias: number, uma: string, varias: string): string {
  return meias % 2 ? `entre as ${varias} ${(meias + 1) / 2} e ${(meias + 3) / 2}` : `${uma} ${meias / 2 + 1}`;
}

/** "Galo, livre, linha 3, coluna 5, camada 2". Com a dica na tela, as duas dela dizem "Galo, livre, dica, linha 3...". */
export function nomeDaPeca(desenho: string, estaLivre: boolean, { x, y, z }: Lugar, naDica = false): string {
  return `${desenho}, ${estaLivre ? 'livre' : 'presa'}, ${naDica ? 'dica, ' : ''}${onde(y, 'linha', 'linhas')}, ${onde(x, 'coluna', 'colunas')}, camada ${z + 1}`;
}

/** O botão de uma peça guardada no espaço. */
export const nomeNoEspaco = (desenho: string, naDica = false) => `${desenho}, no espaço${naDica ? ', dica' : ''}. Devolver.`;

export const falas = {
  par: (desenho: string, faltam: number) => `${parDe(desenho)}. ${faltam ? textoDosPares(faltam) : 'Mesa limpa'}.`,
  guardou: (desenho: string, noEspaco: number, cabem: number) => `${desenho} no espaço, ${noEspaco} de ${cabem}.`,
  devolveu: (desenho: string) => `${desenho} de volta à mesa.`,
  presa: (desenho: string) => `${desenho}: peça presa.`,
  embaralhe: 'Embaralhe as peças para continuar.',
  desfez: (faltam: number) => `Jogada desfeita. ${textoDosPares(faltam)}.`,
  recomecou: `Mesa recomeçada. ${RECADO_DO_RECOMECO}`,
  embaralhou: 'Peças embaralhadas.',
} as const;
