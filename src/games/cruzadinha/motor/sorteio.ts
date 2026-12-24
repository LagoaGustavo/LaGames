/**
 * Sorteio com semente, só com contas inteiras: a mesma semente dá a mesma partida em qualquer
 * celular. Mudar qualquer coisa aqui muda todas as partidas: obriga a subir o GERADOR (desafio.ts).
 */
export interface Sorteio {
  /** Um número inteiro de 0 a n − 1. */
  ate(n: number): number;
  /** Embaralha a lista no lugar e a devolve. */
  embaralhar<T>(lista: T[]): T[];
}

export function criarSorteio(semente: number): Sorteio {
  let s = semente >>> 0;
  const proximo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  const ate = (n: number) => proximo() % n;
  return {
    ate,
    embaralhar(lista) {
      for (let i = lista.length - 1; i > 0; i--) {
        const j = ate(i + 1);
        [lista[i], lista[j]] = [lista[j], lista[i]];
      }
      return lista;
    },
  };
}

/** FNV-1a de 32 bits: transforma um texto (só ASCII) numa semente. */
export function hash32(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
