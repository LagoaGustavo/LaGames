/** A saída: desmontar a formação, saber se ainda dá para limpar a mesa, achar o próximo par e rearranjar o que sobrou. */
import { embaralhar, type Sorteio } from './aleatorio';
import { livre, livres, mesaCheia, type Formacao, type Par, type Resta } from './geometria';

const SEM_JOGADAS: readonly Par[] = [];

export interface Saida {
  /** null: a conta passou do limite, não se sabe. */
  tem: boolean | null;
  /** Uma ordem que limpa a mesa. Vazia sem saída, e também com a mesa já limpa. */
  ordem: readonly Par[];
}

/**
 * Desmonta aos pares só pela geometria, sem olhar os desenhos. null se ficou preso. É a garantia do jogo:
 * quem põe os desenhos nos pares desta ordem sabe que a mesma ordem limpa a mesa. O sorteio pende para as
 * peças que seguram mais gente, senão sobram pilhas.
 *
 * O gerador usa esta conta: mudá-la muda os desafios já publicados (veja niveis.ts).
 */
function desmontar(f: Formacao, inicio: Resta, sorteio: Sorteio): Par[] | null {
  const resta = Uint8Array.from(inicio);
  let faltam = resta.reduce((a, b) => a + b, 0);
  const ordem: Par[] = [];
  const peso = (i: number) => 1 + 2 * f.pos[i].z + f.abaixo[i].filter((j) => resta[j]).length;
  const tirar = (l: number[]) => {
    let r = sorteio() * l.reduce((soma, i) => soma + peso(i), 0);
    let k = 0;
    while ((r -= peso(l[k])) >= 0) k++;
    return l.splice(k, 1)[0];
  };
  while (faltam) {
    const l = livres(f, resta);
    if (l.length < 2) return null;
    const a = tirar(l);
    const b = tirar(l);
    resta[a] = resta[b] = 0;
    faltam -= 2;
    ordem.push([a, b]);
  }
  return ordem;
}

function desmontarInsistindo(f: Formacao, resta: Resta, sorteio: Sorteio, tentativas: number): Par[] | null {
  for (let t = 0; t < tentativas; t++) {
    const ordem = desmontar(f, resta, sorteio);
    if (ordem) return ordem;
  }
  return null;
}

/** Um desmonte da formação inteira. */
export function desmontarTudo(f: Formacao, sorteio: Sorteio): Par[] {
  const ordem = desmontarInsistindo(f, mesaCheia(f), sorteio, 60);
  if (!ordem) throw new Error(`A formação ${f.id} não desmonta.`);
  return ordem;
}

/**
 * Ainda dá para limpar a mesa? Cada desenho precisa ter 2 ou 4 peças nela.
 *
 * A única dúvida possível é, num desenho com 4 peças, quem faz par com quem: são 3 jeitos. Decididos todos
 * os pares, a ordem não importa (tirar peça só solta as outras) e basta ir tirando. Então procuramos os PARES,
 * não as jogadas. Para cortar cedo, uma conta otimista: um desenho sem decisão deixa sair qualquer peça livre que
 * tenha outra igual livre ou já tirada. Se nem assim a mesa limpa, aquela escolha não tem saída.
 */
export function temSaida(f: Formacao, faces: readonly number[], resta: Resta, limite = 20000): Saida {
  const grupos = new Map<number, number[]>();
  let total = 0;
  for (let i = 0; i < f.n; i++) {
    if (!resta[i]) continue;
    total++;
    const g = grupos.get(faces[i]);
    if (g) g.push(i);
    else grupos.set(faces[i], [i]);
  }
  /** Com quem cada peça ainda pode formar par. */
  const amigas: number[][] = Array.from({ length: f.n }, () => []);
  const abrir = (g: number[]) => {
    for (const i of g) amigas[i] = g.filter((j) => j !== i);
  };
  const quartetos: number[][] = [];
  for (const g of grupos.values()) {
    if (g.length !== 2 && g.length !== 4) throw new Error('Cada desenho precisa ter 2 ou 4 peças na mesa.');
    abrir(g);
    if (g.length === 4) quartetos.push(g);
  }

  let contas = 0;
  const sobra = new Uint8Array(f.n);
  const limpa = () => {
    contas++;
    sobra.set(resta);
    let tirou = 0;
    const fila: number[] = [];
    const naFila = Uint8Array.from(resta);
    for (let i = 0; i < f.n; i++) if (resta[i]) fila.push(i);
    const entra = (j: number) => {
      if (!sobra[j] || naFila[j]) return;
      naFila[j] = 1;
      fila.push(j);
    };
    for (let i = fila.pop(); i !== undefined; i = fila.pop()) {
      naFila[i] = 0;
      if (!livre(f, sobra, i) || !amigas[i].some((j) => !sobra[j] || livre(f, sobra, j))) continue;
      sobra[i] = 0;
      tirou++;
      amigas[i].forEach(entra);
      for (const l of [f.cobertos[i], f.esq[i], f.dir[i]]) {
        for (const j of l) {
          if (!sobra[j]) continue;
          entra(j);
          amigas[j].forEach(entra); // quem foi solto pode ser a amiga que faltava a outra peça
        }
      }
    }
    return tirou === total;
  };

  const casa = ([a, b, c, d]: number[]) => {
    amigas[a] = [b];
    amigas[b] = [a];
    amigas[c] = [d];
    amigas[d] = [c];
  };
  /** Decide os quartetos em aberto. Se não der, deixa `amigas` como encontrou. */
  const procurar = (abertos: number[][]): boolean | null => {
    if (contas > limite) return null;
    const forcados: number[][] = [];
    let escolha: { g: number[]; bons: number[][] } | null = null;
    for (let mudou = true; mudou; ) {
      mudou = false;
      escolha = null;
      for (const g of abertos) {
        const [a, b, c, d] = g;
        const bons = [[a, b, c, d], [a, c, b, d], [a, d, b, c]].filter((jeito) => {
          casa(jeito);
          return limpa();
        });
        abrir(g);
        if (!bons.length) {
          forcados.forEach(abrir);
          return false;
        }
        if (bons.length === 1) {
          casa(bons[0]);
          forcados.push(g);
          abertos = abertos.filter((x) => x !== g);
          mudou = true;
          break;
        }
        if (!escolha || bons.length < escolha.bons.length) escolha = { g, bons };
      }
    }
    if (!escolha) return true;
    const { g, bons } = escolha;
    let r: boolean | null = false;
    for (const jeito of bons) {
      casa(jeito);
      r = procurar(abertos.filter((x) => x !== g));
      if (r) return true;
      if (r === null) break;
    }
    abrir(g);
    forcados.forEach(abrir);
    return r;
  };

  if (!limpa()) return { tem: false, ordem: SEM_JOGADAS };
  const tem = procurar(quartetos);
  if (!tem) return { tem, ordem: SEM_JOGADAS };

  // Pares decididos: saem na ordem em que forem ficando livres.
  sobra.set(resta);
  const ordem: Par[] = [];
  while (ordem.length * 2 < total) {
    for (let i = 0; i < f.n; i++) {
      const [j] = amigas[i];
      if (!livre(f, sobra, i) || !livre(f, sobra, j)) continue;
      sobra[i] = sobra[j] = 0;
      ordem.push([i, j]);
    }
  }
  return { tem, ordem };
}

/**
 * Numa mesa sem par à mão: o caminho mais curto, pegando peças soltas e devolvendo as do espaço, até uma peça livre
 * ter a igual no espaço. Dá a primeira jogada dele: um lugar, se é de pegar; ~lugar, se é de devolver. null: não há
 * caminho nenhum. Quem segue a resposta chega um passo mais perto, então nunca fica rodando.
 */
export function rumoAoPar(f: Formacao, faces: readonly number[], resta: Resta, espaco: readonly number[], lugares: number): number | null {
  const vistos = new Set<string>();
  const fila: { resta: Resta; espaco: readonly number[]; primeira: number | null }[] = [];
  const entra = (r: Resta, guardadas: readonly number[], primeira: number | null) => {
    const chave = [...guardadas].sort((a, b) => a - b).join();
    if (vistos.has(chave)) return;
    vistos.add(chave);
    fila.push({ resta: r, espaco: guardadas, primeira });
  };
  entra(resta, espaco, null);
  for (const { resta: r, espaco: guardadas, primeira } of fila) {
    const soltas = livres(f, r);
    if (soltas.some((i) => guardadas.some((g) => faces[g] === faces[i]))) return primeira;
    const com = (i: number, tem: 0 | 1) => {
      const nova = Uint8Array.from(r);
      nova[i] = tem;
      return nova;
    };
    if (guardadas.length < lugares) for (const i of soltas) entra(com(i, 0), [...guardadas, i], primeira ?? i);
    for (const i of guardadas) entra(com(i, 1), guardadas.filter((g) => g !== i), primeira ?? ~i);
  }
  return null;
}

/** Uma peça devolvida pode ter ficado sem as de baixo: desce para o lugar vazio que a segurava, até ter apoio. */
function assentar(f: Formacao, resta: Resta): Resta {
  const r = Uint8Array.from(resta);
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (let i = 0; i < f.n; i++) {
      const vazio = r[i] ? f.abaixo[i].find((b) => !r[b]) : undefined;
      if (vazio === undefined) continue;
      r[i] = 0;
      r[vazio] = 1;
      mudou = true;
    }
  }
  return r;
}

/**
 * Troca os desenhos do que sobrou, sempre para uma mesa com saída e sem peça no ar. Primeiro tenta manter as
 * peças nos mesmos lugares. Se esses lugares não têm saída com desenho nenhum (duas peças empilhadas, por exemplo),
 * elas vão para os últimos de um desmonte da formação inteira, que sempre se desmontam. Lugar vazio fica com -1.
 */
export function rearranjar(f: Formacao, faces: readonly number[], resta: Resta, sorteio: Sorteio): { faces: number[]; resta: Resta } {
  const quantas = new Map<number, number>();
  for (let i = 0; i < f.n; i++) if (resta[i]) quantas.set(faces[i], (quantas.get(faces[i]) ?? 0) + 1);
  const desenhos: number[] = [];
  for (const [d, q] of quantas) for (let k = 0; k < q; k += 2) desenhos.push(d);
  embaralhar(desenhos, sorteio);
  let ordem = desmontarInsistindo(f, assentar(f, resta), sorteio, 40);
  if (!ordem) {
    const inteira = desmontarTudo(f, sorteio);
    ordem = inteira.slice(inteira.length - desenhos.length);
  }
  const novas = new Array<number>(f.n).fill(-1);
  const novoResta = new Uint8Array(f.n);
  ordem.forEach(([a, b], k) => {
    novas[a] = novas[b] = desenhos[k];
    novoResta[a] = novoResta[b] = 1;
  });
  return { faces: novas, resta: novoResta };
}
