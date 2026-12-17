/**
 * As técnicas humanas do Sudoku: o "cérebro" que o avaliador e as dicas compartilham
 * (docs/jogos/sudoku-design.md, 7.3; estudo 4.2 e 4.4).
 *
 * Cada técnica só PROCURA: buscar(estado) → Passo | null, sem mudar o estado. Quem aplica
 * é o aplicarPasso (avaliador.ts). Assim a dica sabe o quê e o porquê sem jogar.
 *
 * A ordem de TECNICAS é a ordem de tentativa: todas as do nível 1, depois as do 2, e assim
 * por diante; dentro do nível a ordem é fixa. Mudar a ordem, ou o que uma técnica acha
 * primeiro, muda a avaliação dos puzzles: obriga a subir o ALGORITMO.
 */
import * as geo from './geometria';
import type { Grade } from './geometria';

// Cópias locais do que os laços quentes usam (o porquê está em solucoes.ts).
const { CAIXA, COLUNA, LINHA, TODOS, UNIDADES, VIZINHOS, bit, contarBits, digitoDoBit, saoVizinhos } = geo;

/** 1 Fácil, 2 Médio, 3 Difícil, 4 Especialista, 5 Mestre. */
export type Nivel = 1 | 2 | 3 | 4 | 5;

export type IdDaTecnica =
  | 'ultimoQueFalta'
  | 'unicoEscondido'
  | 'unicoNu'
  | 'travadoNaCaixa'
  | 'travadoNaLinha'
  | 'parNu'
  | 'parEscondido'
  | 'trioNu'
  | 'trioEscondido'
  | 'xWing'
  | 'swordfish'
  | 'xyWing'
  | 'xyzWing'
  | 'retanguloUnico'
  | 'coloracaoSimples'
  | 'xChain'
  | 'xyChain';

/** Candidatos que saem de uma célula (máscara de dígitos, só os que ela tinha). */
export interface Eliminacao {
  celula: number;
  mascara: number;
}

/** Um passo de raciocínio: o que a técnica achou e o que prova isso. */
export interface Passo {
  tecnica: IdDaTecnica;
  nivel: Nivel;
  /** Técnicas de colocar (os únicos). */
  colocar?: { celula: number; digito: number };
  /** Técnicas de eliminar: nunca vazia quando vem. */
  eliminar?: Eliminacao[];
  /** Degrau 1 da dica, "olhe aqui": as unidades (0–26) envolvidas. */
  unidades: number[];
  /** Degrau 3: as células que provam o passo (na ordem da explicação: pivô primeiro, cadeia na ordem). */
  base: number[];
  /** Máscara dos números envolvidos (para o texto). */
  digitos: number;
}

/** O tabuleiro do ponto de vista de quem resolve: números postos e candidatos. */
export interface Estado {
  /** Os números do tabuleiro (0 = vazio). */
  valores: Int8Array;
  /** Os candidatos de cada célula vazia (0 nas cheias). */
  candidatos: Uint16Array;
  /** Quantas células vazias. */
  vazias: number;
}

export interface Tecnica {
  id: IdDaTecnica;
  nivel: Nivel;
  /** Pontos por uso, no estilo do HoDoKu (estudo 4.2); a primeira vez vale o dobro (avaliador). */
  pontos: number;
  buscar: (estado: Estado) => Passo | null;
}

/** O que uma busca acha; a tabela completa com a técnica e o nível. */
type Achado = Omit<Passo, 'tecnica' | 'nivel'>;
type Busca = (estado: Estado) => Achado | null;

/**
 * O estado inicial de uma grade: candidatos = o que nenhum vizinho já usa.
 * A grade não muda e não pode ter números repetidos numa unidade.
 */
export function criarEstado(grade: Grade): Estado {
  const valores = Int8Array.from(grade);
  const candidatos = new Uint16Array(81);
  let vazias = 0;
  for (let i = 0; i < 81; i++) {
    if (valores[i]) continue;
    vazias++;
    let usados = 0;
    for (const v of VIZINHOS[i]) if (valores[v]) usados |= bit(valores[v]);
    candidatos[i] = TODOS & ~usados;
  }
  return { valores, candidatos, vazias };
}

/* ------------------------------------------------------------ Ajudantes */

/** Para cada célula da lista que ainda tem algum dígito da máscara, a eliminação deles. */
function coletar(estado: Estado, celulas: readonly number[], mascara: number, saida: Eliminacao[] = []): Eliminacao[] {
  for (const i of celulas) {
    const m = estado.candidatos[i] & mascara;
    if (m) saida.push({ celula: i, mascara: m });
  }
  return saida;
}

/** As células que enxergam as duas (fora delas mesmas). */
function enxergamAsDuas(a: number, b: number): number[] {
  return VIZINHOS[a].filter((i) => i !== b && saoVizinhos(i, b));
}

/** Uma unidade que contém as duas células (elas se enxergam): linha, senão coluna, senão caixa. */
function unidadeComum(a: number, b: number): number {
  if (LINHA[a] === LINHA[b]) return LINHA[a];
  return COLUNA[a] === COLUNA[b] ? 9 + COLUNA[a] : 18 + CAIXA[a];
}

/** Sem repetição e em ordem crescente. */
function semRepetir(lista: readonly number[]): number[] {
  return [...new Set(lista)].sort((a, b) => a - b);
}

/** Percorre as combinações de n itens da lista, em ordem, até `achar` devolver algo. */
function combinar(lista: readonly number[], n: number, achar: (selecao: readonly number[]) => Achado | null): Achado | null {
  const selecao: number[] = [];
  function ir(inicio: number): Achado | null {
    if (selecao.length === n) return achar(selecao);
    for (let k = inicio; k <= lista.length - (n - selecao.length); k++) {
      selecao.push(lista[k]);
      const achado = ir(k + 1);
      selecao.pop();
      if (achado) return achado;
    }
    return null;
  }
  return ir(0);
}

/* ------------------------------------------------------- Nível 1: únicos */

/** Último que falta: a unidade tem uma só célula vazia, que recebe o número que falta. */
const ultimoQueFalta: Busca = (e) => {
  for (let u = 0; u < 27; u++) {
    let vazia = -1;
    let vistos = 0;
    let n = 0;
    for (const i of UNIDADES[u]) {
      if (e.valores[i]) vistos |= bit(e.valores[i]);
      else if (++n > 1) break;
      else vazia = i;
    }
    if (n !== 1) continue;
    const digito = digitoDoBit(TODOS & ~vistos);
    return {
      colocar: { celula: vazia, digito },
      unidades: [u],
      base: UNIDADES[u].filter((i) => i !== vazia),
      digitos: bit(digito),
    };
  }
  return null;
};

/** Caixas primeiro (é como se procura no papel), depois linhas e colunas. */
const ORDEM_DO_ESCONDIDO = [18, 19, 20, 21, 22, 23, 24, 25, 26, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

/** Os dígitos que aparecem como candidato em uma só célula da unidade. */
function unicosDaUnidade(e: Estado, unidade: readonly number[]): number {
  let uma = 0;
  let duas = 0;
  for (const i of unidade) {
    const c = e.candidatos[i];
    duas |= uma & c;
    uma |= c;
  }
  return uma & ~duas;
}

/**
 * Único escondido: numa unidade, um número só cabe numa célula. A base são os números
 * iguais já postos que o tiram das outras células vazias da unidade.
 */
const unicoEscondido: Busca = (e) => {
  for (const u of ORDEM_DO_ESCONDIDO) {
    const unidade = UNIDADES[u];
    const unicos = unicosDaUnidade(e, unidade);
    if (!unicos) continue;
    const b = unicos & -unicos;
    const digito = digitoDoBit(b);
    const celula = unidade.find((i) => e.candidatos[i] & b) as number;
    const outras = unidade.filter((i) => i !== celula && !e.valores[i]);
    const base: number[] = [];
    for (let j = 0; j < 81; j++) {
      if (e.valores[j] === digito && outras.some((o) => saoVizinhos(j, o))) base.push(j);
    }
    return { colocar: { celula, digito }, unidades: [u], base, digitos: b };
  }
  return null;
};

/** Único nu: a célula só tem um candidato. A base são vizinhos com cada um dos outros números. */
const unicoNu: Busca = (e) => {
  for (let i = 0; i < 81; i++) {
    const c = e.candidatos[i];
    if (contarBits(c) !== 1) continue;
    const base: number[] = [];
    let vistos = c;
    for (const v of VIZINHOS[i]) {
      const d = e.valores[v];
      if (d && !(vistos & bit(d))) {
        vistos |= bit(d);
        base.push(v);
      }
    }
    return {
      colocar: { celula: i, digito: digitoDoBit(c) },
      unidades: [LINHA[i], 9 + COLUNA[i], 18 + CAIXA[i]],
      base,
      digitos: c,
    };
  }
  return null;
};

/* -------------------------------------------- Nível 2: candidatos travados */

/**
 * Travado na caixa (pointing): dentro da caixa, o número só está numa linha (ou coluna);
 * ele sai do resto dessa linha (ou coluna).
 */
const travadoNaCaixa: Busca = (e) => {
  for (let cx = 0; cx < 9; cx++) {
    const caixa = UNIDADES[18 + cx];
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      let linhas = 0;
      let colunas = 0;
      let n = 0;
      for (const i of caixa) {
        if (e.candidatos[i] & b) {
          linhas |= 1 << LINHA[i];
          colunas |= 1 << COLUNA[i];
          n++;
        }
      }
      if (n < 2) continue;
      for (const [mascara, desloca] of [[linhas, 0], [colunas, 9]]) {
        if (contarBits(mascara) !== 1) continue;
        const u = desloca + digitoDoBit(mascara) - 1;
        const eliminar = coletar(e, UNIDADES[u].filter((i) => CAIXA[i] !== cx), b);
        if (eliminar.length) {
          return { eliminar, unidades: [18 + cx, u], base: caixa.filter((i) => e.candidatos[i] & b), digitos: b };
        }
      }
    }
  }
  return null;
};

/**
 * Travado na linha (claiming): na linha (ou coluna), o número só está numa caixa;
 * ele sai do resto dessa caixa.
 */
const travadoNaLinha: Busca = (e) => {
  for (let u = 0; u < 18; u++) {
    const linha = UNIDADES[u];
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      let caixas = 0;
      let n = 0;
      for (const i of linha) {
        if (e.candidatos[i] & b) {
          caixas |= 1 << CAIXA[i];
          n++;
        }
      }
      if (n < 2 || contarBits(caixas) !== 1) continue;
      const cx = digitoDoBit(caixas) - 1;
      const eliminar = coletar(e, UNIDADES[18 + cx].filter((i) => !linha.includes(i)), b);
      if (eliminar.length) {
        return { eliminar, unidades: [u, 18 + cx], base: linha.filter((i) => e.candidatos[i] & b), digitos: b };
      }
    }
  }
  return null;
};

/* ------------------------------------------------- Nível 3: pares e trios */

/** Par/trio nu: n células da unidade aceitam só os mesmos n números; eles saem do resto. */
function subconjuntoNu(n: number): Busca {
  return (e) => {
    for (let u = 0; u < 27; u++) {
      const unidade = UNIDADES[u];
      const celulas = unidade.filter((i) => {
        const q = contarBits(e.candidatos[i]);
        return q >= 2 && q <= n;
      });
      if (celulas.length < n) continue;
      const achado = combinar(celulas, n, (selecao) => {
        let uniao = 0;
        for (const i of selecao) uniao |= e.candidatos[i];
        if (contarBits(uniao) !== n) return null;
        const eliminar = coletar(e, unidade.filter((i) => !selecao.includes(i)), uniao);
        return eliminar.length ? { eliminar, unidades: [u], base: [...selecao], digitos: uniao } : null;
      });
      if (achado) return achado;
    }
    return null;
  };
}

/** Par/trio escondido: n números só cabem nas mesmas n células; os outros candidatos delas saem. */
function subconjuntoEscondido(n: number): Busca {
  return (e) => {
    for (let u = 0; u < 27; u++) {
      const unidade = UNIDADES[u];
      // lugares[d] = máscara das posições (0–8) da unidade onde d é candidato
      const lugares = new Int32Array(10);
      const digitos: number[] = [];
      for (let d = 1; d <= 9; d++) {
        const b = bit(d);
        let m = 0;
        for (let k = 0; k < 9; k++) if (e.candidatos[unidade[k]] & b) m |= 1 << k;
        lugares[d] = m;
        const q = contarBits(m);
        if (q >= 2 && q <= n) digitos.push(d);
      }
      if (digitos.length < n) continue;
      const achado = combinar(digitos, n, (selecao) => {
        let posicoes = 0;
        let mascara = 0;
        for (const d of selecao) {
          posicoes |= lugares[d];
          mascara |= bit(d);
        }
        if (contarBits(posicoes) !== n) return null;
        const celulas = unidade.filter((_, k) => posicoes & (1 << k));
        const eliminar = coletar(e, celulas, TODOS & ~mascara);
        return eliminar.length ? { eliminar, unidades: [u], base: celulas, digitos: mascara } : null;
      });
      if (achado) return achado;
    }
    return null;
  };
}

/* ------------------------------------------------ Nível 4: peixes e asas */

/**
 * Peixe de n linhas (X-Wing com 2, Swordfish com 3): em n linhas, o número só está em n
 * colunas; ele sai do resto dessas colunas. O mesmo trocando linhas por colunas.
 */
function peixe(n: number): Busca {
  return (e) => {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      for (const porLinha of [true, false]) {
        const celula = (l: number, x: number) => (porLinha ? l * 9 + x : x * 9 + l);
        const mascaras = new Int32Array(9);
        const linhas: number[] = [];
        for (let l = 0; l < 9; l++) {
          let m = 0;
          for (let x = 0; x < 9; x++) if (e.candidatos[celula(l, x)] & b) m |= 1 << x;
          mascaras[l] = m;
          const q = contarBits(m);
          if (q >= 2 && q <= n) linhas.push(l);
        }
        if (linhas.length < n) continue;
        const achado = combinar(linhas, n, (selecao) => {
          let cobertura = 0;
          for (const l of selecao) cobertura |= mascaras[l];
          if (contarBits(cobertura) !== n) return null;
          const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => cobertura & (1 << x));
          const eliminar: Eliminacao[] = [];
          for (const x of xs) {
            for (let l = 0; l < 9; l++) if (!selecao.includes(l)) coletar(e, [celula(l, x)], b, eliminar);
          }
          if (!eliminar.length) return null;
          const base: number[] = [];
          for (const l of selecao) for (const x of xs) if (e.candidatos[celula(l, x)] & b) base.push(celula(l, x));
          const desloca = porLinha ? 0 : 9;
          return {
            eliminar: eliminar.sort((p, q) => p.celula - q.celula),
            unidades: [...selecao.map((l) => desloca + l), ...xs.map((x) => 9 - desloca + x)],
            base: base.sort((p, q) => p - q),
            digitos: b,
          };
        });
        if (achado) return achado;
      }
    }
    return null;
  };
}

/**
 * XY-Wing: pivô {a,b} e duas pinças {a,c} e {b,c} que o enxergam. Uma das pinças é c,
 * então c sai de quem enxerga as duas pinças.
 */
const xyWing: Busca = (e) => {
  for (let pivo = 0; pivo < 81; pivo++) {
    const mp = e.candidatos[pivo];
    if (contarBits(mp) !== 2) continue;
    const pincas = VIZINHOS[pivo].filter((v) => {
      const m = e.candidatos[v];
      return contarBits(m) === 2 && contarBits(m & mp) === 1;
    });
    for (let x = 0; x < pincas.length; x++) {
      for (let y = x + 1; y < pincas.length; y++) {
        const p1 = pincas[x];
        const p2 = pincas[y];
        const m1 = e.candidatos[p1];
        const m2 = e.candidatos[p2];
        if ((m1 & mp) === (m2 & mp)) continue; // cada pinça divide um número diferente com o pivô
        const c = m1 & ~mp;
        if (c !== (m2 & ~mp)) continue; // e as duas têm o mesmo c
        const eliminar = coletar(e, enxergamAsDuas(p1, p2), c);
        if (eliminar.length) {
          return { eliminar, unidades: semRepetir([unidadeComum(pivo, p1), unidadeComum(pivo, p2)]), base: [pivo, p1, p2], digitos: mp | c };
        }
      }
    }
  }
  return null;
};

/**
 * XYZ-Wing: pivô {a,b,c} e pinças {a,c} e {b,c}. Um dos três é c, então c sai de quem
 * enxerga o pivô e as duas pinças.
 */
const xyzWing: Busca = (e) => {
  for (let pivo = 0; pivo < 81; pivo++) {
    const mp = e.candidatos[pivo];
    if (contarBits(mp) !== 3) continue;
    const pincas = VIZINHOS[pivo].filter((v) => contarBits(e.candidatos[v]) === 2 && (e.candidatos[v] & ~mp) === 0);
    for (let x = 0; x < pincas.length; x++) {
      for (let y = x + 1; y < pincas.length; y++) {
        const p1 = pincas[x];
        const p2 = pincas[y];
        const m1 = e.candidatos[p1];
        const m2 = e.candidatos[p2];
        if (m1 === m2) continue;
        const z = m1 & m2;
        const eliminar = coletar(e, enxergamAsDuas(p1, p2).filter((i) => i !== pivo && saoVizinhos(i, pivo)), z);
        if (eliminar.length) {
          return { eliminar, unidades: semRepetir([unidadeComum(pivo, p1), unidadeComum(pivo, p2)]), base: [pivo, p1, p2], digitos: mp };
        }
      }
    }
  }
  return null;
};

/* ---------------------------------------- Nível 5: unicidade, cores e cadeias */

/**
 * Retângulo único (tipo 1): 4 células vazias em 2 linhas, 2 colunas e 2 caixas; três só
 * aceitam {a,b}. Se a quarta também fosse a ou b, os dois números poderiam trocar de lugar e
 * haveria 2 soluções. Como a solução é única, a e b saem da quarta.
 */
const retanguloUnico: Busca = (e) => {
  for (let l1 = 0; l1 < 9; l1++) {
    for (let l2 = l1 + 1; l2 < 9; l2++) {
      const mesmaFaixa = Math.floor(l1 / 3) === Math.floor(l2 / 3);
      for (let c1 = 0; c1 < 9; c1++) {
        for (let c2 = c1 + 1; c2 < 9; c2++) {
          if (mesmaFaixa === (Math.floor(c1 / 3) === Math.floor(c2 / 3))) continue; // exatamente 2 caixas
          const celulas = [l1 * 9 + c1, l1 * 9 + c2, l2 * 9 + c1, l2 * 9 + c2];
          if (celulas.some((i) => e.valores[i])) continue;
          const pares = celulas.filter((i) => contarBits(e.candidatos[i]) === 2);
          if (pares.length !== 3) continue;
          const m = e.candidatos[pares[0]];
          if (e.candidatos[pares[1]] !== m || e.candidatos[pares[2]] !== m) continue;
          const quarta = celulas.find((i) => !pares.includes(i)) as number;
          if ((e.candidatos[quarta] & m) !== m) continue;
          return {
            eliminar: [{ celula: quarta, mascara: m }],
            unidades: [l1, l2, 9 + c1, 9 + c2],
            base: pares,
            digitos: m,
          };
        }
      }
    }
  }
  return null;
};

/**
 * Para um número, as ligações fortes: em cada unidade onde ele só tem 2 lugares, um dos
 * dois é ele. Devolve, por célula, a lista de [parceiro, unidade].
 */
function ligacoesFortes(e: Estado, b: number): [number, number][][] {
  const fortes: [number, number][][] = Array.from({ length: 81 }, () => []);
  for (let u = 0; u < 27; u++) {
    const lugares = UNIDADES[u].filter((i) => e.candidatos[i] & b);
    if (lugares.length !== 2) continue;
    const [a, c] = lugares;
    if (!fortes[a].some(([p]) => p === c)) {
      fortes[a].push([c, u]);
      fortes[c].push([a, u]);
    }
  }
  return fortes;
}

/**
 * Coloração simples: para um número, pinta de 2 cores as células ligadas por ligações
 * fortes (uma cor é a verdadeira). Se duas células da mesma cor se enxergam, essa cor é
 * falsa e o número sai de todas elas; senão, sai de quem enxerga as duas cores.
 */
const coloracaoSimples: Busca = (e) => {
  for (let d = 1; d <= 9; d++) {
    const b = bit(d);
    const fortes = ligacoesFortes(e, b);
    const cor = new Int8Array(81).fill(-1);
    for (let s = 0; s < 81; s++) {
      if (cor[s] !== -1 || !fortes[s].length) continue;
      const grupo = [s];
      const unidades: number[] = [];
      cor[s] = 0;
      for (let k = 0; k < grupo.length; k++) {
        const x = grupo[k];
        for (const [y, u] of fortes[x]) {
          if (cor[y] !== -1) continue;
          cor[y] = 1 - cor[x];
          grupo.push(y);
          unidades.push(u);
        }
      }
      if (grupo.length < 3) continue;
      const achado = { unidades: semRepetir(unidades), base: grupo, digitos: b };
      for (const c of [0, 1]) {
        const mesmaCor = grupo.filter((i) => cor[i] === c);
        if (mesmaCor.some((i) => mesmaCor.some((j) => saoVizinhos(i, j)))) {
          return { ...achado, eliminar: coletar(e, mesmaCor, b) };
        }
      }
      // Fora do grupo vale qualquer célula, mesmo uma já pintada num grupo anterior.
      const eliminar: Eliminacao[] = [];
      for (let i = 0; i < 81; i++) {
        if (!(e.candidatos[i] & b) || grupo.includes(i)) continue;
        const ve = (c: number) => grupo.some((g) => cor[g] === c && saoVizinhos(i, g));
        if (ve(0) && ve(1)) eliminar.push({ celula: i, mascara: b });
      }
      if (eliminar.length) return { ...achado, eliminar };
    }
  }
  return null;
};

/** O que as duas pontas de uma cadeia eliminam: o dígito, de quem enxerga as duas e não é da cadeia. */
function eliminarDasPontas(e: Estado, caminho: readonly number[], b: number): Eliminacao[] {
  const fim = caminho[caminho.length - 1];
  return coletar(e, enxergamAsDuas(caminho[0], fim).filter((i) => !caminho.includes(i)), b);
}

/** As cadeias vão até 6 células (estudo 4.4: mais curtas são mais humanas). */
const MAX_CADEIA = 6;

/**
 * X-Chain: para um número, uma cadeia que alterna ligação forte e fraca, começando e
 * terminando em forte. Uma das pontas é o número: ele sai de quem enxerga as duas.
 * Procura primeiro as de 4 células, depois as de 6.
 */
const xChain: Busca = (e) => {
  for (let tamanho = 4; tamanho <= MAX_CADEIA; tamanho += 2) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      const fortes = ligacoesFortes(e, b);
      const caminho: number[] = [];
      const unidades: number[] = [];

      const seguir = (forte: boolean): Achado | null => {
        const ultima = caminho[caminho.length - 1];
        const proximas: [number, number][] = forte
          ? fortes[ultima]
          : VIZINHOS[ultima].filter((v) => e.candidatos[v] & b).map((v) => [v, unidadeComum(ultima, v)]);
        for (const [p, u] of proximas) {
          if (caminho.includes(p)) continue;
          caminho.push(p);
          unidades.push(u);
          let achado: Achado | null = null;
          if (!forte) achado = seguir(true);
          else if (caminho.length < tamanho) achado = seguir(false);
          else {
            const eliminar = eliminarDasPontas(e, caminho, b);
            if (eliminar.length) achado = { eliminar, unidades: semRepetir(unidades), base: [...caminho], digitos: b };
          }
          caminho.pop();
          unidades.pop();
          if (achado) return achado;
        }
        return null;
      };

      for (let s = 0; s < 81; s++) {
        if (!fortes[s].length) continue;
        caminho.push(s);
        const achado = seguir(true);
        caminho.pop();
        if (achado) return achado;
      }
    }
  }
  return null;
};

/**
 * XY-Chain: cadeia de células com 2 candidatos, cada uma ligada à seguinte por um número em
 * comum. Se a primeira não for x, a última é x: x sai de quem enxerga as duas pontas.
 * Procura das mais curtas (4 células; a de 3 é o XY-Wing) às de 6.
 */
const xyChain: Busca = (e) => {
  for (let tamanho = 4; tamanho <= MAX_CADEIA; tamanho++) {
    for (let s = 0; s < 81; s++) {
      const ms = e.candidatos[s];
      if (contarBits(ms) !== 2) continue;
      for (let resto = ms; resto; resto &= resto - 1) {
        const x = resto & -resto;
        const caminho = [s];
        const unidades: number[] = [];

        // `vale` é o número que a última célula tem de ser se a primeira não for x
        const seguir = (vale: number): Achado | null => {
          const ultima = caminho[caminho.length - 1];
          for (const p of VIZINHOS[ultima]) {
            const mp = e.candidatos[p];
            if (contarBits(mp) !== 2 || !(mp & vale) || caminho.includes(p)) continue;
            caminho.push(p);
            unidades.push(unidadeComum(ultima, p));
            const outro = mp & ~vale;
            let achado: Achado | null = null;
            if (caminho.length < tamanho) achado = seguir(outro);
            else if (outro === x) {
              const eliminar = eliminarDasPontas(e, caminho, x);
              if (eliminar.length) {
                let digitos = 0;
                for (const i of caminho) digitos |= e.candidatos[i];
                achado = { eliminar, unidades: semRepetir(unidades), base: [...caminho], digitos };
              }
            }
            caminho.pop();
            unidades.pop();
            if (achado) return achado;
          }
          return null;
        };

        const achado = seguir(ms & ~x);
        if (achado) return achado;
      }
    }
  }
  return null;
};

/* ------------------------------------------------------------- A tabela */

function tecnica(id: IdDaTecnica, nivel: Nivel, pontos: number, busca: Busca): Tecnica {
  return {
    id,
    nivel,
    pontos,
    buscar: (estado) => {
      const achado = busca(estado);
      return achado && { tecnica: id, nivel, ...achado };
    },
  };
}

/**
 * Todas as técnicas, na ordem de tentativa: por nível e, dentro dele, da mais simples à
 * mais difícil (nota SE do estudo 4.2). Jellyfish e quadras ficam de fora: no protótipo
 * quase nunca apareceram (estudo 4.5).
 */
export const TECNICAS: readonly Tecnica[] = [
  tecnica('ultimoQueFalta', 1, 4, ultimoQueFalta),
  tecnica('unicoEscondido', 1, 14, unicoEscondido),
  tecnica('unicoNu', 1, 4, unicoNu),
  tecnica('travadoNaCaixa', 2, 50, travadoNaCaixa),
  tecnica('travadoNaLinha', 2, 50, travadoNaLinha),
  tecnica('parNu', 3, 60, subconjuntoNu(2)),
  tecnica('parEscondido', 3, 70, subconjuntoEscondido(2)),
  tecnica('trioNu', 3, 80, subconjuntoNu(3)),
  tecnica('trioEscondido', 3, 100, subconjuntoEscondido(3)),
  tecnica('xWing', 4, 140, peixe(2)),
  tecnica('swordfish', 4, 150, peixe(3)),
  tecnica('xyWing', 4, 160, xyWing),
  tecnica('xyzWing', 4, 180, xyzWing),
  tecnica('retanguloUnico', 5, 100, retanguloUnico),
  tecnica('coloracaoSimples', 5, 150, coloracaoSimples),
  tecnica('xChain', 5, 260, xChain),
  tecnica('xyChain', 5, 260, xyChain),
];

/** O primeiro passo que alguma técnica acha, na ordem da lista; null se nenhuma avança. */
export function proximoPasso(estado: Estado, tecnicas: readonly Tecnica[] = TECNICAS): Passo | null {
  for (const t of tecnicas) {
    const passo = t.buscar(estado);
    if (passo) return passo;
  }
  return null;
}
