/**
 * Só para testes: as outras duas contas de "ainda tem saída?", por tentativa de jogada, para conferir a do jogo, que
 * pensa em emparelhamentos. Esta não serve ao jogo porque estoura o limite ("não sei") em algumas mesas grandes.
 */
import { livre, pares, type Formacao, type Par, type Resta } from '../motor/geometria';
import { solta } from '../motor/niveis';

/** Sem atalho nenhum: experimenta todos os pares. Só para mesas pequenas. */
export function porForcaBruta(f: Formacao, faces: readonly number[], inicio: Resta): boolean {
  const vistos = new Set<string>();
  const resta = Uint8Array.from(inicio);
  const passo = (): boolean => {
    if (!resta.includes(1)) return true;
    const chave = resta.join('');
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return pares(f, resta, faces).some(([a, b]) => {
      resta[a] = resta[b] = 0;
      const deu = passo();
      resta[a] = resta[b] = 1;
      return deu;
    });
  };
  return passo();
}

/**
 * Atalho seguro: se todas as cópias que restam de um desenho estão livres, tira já. Só há dúvida quando um
 * desenho ainda tem 4 peças e só 2 ou 3 estão livres. null: passou do limite de posições.
 */
export function porJogadas(f: Formacao, faces: readonly number[], inicio: Resta, limite = 20000): boolean | null {
  const grupos = [...new Set(faces)].map((d) => faces.flatMap((x, i) => (x === d ? [i] : [])));
  const vistos = new Set<string>();
  const resta = Uint8Array.from(inicio);
  const ordem: Par[] = [];
  let estourou = false;
  const tirar = (a: number, b: number) => {
    resta[a] = resta[b] = 0;
    ordem.push([a, b]);
  };
  const voltar = (ate: number) => {
    for (const [a, b] of ordem.splice(ate)) resta[a] = resta[b] = 1;
  };
  /** Uma igual em cima da outra, direto ou por camadas: restando só as duas, não tem saída. */
  const cobre = (i: number, alvo: number): boolean => f.acima[i].some((j) => resta[j] === 1 && (j === alvo || cobre(j, alvo)));

  const passo = (): boolean => {
    const comeco = ordem.length;
    const naoDeu = () => {
      voltar(comeco);
      return false;
    };
    for (let mudou = true; mudou; ) {
      mudou = false;
      for (const g of grupos) {
        const v = g.filter((i) => resta[i]);
        if (!v.length || !v.every((i) => livre(f, resta, i))) continue;
        for (let k = 0; k < v.length; k += 2) tirar(v[k], v[k + 1]);
        mudou = true;
      }
    }
    if (!resta.includes(1)) return true;
    const chave = resta.join('');
    if (vistos.has(chave)) return naoDeu();
    vistos.add(chave);
    if (vistos.size > limite) {
      estourou = true;
      return naoDeu();
    }
    for (const g of grupos) {
      const v = g.filter((i) => resta[i]);
      if (v.length === 2 && (cobre(v[0], v[1]) || cobre(v[1], v[0]))) return naoDeu();
    }
    const opcoes = pares(f, resta, faces).map((p) => ({ p, nota: solta(f, resta, p) }));
    opcoes.sort((p, q) => q.nota - p.nota);
    for (const { p: [a, b] } of opcoes) {
      const antes = ordem.length;
      tirar(a, b);
      if (passo()) return true;
      voltar(antes);
      if (estourou) break;
    }
    return naoDeu();
  };
  return passo() || (estourou ? null : false);
}
