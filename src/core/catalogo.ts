import type { Manifesto, Modo } from './jogo';

/**
 * O catálogo se monta sozinho: toda pasta em src/games/ com um manifest.ts
 * entra. Adicionar um jogo = criar a pasta; não há lista para atualizar.
 */
const manifestos = import.meta.glob<Manifesto>('../games/*/manifest.ts', {
  eager: true,
  import: 'default',
});

export const catalogo: readonly Manifesto[] = Object.entries(manifestos)
  .map(([caminho, jogo]) => {
    const pasta = caminho.split('/').at(-2);
    if (jogo.id !== pasta) {
      throw new Error(`O jogo em games/${pasta}/ declara id "${jogo.id}". Os dois devem ser iguais.`);
    }
    return jogo;
  })
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

export function buscarJogo(id: string): Manifesto | undefined {
  return catalogo.find((jogo) => jogo.id === id);
}

/** Jogos que suportam o modo; sem modo, todos. */
export function filtrarCatalogo(modo?: Modo): Manifesto[] {
  return catalogo.filter((jogo) => modo === undefined || jogo.modos[modo] !== undefined);
}
