/**
 * O gerador: desmonta a formação aos pares, põe os desenhos nos pares, e a mesa já nasce com saída. Depois mede a
 * armadilha e, se não caiu na faixa do nível, sorteia outra. O teto é de sorteios, nunca de tempo: a mesma semente
 * dá a mesma mesa em qualquer celular.
 */
import { embaralhar, type Sorteio } from './aleatorio';
import type { Formacao } from './geometria';
import { armadilha, regrasDaVersao, type Nivel } from './niveis';
import { desmontarTudo } from './saida';

export interface Mesa {
  formacao: string;
  /** O desenho de cada lugar. */
  faces: readonly number[];
}

export interface Busca {
  /** Um sorteio. null: não serviu, chame de novo. No último do teto, devolve a mesa mais perto da faixa. */
  tentar(): Mesa | null;
}

/** Uma mesa com saída, com desenhos numerados a partir de 0: os primeiros `quartetos` aparecem 4 vezes. */
export function gerar(f: Formacao, quartetos: number, sorteio: Sorteio): number[] {
  const ordem = desmontarTudo(f, sorteio);
  const lista: number[] = [];
  let d = 0;
  for (; d < quartetos; d++) lista.push(d, d);
  while (lista.length < ordem.length) lista.push(d++);
  embaralhar(lista, sorteio);
  const faces = new Array<number>(f.n);
  ordem.forEach(([a, b], k) => {
    faces[a] = faces[b] = lista[k];
  });
  return faces;
}

export function criarBusca(f: Formacao, nivel: Nivel, sorteio: Sorteio, versao: number, teto = regrasDaVersao(versao).teto): Busca {
  const regras = regrasDaVersao(versao);
  const { quartetos, de, ate } = regras.faixas[nivel];
  const quantos = quartetos(f.n);
  let sorteios = 0;
  let melhor: { faces: number[]; longe: number } | null = null;
  return {
    tentar() {
      const faces = gerar(f, quantos, sorteio);
      // Sem desenho repetido 4 vezes ninguém trava: nem precisa medir.
      const nota = quantos ? armadilha(f, faces, regras, sorteio) : 0;
      const longe = Math.max(de - nota, nota - ate, 0);
      if (!melhor || longe < melhor.longe) melhor = { faces, longe };
      if (longe && ++sorteios < teto) return null;
      // Quais desenhos entram na mesa também é sorteado.
      const mapa = embaralhar(Array.from({ length: regras.desenhos }, (_, i) => i), sorteio);
      return { formacao: f.id, faces: melhor.faces.map((d) => mapa[d]) };
    },
  };
}

export function terminarBusca(busca: Busca): Mesa {
  for (;;) {
    const mesa = busca.tentar();
    if (mesa) return mesa;
  }
}
