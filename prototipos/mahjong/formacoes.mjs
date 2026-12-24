/** Formações nossas, desenhadas para celular em pé: no máximo 8 colunas. Nomes provisórios. */
import { lerFormacao } from './base.mjs';
/** Colunas de peças: os mesmos x, em cada y. */
const em = (xs, ys) => ({ soltas: xs.flatMap((x) => ys.map((y) => [x, y])) });
const brutas = [
  // As três de 7 colunas seguem a regra do estudo: a camada de cima fica meia peça ao lado, e nenhuma peça começa escondida.
  { id: 'curta-janela', nome: 'Janela', camadas: [
    { linhas: ['.XXXXX.', 'XXXXXXX', 'XXX.XXX', 'XX...XX', 'XXX.XXX', 'XXXXXXX', '.XXXXX.'] },
    { dx: 1, dy: 1, linhas: ['......', 'X....X', 'X....X', 'X....X', 'X....X'] },
  ] },
  { id: 'curta-laco', nome: 'Laço', camadas: [
    { linhas: ['XXX.XXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.', '.XXXXX.', 'XXXXXXX', 'XXX.XXX'] },
    [{ dx: 1, dy: 1, linhas: ['.X..X.', '......', '.X..X.', '.X..X.', '......', '.X..X.'] }, { dy: 1, linhas: ['.......', '.......', '...X...'] }],
  ] },
  { id: 'media-ilha', nome: 'Ilha', camadas: [
    { linhas: ['.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'] },
    [{ dx: 1, linhas: ['......', '.X..X.', '.X..X.', '.X..X.', '.X..X.', '.X..X.', '.X..X.'] }, { dy: 1, linhas: ['...X...', '.......', '...X...', '.......', '...X...', '.......', '...X...'] }],
    { dx: 1, dy: 1, linhas: ['......', '.X..X.', '......', '......', '......', '.X..X.'] },
  ] },
  { id: 'curta-pipa', nome: 'Pipa', camadas: [
    { linhas: ['..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'] },
    [em([3, 9], [3, 5, 7, 9]), em([6], [1, 11])],
  ] },
  { id: 'curta-balaio', nome: 'Balaio', camadas: [
    { linhas: ['XX...XX', 'XX...XX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '.XXXXX.'] },
    [em([1, 11], [1]), em([3, 9], [5, 7, 9]), em([6], [7])],
  ] },
  { id: 'media-sanfona', nome: 'Sanfona', camadas: [
    { linhas: ['XXXXXXX', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '.XXXXX.', 'XXXXXXX', '.XXXXX.', 'XXXXXXX'] },
    [em([3, 9], [1, 3, 5, 7, 9, 11, 13]), em([6], [1, 5, 9, 13])],
    em([3, 9], [2, 12]),
  ] },
  { id: 'media-portao', nome: 'Portão', camadas: [
    { linhas: ['XXX.XXX', 'XXX.XXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXX.XXX', 'XXX.XXX'] },
    [em([3, 9], [1, 3, 5, 7, 9, 11, 13]), em([6], [5, 9])],
    em([3, 9], [2, 12]),
  ] },
  { id: 'media-quintal', nome: 'Quintal', camadas: [
    { linhas: ['XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXX.XXX', 'XXX.XXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX'] },
    em([1, 11], [1, 3, 5, 7, 9, 11, 13]),
    em([1, 11], [2, 12]),
  ] },
  { id: 'media-ponte', nome: 'Ponte', camadas: [
    { linhas: ['XX....XX', 'XXX..XXX', 'XXXXXXXX', '.XXXXXX.', '.XXXXXX.', 'XXXXXXXX', 'XXX..XXX', 'XX....XX'] },
    { linhas: ['........', '>X....X', '..XXXX..', '..XXXX..', '..XXXX..', '..XXXX..', '>X....X', '........'] },
    { linhas: ['........', '........', '........', '>..XX', '>..XX', '........', '........', '........'] },
  ] },
  { id: 'longa-morro', nome: 'Morro', camadas: [
    { linhas: ['.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.'] },
    { linhas: ['........', '..XXXX..', '.XXXXXX.', '.XXXXXX.', '.XXXXXX.', '.XXXXXX.', '..XXXX..', '........'] },
    { linhas: ['........', '........', '..XXXX..', '..X..X..', '..X..X..', '..XXXX..', '........', '........'] },
  ] },
  { id: 'longa-vila', nome: 'Vila', camadas: [
    { linhas: ['XXX..XXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '.XXXXXX.', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXX..XXX'] },
    { linhas: ['.X....X.', '.XX..XX.', '.XXXXXX.', '..XXXX..', '..X..X..', '..XXXX..', '.XXXXXX.', '.XX..XX.', '.X....X.'] },
    { linhas: ['........', '.X....X.', '........', '..X..X..', '........', '..X..X..', '........', '.X....X.', '........'] },
  ] },
];
export const formacoes = brutas.map(lerFormacao);
export const porId = (id) => formacoes.find((f) => f.id === id);
