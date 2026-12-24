/** Só para testes: a regra do jogo escrita de outro jeito, direto das posições, sem as contas do motor. */
import { mesaCheia, montar, type Formacao, type Lugar, type Resta } from '../motor/geometria';
import type { Jogador } from '../motor/niveis';

/** Um punhado de peças ao acaso, para as contas que as formações do jogo não alcançam. */
export function formacaoDeMentira(id: string, lugares: readonly (readonly [x: number, y: number, z: number])[]): Formacao {
  return montar(id, id, 'curta', lugares.map(([x, y, z]) => ({ x, y, z })));
}

const encostam = (p: Lugar, q: Lugar) => Math.abs(p.y - q.y) < 2;

export function livrePelaRegra(f: Formacao, resta: Resta, i: number): boolean {
  const p = f.pos[i];
  const vizinhas = f.pos.filter((q, j) => j !== i && resta[j] && encostam(p, q));
  const emCima = vizinhas.some((q) => q.z === p.z + 1 && Math.abs(q.x - p.x) < 2);
  const lado = (d: number) => vizinhas.some((q) => q.z === p.z && q.x === p.x + d);
  return resta[i] === 1 && !emCima && !(lado(-2) && lado(2));
}

/** Refaz a ordem jogada a jogada. Devolve o que deu errado, ou null se ela limpa a mesa. */
export function reproduzir(f: Formacao, faces: readonly number[], inicio: Resta, ordem: readonly (readonly [number, number])[]): string | null {
  const resta = Uint8Array.from(inicio);
  for (const [k, [a, b]] of ordem.entries()) {
    if (a === b || faces[a] !== faces[b]) return `jogada ${k}: ${a} e ${b} não são um par`;
    for (const i of [a, b]) if (!livrePelaRegra(f, resta, i)) return `jogada ${k}: ${i} não está livre`;
    resta[a] = resta[b] = 0;
  }
  return resta.includes(1) ? 'sobrou peça' : null;
}

/** Problemas de uma formação: número ímpar, peças sobrepostas, peça sem apoio inteiro. */
export function defeitos(f: Formacao): string[] {
  const erros: string[] = [];
  if (f.n % 2) erros.push('número ímpar de peças');
  const quartos = ({ x, y }: Lugar, z: number) => [`${x},${y},${z}`, `${x + 1},${y},${z}`, `${x},${y + 1},${z}`, `${x + 1},${y + 1},${z}`];
  const cheios = new Set<string>();
  for (const p of f.pos) {
    for (const q of quartos(p, p.z)) {
      if (cheios.has(q)) erros.push(`sobrepostas em ${q}`);
      cheios.add(q);
    }
  }
  for (const p of f.pos) if (p.z > 0 && !quartos(p, p.z - 1).every((q) => cheios.has(q))) erros.push(`sem apoio: ${p.x},${p.y},${p.z}`);
  return erros;
}

/** Peças sem nenhum pedaço à vista com a mesa cheia. */
export function escondidas(f: Formacao): Lugar[] {
  const coberto = (x: number, y: number, z: number) => f.pos.some((q) => q.z > z && x >= q.x && x < q.x + 2 && y >= q.y && y < q.y + 2);
  return f.pos.filter(({ x, y, z }) => coberto(x, y, z) && coberto(x + 1, y, z) && coberto(x, y + 1, z) && coberto(x + 1, y + 1, z));
}

/** O jogador que tira qualquer par que vê. */
export const aoAcaso: Jogador = (_f, _resta, _faces, ps, sorteio) => ps[Math.floor(sorteio() * ps.length)];

/** A mesa cheia sem as primeiras jogadas. */
export function mesaDepois(f: Formacao, jogadas: readonly (readonly [number, number])[], quantas: number): Resta {
  const resta = mesaCheia(f);
  for (const [a, b] of jogadas.slice(0, quantas)) resta[a] = resta[b] = 0;
  return resta;
}
