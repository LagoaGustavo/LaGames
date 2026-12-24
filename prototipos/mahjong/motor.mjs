/** Gerador com solução garantida, resolvedor, rearranjo e jogadores simulados. Funções puras: o acaso vem de fora. */
import { embaralhar, livre, livres, pares } from './base.mjs';

/**
 * Desmonta a formação aos pares, só pela geometria (sem desenhos). Devolve a ordem, ou null se ficou preso.
 * É o miolo da garantia: quem desenha os pares nesta ordem sabe que a mesma ordem resolve.
 * O sorteio pende para as peças que seguram mais gente, senão sobram pilhas.
 */
export function desmontar(f, restaInicial, sorteio) {
  const resta = Uint8Array.from(restaInicial);
  let faltam = resta.reduce((a, b) => a + b, 0);
  const ordem = [];
  const peso = (i) => 1 + 2 * f.pos[i].z + f.abaixo[i].filter((j) => resta[j]).length;
  const tirar = (l) => {
    let total = 0;
    for (const i of l) total += peso(i);
    let r = sorteio() * total;
    for (let k = 0; k < l.length; k++) { r -= peso(l[k]); if (r < 0) return l.splice(k, 1)[0]; }
    return l.pop();
  };
  while (faltam) {
    const l = livres(f, resta);
    if (l.length < 2) return null;
    const a = tirar(l), b = tirar(l);
    resta[a] = resta[b] = 0;
    faltam -= 2;
    ordem.push([a, b]);
  }
  return ordem;
}

export function desmontarInsistindo(f, resta, sorteio, tentativas = 60) {
  for (let t = 1; t <= tentativas; t++) {
    const ordem = desmontar(f, resta, sorteio);
    if (ordem) return { ordem, tentativas: t };
  }
  return { ordem: null, tentativas };
}

/**
 * Um tabuleiro com solução. "quartetos" é quantos desenhos aparecem 4 vezes; os outros aparecem 2 vezes.
 * Com 0 quartetos não há escolha errada possível: quem tira qualquer par nunca trava.
 */
export function gerar(f, quartetos, sorteio) {
  const { ordem, tentativas } = desmontarInsistindo(f, new Uint8Array(f.n).fill(1), sorteio);
  if (!ordem) throw new Error(`${f.id}: não desmontou`);
  const np = f.n / 2;
  const q = Math.min(quartetos, Math.floor(np / 2));
  const lista = [];
  let d = 0;
  for (; d < q; d++) lista.push(d, d);
  while (lista.length < np) lista.push(d++);
  embaralhar(lista, sorteio);
  const faces = new Int16Array(f.n);
  ordem.forEach(([a, b], k) => { faces[a] = faces[b] = lista[k]; });
  return { faces, ordem, desenhos: d, tentativas };
}

/**
 * O resolvedor. Devolve { tem: true, ordem } | { tem: false } | { tem: null } (estourou o limite de contas), e quantas contas fez.
 *
 * A única dúvida possível é, num desenho que ainda tem 4 peças, quem faz par com quem: são 3 jeitos. Decididos todos os
 * pares, a ordem não importa (tirar peça só solta as outras), e basta ir tirando. Então procuramos os PARES, não as jogadas.
 * Para cortar cedo usamos uma conta otimista: um desenho ainda sem decisão deixa sair qualquer peça livre que tenha outra
 * igual livre ou já tirada. Se nem assim a mesa limpa, aquela escolha não tem saída.
 */
export function resolver(f, faces, resta, limite = 20000) {
  const grupos = new Map();
  for (let i = 0; i < f.n; i++) if (resta[i]) (grupos.get(faces[i]) ?? grupos.set(faces[i], []).get(faces[i])).push(i);
  const total = resta.reduce((a, b) => a + b, 0);
  for (const g of grupos.values()) if (g.length !== 2 && g.length !== 4) throw new Error('cada desenho precisa ter 2 ou 4 peças na mesa');
  // amigas[i]: com quem a peça i ainda pode formar par.
  const amigas = Array.from({ length: f.n }, () => null);
  const quartetos = [];
  for (const g of grupos.values()) { for (const i of g) amigas[i] = g.filter((j) => j !== i); if (g.length === 4) quartetos.push(g); }
  let contas = 0;
  const sobra = new Uint8Array(f.n), fila = [];
  const limpa = () => {
    contas++;
    sobra.set(resta);
    let tirou = 0;
    fila.length = 0;
    for (let i = 0; i < f.n; i++) if (sobra[i]) fila.push(i);
    const naFila = Uint8Array.from(sobra);
    while (fila.length) {
      const i = fila.pop();
      naFila[i] = 0;
      if (!livre(f, sobra, i)) continue;
      if (!amigas[i].some((j) => !sobra[j] || livre(f, sobra, j))) continue;
      sobra[i] = 0; tirou++;
      for (const l of [f.abaixo[i], f.esq[i], f.dir[i], amigas[i]]) for (const j of l) if (sobra[j] && !naFila[j]) { naFila[j] = 1; fila.push(j); }
      // Quem foi solto pode ser a amiga que faltava a outra peça.
      for (const l of [f.abaixo[i], f.esq[i], f.dir[i]]) for (const j of l) if (sobra[j]) for (const k of amigas[j]) if (sobra[k] && !naFila[k]) { naFila[k] = 1; fila.push(k); }
    }
    return tirou === total;
  };
  const liga = ([a, b, c, d]) => { amigas[a] = [b]; amigas[b] = [a]; amigas[c] = [d]; amigas[d] = [c]; };
  const desliga = (g) => { for (const i of g) amigas[i] = g.filter((j) => j !== i); };
  const jeitos = ([a, b, c, d]) => [[a, b, c, d], [a, c, b, d], [a, d, b, c]];
  const procura = (abertos) => {
    if (contas > limite) return null;
    const forcados = [];
    const desfaz = () => { for (const g of forcados) desliga(g); };
    let escolha = null;
    for (let mudou = true; mudou;) {
      mudou = false; escolha = null;
      for (const g of abertos) {
        const bons = [];
        for (const p of jeitos(g)) { liga(p); if (limpa()) bons.push(p); }
        desliga(g);
        if (!bons.length) { desfaz(); return false; }
        if (bons.length === 1) { liga(bons[0]); forcados.push(g); abertos = abertos.filter((x) => x !== g); mudou = true; break; }
        if (!escolha || bons.length < escolha.bons.length) escolha = { g, bons };
      }
    }
    if (!abertos.length) return true;
    let duvida = false;
    for (const p of escolha.bons) {
      liga(p);
      const r = procura(abertos.filter((x) => x !== escolha.g));
      if (r) return true;
      if (r === null) { duvida = true; break; }
    }
    desliga(escolha.g); desfaz();
    return duvida ? null : false;
  };
  if (!limpa()) return { tem: false, contas };
  const r = procura(quartetos);
  if (!r) return { tem: r, contas };
  // Pares decididos: tira na ordem em que forem ficando livres.
  sobra.set(resta);
  const ordem = [];
  for (let mudou = true; mudou;) {
    mudou = false;
    for (let i = 0; i < f.n; i++) if (sobra[i]) {
      const j = amigas[i][0];
      if (livre(f, sobra, i) && livre(f, sobra, j)) { sobra[i] = sobra[j] = 0; ordem.push([i, j]); mudou = true; }
    }
  }
  return { tem: true, ordem, contas };
}

/** Quantas peças novas um par solta. */
export function solta(f, resta, [a, b]) {
  const perto = new Set();
  for (const i of [a, b]) for (const l of [f.abaixo[i], f.esq[i], f.dir[i]]) for (const j of l) if (resta[j]) perto.add(j);
  perto.delete(a); perto.delete(b);
  let n = 0;
  for (const j of perto) if (livre(f, resta, j)) n--;
  resta[a] = resta[b] = 0;
  for (const j of perto) if (livre(f, resta, j)) n++;
  resta[a] = resta[b] = 1;
  return n;
}

/** Jogadores simulados. Recebem os pares livres e escolhem um. */
export const jogadores = {
  /** Tira qualquer par que vê. */
  acaso: (f, resta, faces, ps, s) => ps[Math.floor(s() * ps.length)],
  /** Cuidadoso, sem imaginar o futuro: primeiro os pares sem risco; depois o que solta mais peças. */
  atento: (f, resta, faces, ps, s) => {
    const copias = new Map(), soltas = new Map();
    for (let i = 0; i < f.n; i++) if (resta[i]) {
      copias.set(faces[i], (copias.get(faces[i]) ?? 0) + 1);
      if (livre(f, resta, i)) soltas.set(faces[i], (soltas.get(faces[i]) ?? 0) + 1);
    }
    let melhor = null, nota = -1e9;
    for (const p of ps) {
      const d = faces[p[0]];
      const n = (copias.get(d) === soltas.get(d) ? 100 : 0) + solta(f, resta, p) + s() * 0.9;
      if (n > nota) { nota = n; melhor = p; }
    }
    return melhor;
  },
};

/** Joga até limpar ou travar. Guarda a história e quantos pares havia em cada passo. */
export function jogar(f, faces, jogador, sorteio, restaInicial) {
  const resta = restaInicial ? Uint8Array.from(restaInicial) : new Uint8Array(f.n).fill(1);
  const historia = [], opcoes = [];
  for (;;) {
    const ps = pares(f, resta, faces);
    if (!ps.length) break;
    opcoes.push(ps.length);
    const [a, b] = jogador(f, resta, faces, ps, sorteio);
    resta[a] = resta[b] = 0;
    historia.push([a, b]);
  }
  return { limpou: !resta.includes(1), resta, historia, opcoes };
}

/** O jogo sem as jogadas de índice >= k. */
export function restaEm(f, historia, k) {
  const resta = new Uint8Array(f.n).fill(1);
  for (let i = 0; i < k; i++) resta[historia[i][0]] = resta[historia[i][1]] = 0;
  return resta;
}

/**
 * Até qual jogada ainda dava para vencer. Busca pela metade: se dá para vencer numa posição, dá em todas as anteriores.
 * Posição que estoura o limite conta como "não sei" e é tratada como sem saída: volta-se um pouco mais, nunca de menos.
 */
export function ateOndeDava(f, faces, historia, limite = 20000) {
  let bom = 0, ruim = historia.length, olhadas = 0, duvidas = 0;
  while (ruim - bom > 1) {
    const m = (bom + ruim) >> 1;
    const r = resolver(f, faces, restaEm(f, historia, m), limite);
    olhadas += r.contas;
    if (r.tem === null) duvidas++;
    if (r.tem) bom = m; else ruim = m;
  }
  return { jogada: bom, olhadas, duvidas };
}

/**
 * Rearranja o que sobrou, com solução. Primeiro tenta manter as peças nos mesmos lugares e trocar só os desenhos.
 * Se os lugares que sobraram não têm saída com desenho nenhum (duas peças empilhadas, por exemplo), as peças vão
 * para os últimos lugares de um desmonte completo da formação: esse conjunto sempre se desmonta.
 */
export function rearranjar(f, faces, resta, sorteio) {
  const sobra = [];
  const n = new Map();
  for (let i = 0; i < f.n; i++) if (resta[i]) n.set(faces[i], (n.get(faces[i]) ?? 0) + 1);
  for (const [d, q] of n) for (let k = 0; k < q; k += 2) sobra.push(d);
  embaralhar(sobra, sorteio);
  let { ordem } = desmontarInsistindo(f, resta, sorteio, 40);
  const mudouDeLugar = !ordem;
  if (!ordem) {
    const inteira = desmontarInsistindo(f, new Uint8Array(f.n).fill(1), sorteio).ordem;
    ordem = inteira.slice(inteira.length - sobra.length);
  }
  const novas = new Int16Array(f.n).fill(-1);
  const novoResta = new Uint8Array(f.n);
  ordem.forEach(([a, b], k) => { novas[a] = novas[b] = sobra[k]; novoResta[a] = novoResta[b] = 1; });
  return { faces: novas, resta: novoResta, ordem, mudouDeLugar };
}
