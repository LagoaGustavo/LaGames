/**
 * A dica: o mesmo cérebro que mede o nível procura o próximo passo a partir do que já está riscado
 * e explica por quê. A dica sempre termina num trecho que dá para riscar: ele sai de uma peça ou da
 * ponta de um caminho. O que foi preciso concluir antes, longe dali, aparece como apoio.
 */
import { FECHADA, PASSA, type Cerebro, type Tropeco, type Valor } from './cerebro';
import { aCor, daCor } from './cores';
import { cerebroDe } from './gerador';
import { faseDe, vizinhasDe, type Caminho, type Par } from './geometria';

export interface Dica {
  /** Identifica o raciocínio: a mesma dica não conta duas vezes. */
  chave: string;
  /** 'erro': um pedaço já riscado não tem saída. 'passo': o próximo trecho. */
  tipo: 'erro' | 'passo';
  cor: number;
  /** Degrau 1: onde olhar. */
  olhar: readonly number[];
  onde: string;
  /** Degrau 2: por quê. */
  porque: string;
  /** Trechos já decididos longe da ponta, que sustentam a explicação. */
  apoio: readonly Par[];
  /** Passagens que não dão certo, marcadas com ×. */
  bloqueios: readonly Par[];
  /** Degrau 3: o que fazer. */
  conclusao: string;
  /** 'passo': da ponta em diante. 'erro': o pedaço a tirar. A primeira casa já está certa. */
  trecho: readonly number[];
  /** Como o caminho da cor fica se a pessoa aceitar. */
  caminho: Caminho;
}

/** Uma conclusão do cérebro, na ordem em que saiu. */
interface Conclusao {
  ligacao: number;
  valor: Valor;
  /** Veio de uma casa sem outra saída, ou de imaginar o contrário e dar errado. */
  porCasa: number | null;
  /** O que dá errado no contrário (só quando foi preciso imaginar). */
  tropeco: Tropeco | null;
  /** Quantos trechos foi preciso imaginar. */
  trechos: number;
}

const chaveDoPar = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function ligacoesDaSolucao(solucao: readonly Caminho[]): Set<string> {
  const s = new Set<string>();
  for (const c of solucao) for (let j = 1; j < c.length; j++) s.add(chaveDoPar(c[j - 1], c[j]));
  return s;
}

/** "não alcança", "fica sem saída": o que acontece se imaginar o contrário. */
function textoDoTropeco(t: Tropeco): string {
  switch (t.tipo) {
    case 'separa':
      return `${aCor(t.cor)} não alcança mais o seu par`;
    case 'semCor':
      return 'sobra um pedaço de chão que nenhuma cor alcança';
    case 'presa':
      return 'uma casa fica sem saída';
    case 'trombada':
      return 'os caminhos se atropelam';
  }
}

const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

function dicaDoErro(n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[]): Dica | null {
  const certas = ligacoesDaSolucao(solucao);
  for (let cor = 0; cor < caminhos.length; cor++) {
    const c = caminhos[cor];
    const j = c.findIndex((casa, k) => k > 0 && !certas.has(chaveDoPar(c[k - 1], casa)));
    if (j < 0) continue;
    // Tenta dizer o porquê: só com as peças e o que está certo, este pedaço dá errado?
    const cerebro = cerebroDe(n);
    comecar(cerebro, n, solucao, caminhos.map((outro) => certoAte(outro, certas)));
    const ligacao = cerebro.ligacao(c[j - 1], c[j]);
    const errou = cerebro.supor(ligacao, PASSA) > 0;
    const motivo = errou ? `Indo por aqui, ${textoDoTropeco(cerebro.tropeco!)}.` : 'Indo por aqui, não dá para fechar o piso inteiro.';
    const trecho = c.slice(j - 1);
    return {
      chave: `e:${cor}:${trecho.join('.')}`,
      tipo: 'erro',
      cor,
      olhar: trecho,
      onde: `Olhe para o caminho ${daCor(cor)}.`,
      porque: `Este pedaço ${daCor(cor)} não tem saída. ${motivo}`,
      apoio: [],
      bloqueios: [],
      conclusao: 'Dá para tirar só este pedaço e continuar dali.',
      trecho,
      caminho: j > 1 ? c.slice(0, j) : [],
    };
  }
  return null;
}

function certoAte(c: Caminho, certas: ReadonlySet<string>): Caminho {
  const j = c.findIndex((casa, k) => k > 0 && !certas.has(chaveDoPar(c[k - 1], casa)));
  return j < 0 ? c : c.slice(0, j);
}

/** Põe no cérebro as peças e o que está riscado, e fecha o que salta aos olhos. */
function comecar(cerebro: Cerebro, n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[]): void {
  cerebro.preparar(faseDe(n, solucao).pares);
  for (const c of caminhos) for (let j = 1; j < c.length; j++) cerebro.marcar(cerebro.ligacao(c[j - 1], c[j]), PASSA);
  fecharEvidentes(cerebro);
}

/** Passagens para uma casa completa, entre duas cores ou que fechariam um círculo: dá para ver. */
function fecharEvidentes(cerebro: Cerebro): void {
  for (let e = 0; e < cerebro.valor.length; e++) if (!cerebro.valor[e] && cerebro.impossivel(e)) cerebro.marcar(e, FECHADA);
}

const obrigada = (c: Cerebro, casa: number) => c.falta[casa] > 0 && c.livre[casa] === c.falta[casa];
const abertasDe = (c: Cerebro, casa: number) => c.de[casa].filter((e) => !c.valor[e]);

/** O próximo passo. null: não há o que riscar (o piso está pronto). */
function dicaDoPasso(n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[]): Dica | null {
  const cerebro = cerebroDe(n);
  // De onde cada cor pode crescer: da ponta riscada ou, sem nada riscado, das duas peças.
  const pontas = new Map<number, number>();
  solucao.forEach((s, k) => {
    const c = caminhos[k];
    if (c.length < s.length) for (const p of c.length ? [c[c.length - 1]] : [s[0], s[s.length - 1]]) pontas.set(p, k);
  });
  if (!pontas.size) return null;
  const naPonta = (e: number) => cerebro.ligacoes[e].some((i) => pontas.has(i));

  comecar(cerebro, n, solucao, caminhos);
  const antes: Conclusao[] = [];
  const aplicar = (c: Conclusao) => {
    cerebro.marcar(c.ligacao, c.valor);
    antes.push(c);
  };
  let final: Conclusao | null = null;
  while (!final) {
    // Primeiro o que é direto; entre os diretos, o que já sai de uma ponta.
    const diretas: Conclusao[] = [];
    for (let i = 0; i < cerebro.casas; i++) {
      if (obrigada(cerebro, i)) for (const e of abertasDe(cerebro, i)) diretas.push({ ligacao: e, valor: PASSA, porCasa: i, tropeco: null, trechos: 0 });
    }
    final = diretas.find((d) => naPonta(d.ligacao)) ?? null;
    if (final) break;
    if (diretas.length) {
      for (const d of diretas) if (!cerebro.valor[d.ligacao]) aplicar(d);
    } else {
      const ideia = melhorSuposicao(cerebro, naPonta);
      if (ideia.valor === PASSA && naPonta(ideia.ligacao)) final = ideia;
      else aplicar(ideia);
    }
    fecharEvidentes(cerebro);
  }

  const preciso = soOPreciso(cerebro, n, solucao, caminhos, antes, final);
  return montar(cerebro, n, solucao, caminhos, preciso, final, pontas);
}

/** A suposição que dá errado mais cedo; empatou, a que risca um trecho saindo de uma ponta. */
function melhorSuposicao(cerebro: Cerebro, naPonta: (e: number) => boolean): Conclusao {
  let melhor: Conclusao | null = null;
  let peso = Infinity;
  for (let e = 0; e < cerebro.valor.length; e++) {
    if (cerebro.valor[e]) continue;
    for (const errado of [FECHADA, PASSA] as const) {
      const t = cerebro.supor(e, errado);
      if (!t) continue;
      const p = t * 4 + (errado === PASSA ? 2 : 0) + (naPonta(e) ? 0 : 1);
      if (p < peso) {
        peso = p;
        melhor = { ligacao: e, valor: errado === PASSA ? FECHADA : PASSA, porCasa: null, tropeco: cerebro.tropeco, trechos: t };
      }
    }
  }
  if (!melhor) throw new Error('A fase não fecha por dedução.');
  return melhor;
}

/**
 * Tira do apoio o que não faz falta. O que fica tem de se sustentar sozinho: cada trecho pontilhado e
 * cada × ainda se deduz só do que está à vista, sem imaginar mais trechos do que com o apoio inteiro.
 */
function soOPreciso(cerebro: Cerebro, n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[], antes: readonly Conclusao[], final: Conclusao): Conclusao[] {
  const seDeduz = (c: Conclusao) =>
    c.porCasa === null ? cerebro.supor(c.ligacao, contrario(c.valor), c.trechos) > 0 : obrigada(cerebro, c.porCasa);
  const vale = (lista: readonly Conclusao[]) => {
    comecar(cerebro, n, solucao, caminhos);
    for (const c of lista) {
      if (!seDeduz(c)) return false;
      cerebro.marcar(c.ligacao, c.valor);
      fecharEvidentes(cerebro);
    }
    return seDeduz(final);
  };
  let lista = [...antes];
  for (const c of [...antes].reverse()) {
    const sem = lista.filter((x) => x !== c);
    if (vale(sem)) lista = sem;
  }
  // O que dá errado em cada ×, visto com todos os outros apoios na tela.
  lista = lista.map((c) => {
    if (c.valor !== FECHADA) return c;
    comecar(cerebro, n, solucao, caminhos);
    for (const x of lista) if (x !== c) cerebro.marcar(x.ligacao, x.valor);
    fecharEvidentes(cerebro);
    return !cerebro.valor[c.ligacao] && cerebro.supor(c.ligacao, PASSA) > 0 ? { ...c, tropeco: cerebro.tropeco } : c;
  });
  vale(lista); // deixa o cérebro na situação da explicação, para montar o texto
  return lista;
}

const contrario = (v: Valor): Valor => (v === PASSA ? FECHADA : PASSA);

function montar(
  cerebro: Cerebro,
  n: number,
  solucao: readonly Caminho[],
  caminhos: readonly Caminho[],
  apoios: readonly Conclusao[],
  final: Conclusao,
  pontas: ReadonlyMap<number, number>,
): Dica {
  const par = (c: Conclusao) => cerebro.ligacoes[c.ligacao];
  const apoio = apoios.filter((c) => c.valor === PASSA).map(par);
  const bloqueios = apoios.filter((c) => c.valor === FECHADA).map(par);
  const [a, b] = par(final);
  const daPonta = pontas.has(a) ? a : b;
  const cor = pontas.get(daPonta)!;
  const s = solucao[cor];

  let olhar: number[];
  let onde: string;
  let porque: string;
  if (final.porCasa !== null) {
    const casa = final.porCasa;
    const vizinhas = vizinhasDe(n)[casa];
    olhar = [casa, ...vizinhas];
    const ehPeca = casa === s[0] || casa === s[s.length - 1];
    if (ehPeca || pontas.has(casa)) {
      onde = `Olhe para a ${ehPeca ? 'peça' : 'ponta'} ${daCor(cor)}.`;
      porque = `${maiuscula(aCor(cor))} só tem uma saída aqui.`;
    } else if (cerebro.falta[casa] === 1) {
      onde = 'Olhe para esta casa.';
      porque = 'O caminho que chega aqui só pode continuar por um lado.';
    } else {
      onde = vizinhas.length === 2 ? 'Olhe para este canto.' : 'Olhe para esta casa.';
      porque =
        vizinhas.length === 2
          ? 'Ele só tem dois vizinhos, então o caminho passa pelos dois.'
          : 'Ela só tem duas saídas, então o caminho passa pelas duas.';
    }
  } else {
    olhar = [a, b];
    onde = `Olhe para perto ${daCor(cor)}.`;
    cerebro.supor(final.ligacao, FECHADA);
    porque = `Se ${aCor(cor)} não for por aqui, ${textoDoTropeco(cerebro.tropeco!)}.`;
  }
  if (apoio.length) porque += apoio.length === 1 ? ' O trecho pontilhado só pode ser assim.' : ' Os trechos pontilhados só podem ser assim.';
  const fechadas = apoios.filter((c) => c.valor === FECHADA);
  if (fechadas.length === 1) porque += ` Pela passagem com ×, ${textoDoTropeco(fechadas[0].tropeco!)}.`;
  else if (fechadas.length) porque += ' As passagens com × não dão certo.';

  // Tudo o que esta explicação decide de uma vez: a casa obrigada resolve todas as suas saídas.
  const decididas = new Set([...apoio, par(final)].map(([x, y]) => chaveDoPar(x, y)));
  if (final.porCasa !== null) for (const e of abertasDe(cerebro, final.porCasa)) decididas.add(chaveDoPar(...cerebro.ligacoes[e]));

  // O trecho: da ponta em diante, enquanto estiver decidido.
  const inteiro = s.indexOf(daPonta) > s.indexOf(daPonta === a ? b : a) ? [...s].reverse() : s;
  const trecho = [daPonta];
  for (let j = inteiro.indexOf(daPonta) + 1; j < inteiro.length && decididas.has(chaveDoPar(inteiro[j - 1], inteiro[j])); j++) trecho.push(inteiro[j]);
  // E segue enquanto a ponta só tiver uma saída: ninguém quer a mesma dica casa por casa.
  const decidido = trecho.length;
  for (let j = 1; j < decidido; j++) cerebro.marcar(cerebro.ligacao(trecho[j - 1], trecho[j]), PASSA);
  for (let fim = trecho[decidido - 1]; ; fim = trecho[trecho.length - 1]) {
    fecharEvidentes(cerebro);
    if (!obrigada(cerebro, fim)) break; // chegou ao par, ou há mais de um lado
    const e = abertasDe(cerebro, fim)[0];
    cerebro.marcar(e, PASSA);
    trecho.push(cerebro.ligacoes[e][0] === fim ? cerebro.ligacoes[e][1] : cerebro.ligacoes[e][0]);
  }
  const caminho = [...(caminhos[cor].length ? caminhos[cor] : [daPonta]), ...trecho.slice(1)];

  const chegou = trecho[trecho.length - 1] === inteiro[inteiro.length - 1];
  return {
    chave: `p:${cor}:${trecho.join('.')}`,
    tipo: 'passo',
    cor,
    olhar,
    onde,
    porque,
    apoio,
    bloqueios,
    conclusao: chegou ? `${maiuscula(aCor(cor))} chega ao seu par.` : `${maiuscula(aCor(cor))} segue por aqui.`,
    trecho,
    caminho,
  };
}

/** A dica de agora: primeiro um pedaço errado; sem erro, o próximo trecho. */
export function darDica(n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[]): Dica | null {
  return dicaDoErro(n, solucao, caminhos) ?? dicaDoPasso(n, solucao, caminhos);
}
