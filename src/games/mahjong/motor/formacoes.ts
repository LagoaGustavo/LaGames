/**
 * As formações, em texto: cada X é uma peça. Todas têm 7 colunas, e nenhuma peça começa escondida.
 *
 * FORMAÇÃO PUBLICADA NUNCA MUDA, nem a ordem das peças dentro dela: a semente de um dia passado precisa
 * dar a mesma mesa, e a partida salva guarda os lugares pelo número. Mudou, ganha outro id, e a antiga
 * continua aqui.
 */
import { montar, type Formacao, type Lugar, type Tamanho } from './geometria';

/** Um pedaço de camada: linhas de texto (deslocadas de dx e dy, em meias peças) ou peças soltas, [x, y] em meias peças. */
interface Pedaco {
  dx?: number;
  dy?: number;
  linhas?: readonly string[];
  soltas?: readonly (readonly [number, number])[];
}

/** Colunas de peças: os mesmos x, em cada y. */
function em(xs: readonly number[], ys: readonly number[]): Pedaco {
  return { soltas: xs.flatMap((x) => ys.map((y) => [x, y] as const)) };
}

function ler(id: string, nome: string, tamanho: Tamanho, camadas: readonly (readonly Pedaco[])[]): Formacao {
  const pos: Lugar[] = [];
  camadas.forEach((pedacos, z) => {
    for (const { dx = 0, dy = 0, linhas = [], soltas = [] } of pedacos) {
      for (const [x, y] of soltas) pos.push({ x, y, z });
      linhas.forEach((linha, l) => {
        [...linha].forEach((c, col) => {
          if (c === 'X') pos.push({ x: 2 * col + dx, y: 2 * l + dy, z });
        });
      });
    }
  });
  return montar(id, nome, tamanho, pos);
}

const janela = ler('curta-janela', 'Janela', 'curta', [
  [{ linhas: ['.XXXXX.', 'XXXXXXX', 'XXX.XXX', 'XX...XX', 'XXX.XXX', 'XXXXXXX', '.XXXXX.'] }],
  [{ dx: 1, dy: 1, linhas: ['......', 'X....X', 'X....X', 'X....X', 'X....X'] }],
]);
const laco = ler('curta-laco', 'Laço', 'curta', [
  [{ linhas: ['XXX.XXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.', '.XXXXX.', 'XXXXXXX', 'XXX.XXX'] }],
  [
    { dx: 1, dy: 1, linhas: ['.X..X.', '......', '.X..X.', '.X..X.', '......', '.X..X.'] },
    { dy: 1, linhas: ['.......', '.......', '...X...'] },
  ],
]);
const pipa = ler('curta-pipa', 'Pipa', 'curta', [
  [{ linhas: ['..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] }],
  [em([3, 9], [3, 5, 7, 9]), em([6], [1, 11])],
]);
const balaio = ler('curta-balaio', 'Balaio', 'curta', [
  [{ linhas: ['XX...XX', 'XX...XX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.'] }],
  [em([1, 11], [1]), em([3, 9], [5, 7, 9]), em([6], [7])],
]);
const ilha = ler('media-ilha', 'Ilha', 'media', [
  [{ linhas: ['.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'] }],
  [
    { dx: 1, linhas: ['......', '.X..X.', '.X..X.', '.X..X.', '.X..X.', '.X..X.', '.X..X.'] },
    { dy: 1, linhas: ['...X...', '.......', '...X...', '.......', '...X...', '.......', '...X...'] },
  ],
  [{ dx: 1, dy: 1, linhas: ['......', '.X..X.', '......', '......', '......', '.X..X.'] }],
]);
const sanfona = ler('media-sanfona', 'Sanfona', 'media', [
  [{ linhas: ['XXXXXXX', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '.XXXXX.', 'XXXXXXX', '.XXXXX.', 'XXXXXXX'] }],
  [em([3, 9], [1, 3, 5, 7, 9, 11, 13]), em([6], [1, 5, 9, 13])],
  [em([3, 9], [2, 12])],
]);
const portao = ler('media-portao', 'Portão', 'media', [
  [{ linhas: ['XXX.XXX', 'XXX.XXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXX.XXX', 'XXX.XXX'] }],
  [em([3, 9], [1, 3, 5, 7, 9, 11, 13]), em([6], [5, 9])],
  [em([3, 9], [2, 12])],
]);
const quintal = ler('media-quintal', 'Quintal', 'media', [
  [{ linhas: ['XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXX.XXX', 'XXX.XXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX'] }],
  [em([1, 11], [1, 3, 5, 7, 9, 11, 13])],
  [em([1, 11], [2, 12])],
]);

/** As sorteadas pela versão 1. A ordem também é do sorteio: nunca muda. */
export const FORMACOES_DA_V1: Readonly<Record<Tamanho, readonly Formacao[]>> = {
  curta: [janela, laco, pipa, balaio],
  media: [ilha, sanfona, portao, quintal],
};

/** Todas as já publicadas, inclusive as que saírem do sorteio: é por aqui que se abre uma partida salva. */
export const FORMACOES: readonly Formacao[] = [janela, laco, pipa, balaio, ilha, sanfona, portao, quintal];

export function formacaoPorId(id: string): Formacao | null {
  return FORMACOES.find((f) => f.id === id) ?? null;
}
