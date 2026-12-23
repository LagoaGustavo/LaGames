/**
 * O cérebro: resolve por dedução, sem chute. Se ele chega ao fim, a solução é única.
 *
 * Trabalha com as LIGAÇÕES entre casas vizinhas: cada uma tem caminho passando, não tem, ou ainda
 * não se sabe. Regras diretas:
 *  1. toda casa precisa de 2 ligações (a peça, de 1): sobrou só o necessário, passa caminho; já tem
 *     todas, o resto está fechado;
 *  2. um caminho não junta duas cores nem fecha um círculo;
 *  3. as duas pontas de cada cor têm de se alcançar, e nenhum pedaço de chão pode ficar sem cor.
 * Imaginar: supor uma ligação e seguir as regras; se dá errado, vale o contrário.
 *
 * As regras andam em RODADAS: tudo o que dá para concluir do tabuleiro de agora entra de uma vez.
 * Assim nem o resultado nem a contagem de trechos dependem da ordem de trabalho: a mesma fase
 * girada, espelhada ou com as cores trocadas tem a mesma nota (há teste disso).
 */
import type { Par } from './geometria';

export const ABERTA = 0;
export const PASSA = 1;
export const FECHADA = 2;
export type Valor = typeof PASSA | typeof FECHADA;

/** Por que uma suposição deu errado. `casa` ou `cor` dizem onde. */
export type Tropeco =
  | { tipo: 'presa'; casa: number }
  | { tipo: 'trombada'; casa: number }
  | { tipo: 'separa'; cor: number }
  | { tipo: 'semCor'; casa: number };

const CAMPOS = 8;

export class Cerebro {
  readonly n: number;
  readonly casas: number;
  /** As duas casas de cada ligação. */
  readonly ligacoes: readonly Par[];
  /** As ligações de cada casa. */
  readonly de: readonly (readonly number[])[];
  /** ABERTA, PASSA ou FECHADA. */
  readonly valor: Uint8Array;
  /** Quantas ligações a casa ainda precisa. */
  readonly falta: Int8Array;
  /** Quantas ligações abertas a casa tem. */
  readonly livre: Int8Array;
  /** A outra ponta do trecho que termina nesta casa (ela mesma, se não tem trecho); -1: é peça. */
  readonly outra: Int16Array;
  /** A cor (a partir de 1) do trecho que termina nesta casa; 0: ainda não se sabe. */
  readonly cor: Int8Array;
  /** Quantas ligações ainda estão abertas. */
  abertas = 0;
  /** Trechos riscados na última suposição, contando só as rodadas inteiras antes do erro. */
  trechos = 0;
  tropeco: Tropeco | null = null;

  private pares = 0;
  private readonly trilha: number[] = [];
  private readonly mexidas: number[] = [];
  private readonly visita: Int32Array;
  private vez = 0;

  constructor(n: number) {
    this.n = n;
    this.casas = n * n;
    const ligacoes: Par[] = [];
    const de: number[][] = Array.from({ length: this.casas }, () => []);
    const nova = (a: number, b: number) => {
      de[a].push(ligacoes.length);
      de[b].push(ligacoes.length);
      ligacoes.push([a, b]);
    };
    for (let i = 0; i < this.casas; i++) {
      if (i % n < n - 1) nova(i, i + 1);
      if (i + n < this.casas) nova(i, i + n);
    }
    this.ligacoes = ligacoes;
    this.de = de;
    this.valor = new Uint8Array(ligacoes.length);
    this.falta = new Int8Array(this.casas);
    this.livre = new Int8Array(this.casas);
    this.outra = new Int16Array(this.casas);
    this.cor = new Int8Array(this.casas);
    this.visita = new Int32Array(this.casas);
  }

  /** Só as peças no tabuleiro, sem concluir nada. */
  preparar(pares: readonly Par[]): void {
    this.valor.fill(ABERTA);
    this.cor.fill(0);
    this.falta.fill(2);
    this.trilha.length = 0;
    this.mexidas.length = 0;
    this.visita.fill(0);
    this.vez = 0; // recomeça em toda fase: o cérebro é reaproveitado e a conta tem 32 bits
    this.pares = pares.length;
    this.abertas = this.ligacoes.length;
    for (let i = 0; i < this.casas; i++) {
      this.livre[i] = this.de[i].length;
      this.outra[i] = i;
      this.mexidas.push(i);
    }
    pares.forEach((par, k) => {
      for (const i of par) {
        this.falta[i] = 1;
        this.outra[i] = -1;
        this.cor[i] = k + 1;
      }
    });
  }

  /** A ligação entre duas casas vizinhas. */
  ligacao(a: number, b: number): number {
    return this.de[a].find((e) => this.ligacoes[e][0] === b || this.ligacoes[e][1] === b)!;
  }

  /** Esta ligação aberta não pode ter caminho (regra 2, ou a casa já tem tudo). */
  impossivel(e: number): boolean {
    const [a, b] = this.ligacoes[e];
    const { falta, cor, outra } = this;
    return falta[a] === 0 || falta[b] === 0 || (cor[a] !== 0 && cor[b] !== 0 && cor[a] !== cor[b]) || outra[a] === b;
  }

  /** Marca uma ligação. false: já valia o contrário, ou é impossível. */
  marcar(e: number, valor: Valor): boolean {
    if (this.valor[e] !== ABERTA) return this.valor[e] === valor || this.trombou(e);
    const [a, b] = this.ligacoes[e];
    const { falta, livre, outra, cor, trilha } = this;
    if (valor === PASSA && this.impossivel(e)) return this.trombou(e);
    this.valor[e] = valor;
    this.abertas--;
    livre[a]--;
    livre[b]--;
    this.mexidas.push(a, b);
    if (valor === FECHADA) {
      trilha.push(e, 0, 0, 0, 0, 0, 0, FECHADA);
      return true;
    }
    const pa = outra[a];
    const pb = outra[b];
    const c = cor[a] || cor[b];
    trilha.push(e, pa, pb, pa < 0 ? 0 : outra[pa], pb < 0 ? 0 : outra[pb], pa < 0 ? 0 : cor[pa], pb < 0 ? 0 : cor[pb], PASSA);
    falta[a]--;
    falta[b]--;
    this.trechos++;
    if (pa >= 0) {
      outra[pa] = pb;
      cor[pa] = c;
      this.mexidas.push(pa);
    }
    if (pb >= 0) {
      outra[pb] = pa;
      cor[pb] = c;
      this.mexidas.push(pb);
    }
    return true;
  }

  private trombou(e: number): false {
    this.tropeco = { tipo: 'trombada', casa: this.ligacoes[e][0] };
    return false;
  }

  private desfazerAte(tamanho: number): void {
    const { trilha: t, falta, livre, outra, cor } = this;
    while (t.length > tamanho) {
      const k = t.length - CAMPOS;
      const e = t[k];
      const [a, b] = this.ligacoes[e];
      this.valor[e] = ABERTA;
      this.abertas++;
      livre[a]++;
      livre[b]++;
      if (t[k + 7] === PASSA) {
        const pa = t[k + 1];
        const pb = t[k + 2];
        falta[a]++;
        falta[b]++;
        if (pb >= 0) {
          outra[pb] = t[k + 4];
          cor[pb] = t[k + 6];
        }
        if (pa >= 0) {
          outra[pa] = t[k + 3];
          cor[pa] = t[k + 5];
        }
      }
      t.length = k;
    }
  }

  /** O que as casas mexidas obrigam agora, sem aplicar. null: alguma casa ficou presa. */
  private rodada(): { passam: number[]; fecham: number[] } | null {
    const passam: number[] = [];
    const fecham: number[] = [];
    const vez = ++this.vez;
    for (const i of this.mexidas) {
      if (this.visita[i] === vez) continue;
      this.visita[i] = vez;
      if (this.livre[i] < this.falta[i]) {
        this.tropeco = { tipo: 'presa', casa: i };
        return null;
      }
      const obriga = this.falta[i] > 0 && this.livre[i] === this.falta[i];
      for (const e of this.de[i]) {
        if (this.valor[e] !== ABERTA) continue;
        if (this.impossivel(e)) fecham.push(e);
        if (obriga) passam.push(e);
      }
    }
    this.mexidas.length = 0;
    return { passam, fecham };
  }

  /** Segue as regras até parar. false: deu errado (`tropeco` diz por quê) ou passou de `teto` trechos. */
  concluir(teto = Infinity): boolean {
    while (this.mexidas.length) {
      const antes = this.trechos;
      if (antes > teto) return this.parar(antes);
      const r = this.rodada();
      if (!r) return this.parar(antes);
      for (const e of r.fecham) this.marcar(e, FECHADA); // estavam todas abertas: fechar nunca falha
      for (const e of r.passam) if (!this.marcar(e, PASSA)) return this.parar(antes);
    }
    return this.regioesBoas() || this.parar(this.trechos);
  }

  private parar(trechos: number): false {
    this.trechos = trechos;
    this.mexidas.length = 0;
    return false;
  }

  /** Regra 3. Anda pelas casas que ainda precisam de caminho, pelas ligações abertas. */
  private regioesBoas(): boolean {
    const { falta, visita, outra, cor, valor, ligacoes } = this;
    const antes = this.vez;
    const pilha: number[] = [];
    const vistaEm = new Int32Array(this.pares + 1);
    for (let s = 0; s < this.casas; s++) {
      if (falta[s] === 0 || visita[s] > antes) continue;
      const regiao = ++this.vez;
      const sozinhas = new Set<number>();
      let temCor = false;
      const entra = (i: number) => {
        if (i < 0 || falta[i] === 0 || visita[i] > antes) return;
        visita[i] = regiao;
        pilha.push(i);
      };
      entra(s);
      while (pilha.length) {
        const i = pilha.pop()!;
        const c = cor[i];
        if (c) {
          temCor = true;
          if (vistaEm[c] === regiao) sozinhas.delete(c);
          else sozinhas.add(c);
          vistaEm[c] = regiao;
        } else entra(outra[i]);
        for (const e of this.de[i]) if (valor[e] === ABERTA) entra(ligacoes[e][0] === i ? ligacoes[e][1] : ligacoes[e][0]);
      }
      if (!temCor) {
        this.tropeco = { tipo: 'semCor', casa: s };
        return false;
      }
      if (sozinhas.size) {
        this.tropeco = { tipo: 'separa', cor: Math.min(...sozinhas) - 1 };
        return false;
      }
    }
    return true;
  }

  /** Supõe e desfaz. Quantos trechos até dar errado (no mínimo 1), ou 0 se não deu errado até o `teto`. */
  supor(e: number, valor: Valor, teto = Infinity): number {
    const volta = this.trilha.length;
    this.mexidas.length = 0; // segue só o que esta suposição provoca
    this.trechos = 0;
    this.tropeco = null;
    const passou = this.marcar(e, valor) && this.concluir(teto);
    const trechos = Math.max(1, this.trechos);
    this.desfazerAte(volta);
    this.mexidas.length = 0;
    return passou || trechos > teto ? 0 : trechos;
  }

  /**
   * Resolve a fase inteira. Devolve a nota: o maior número de trechos que foi preciso imaginar
   * (0: só regras diretas), ou null se não fecha com até `teto`.
   */
  resolver(pares: readonly Par[], teto: number): number | null {
    this.preparar(pares);
    if (!this.concluir()) return null;
    let nota = 0;
    while (this.abertas) {
      let achadas: [number, Valor][] = [];
      let menor = teto;
      let temFacil = false;
      for (let e = 0; e < this.valor.length; e++) {
        if (this.valor[e] !== ABERTA) continue;
        for (const v of [PASSA, FECHADA] as const) {
          const t = this.supor(e, v, menor);
          if (!t) continue;
          // Tudo o que cabe na nota de agora entra junto; só sem nada disso ela sobe, para a menor.
          if (t <= nota ? !temFacil : t < menor) achadas = [];
          if (t <= nota) temFacil = true;
          menor = temFacil ? nota : t;
          achadas.push([e, v]);
        }
      }
      if (!achadas.length) return null;
      if (!temFacil) nota = menor;
      for (const [e, v] of achadas) if (!this.marcar(e, v === PASSA ? FECHADA : PASSA)) return null;
      if (!this.concluir()) return null;
    }
    return nota;
  }
}
