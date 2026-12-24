/** As frases do jogo (docs/jogos/mahjong-design.md). Datas e contagens não dependem do idioma do aparelho. */
import type { Lugar, Tamanho } from './motor/geometria';
import type { Nivel } from './motor/niveis';

export const NOME_DO_TAMANHO: Readonly<Record<Tamanho, string>> = { curta: 'Curta', media: 'Média' };
export const NOME_DO_NIVEL: Readonly<Record<Nivel, string>> = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };

/** Na tela Jogo livre. */
export const SOBRE_O_TAMANHO: Readonly<Record<Tamanho, string>> = { curta: 'uns 24 pares', media: 'uns 36 pares' };
export const SOBRE_O_NIVEL: Readonly<Record<Nivel, string>> = {
  facil: 'Qualquer par serve. Nunca trava.',
  medio: 'Um par errado pode travar a mesa.',
  dificil: 'Trava fácil. Olhe antes de tirar.',
};

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "24 pares", "1 par". */
export const textoDosPares = (n: number) => contar(n, 'par', 'pares');
/** O tamanho e o nível juntos: "36 pares · Médio". Nunca "Média · Médio". */
export const medida = (pares: number, nivel: Nivel) => `${textoDosPares(pares)} · ${NOME_DO_NIVEL[nivel]}`;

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

/** O alto da tela enquanto a pessoa não joga, depois de Recomeçar. */
export const RECADO_DO_RECOMECO = 'Desfazer traz a partida de volta.';

export const parDe = (desenho: string) => `Par de ${desenho}`;

/** A faixa, quando faltam `voltar` jogadas para ter saída de novo. Sem nada a voltar: ''. */
export function textoDaFaixa(voltar: number): string {
  if (!voltar) return '';
  return `Assim não dá para terminar. ${voltar === 1 ? 'Desfaça.' : `Volte ${voltar}.`}`;
}

const voltarJogadas = (n: number) => `Voltar ${contar(n, 'jogada', 'jogadas')}`;

/** O botão Desfazer, que com a faixa na tela volta tudo de uma vez. */
export function textoDoDesfazer(voltar: number): string {
  return voltar > 1 ? voltarJogadas(voltar) : 'Desfazer';
}

export const FOLHA_TRAVOU = { titulo: 'Nenhum par livre', voltar: voltarJogadas, rearranjar: 'Rearranjar as peças' } as const;
export const FOLHA_TROCAR = {
  titulo: 'Trocar a partida guardada por uma nova?',
  continuar: 'Continuar a guardada',
  trocar: 'Começar outra',
} as const;

export const PREPARANDO = 'Arrumando a mesa…';
export const PARTIDA_PERDIDA = 'A partida guardada se perdeu.';

export const COMO_JOGAR = [
  { titulo: 'Ache o par.', texto: 'Toque em duas peças iguais e elas saem da mesa.' },
  { titulo: 'Só as livres.', texto: 'Uma peça está livre quando não tem nada em cima e um dos lados, esquerdo ou direito, está vazio.' },
  {
    titulo: 'Limpe a mesa',
    texto: 'e ganhe o folheto da partida. Sempre dá para terminar. Se uma jogada estragar isso, o jogo avisa, e é só desfazer.',
  },
] as const;

/* ------------------------------------------------------------------ Folheto */

/** "1 min 35 s". */
export function duracao(ms: number): string {
  const total = Math.floor(ms / 1000);
  const minutos = Math.floor(total / 60);
  return minutos ? `${minutos} min ${total % 60} s` : `${total} s`;
}

export const textoDasDicas = (n: number) => (n ? contar(n, 'dica', 'dicas') : 'Sem dica');
export const textoDosRearranjos = (n: number) => contar(n, 'rearranjo', 'rearranjos');

/** O que está escrito no papel: "23 de dezembro" ou "Jogo livre". */
export const tituloDoFolheto = (data: string | null) => (data === null ? 'Jogo livre' : diaEMes(data));

/** O folheto inteiro, para o leitor de tela. `ultimo` é o desenho grande. */
export function falaDoFolheto(data: string | null, nivel: Nivel, ultimo: string): string {
  return `Folheto ${data === null ? 'do jogo livre' : `de ${diaEMes(data)}`}, nível ${NOME_DO_NIVEL[nivel]}. No meio: ${ultimo}.`;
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

export const falas = {
  par: (desenho: string, faltam: number) => `${parDe(desenho)}. ${faltam ? textoDosPares(faltam) : 'Mesa limpa'}.`,
  presa: (desenho: string) => `${desenho}: peça presa.`,
  desfez: (jogadas: number, faltam: number) => `${jogadas === 1 ? 'Jogada desfeita' : `${jogadas} jogadas desfeitas`}. ${textoDosPares(faltam)}.`,
  recomecou: `Mesa recomeçada. ${RECADO_DO_RECOMECO}`,
  rearranjou: 'Peças rearranjadas. Agora dá para terminar.',
} as const;
