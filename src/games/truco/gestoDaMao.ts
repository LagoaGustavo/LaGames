/**
 * O gesto da mão (design [7] e 7.1), puro e testado em Node: segurar para ver, deslizar para
 * escolher, subir para levar a carta à mesa e soltar para jogar, com um dedo só. A tela (Mao.tsx)
 * mede a mesa quando o dedo encosta, repassa os eventos de ponteiro e faz o que os efeitos pedem
 * (abrir, tocar o PA das manilhas, mandar a jogada); a máquina só decide.
 *
 * ⚠️ Ajuste ao código (plano, seção 8): o Vitest roda só em Node, sem DOM, por isso o gesto mora
 * aqui e não no componente.
 *
 * - **Margens de 28 px:** um toque que começa a menos de 28 px da borda da tela é o "voltar" do
 *   Android com gestos e do Safari: é ignorado (a área da mão também começa 28 px para dentro).
 * - **Um dedo só:** o primeiro; os outros são ignorados até ele sair.
 * - **O leque** abre centrado no dedo (preso às bordas do palco), acima dele e nunca acima do teto
 *   (a borda de baixo das cartas da mesa; sem espaço, o alto da mão, [6]).
 * - **Na mira:** a carta mais perto do dedo, na horizontal.
 * - **Levar:** subir mais de `SUBIR_PARA_LEVAR` px; descer de volta até `DESCER_PARA_DESISTIR` px
 *   do começo desiste (a carta volta e a mão segue aberta). Fora da vez, a carta não sai: o efeito
 *   `recusou` faz a linha da vez dizer por quê.
 * - **Soltar:** levando a carta, em cima da mesa joga (na área "Coberta", de costas); na mão, ela
 *   volta. Sem levar, só fecha a mão.
 */

/** Toque que começa a menos disto da borda da tela é do sistema (o "voltar"). */
export const BORDA_DO_GESTO = 28;
/** Quanto o dedo sobe (px) para a carta na mira sair da mão. */
export const SUBIR_PARA_LEVAR = 48;
/** Levando a carta, voltar a menos disto (px) acima do começo desiste. */
export const DESCER_PARA_DESISTIR = 24;
/** As cartas abertas se sobrepõem: a seguinte começa a 0,62× da largura (o índice fica à vista). */
export const PASSO_DO_LEQUE = 0.62;
/** A carta na mira sobe mais um pouco (px). */
export const ERGUE_DA_MIRA = 14;
/** O leque aberto fica com a borda de baixo este tanto acima do dedo (px). */
export const FOLGA_DO_DEDO = 13;
/** A carta levada segue o dedo com a borda de baixo este tanto acima dele (px). */
export const ACIMA_DO_DEDO = 8;
/** Distância mínima entre o leque e a borda do palco (px). */
export const MARGEM_DO_LEQUE = 8;
/** O giro de cada carta do leque a partir da do meio (graus). */
export const GIRO_DO_LEQUE = 2;
/** Proporção da carta: altura = largura × 1,4 (5:7). */
export const ALTURA_POR_LARGURA = 1.4;

/**
 * A largura da carta fechada na mão (px), pela largura da janela: 84 em 320, 104 em 360, no máximo
 * 124 (a coluna da partida tem no máximo 560 px). A mesma conta do `--tc-carta-mao` do truco.css,
 * que a mão põe no próprio elemento (as camadas das manilhas precisam do número).
 */
export function larguraDaCartaNaMao(larguraDaJanela: number): number {
  return Math.min(124, Math.max(84, larguraDaJanela / 2 - 76));
}

/** Quanto a mão aberta cresce: 1,1× em telas de até 360 px, 1,2× acima (design [7]). */
export function escalaDoLeque(larguraDaTela: number): number {
  return larguraDaTela <= 360 ? 1.1 : 1.2;
}

export interface Ponto {
  x: number;
  y: number;
}

export interface Retangulo {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Onde o dedo está, levando uma carta: em cima da mesa, na área "Coberta" ou ainda na mão. */
export type Alvo = 'mesa' | 'coberta' | 'mao';

/**
 * As medidas da mesa, em px da página (como `clientX`/`clientY`), tiradas quando o dedo encosta;
 * `podeJogar` e `coberta` a tela atualiza a cada evento (a vez pode chegar com a mão aberta).
 */
export interface Medidas {
  /** Largura da tela: as margens de 28 px são dela. */
  tela: number;
  /** As bordas do palco (o tampo da mesa): o leque não sai dele. */
  esquerda: number;
  direita: number;
  /** Onde a mesa acaba (o alto da linha da vez): soltar a carta acima disto joga. */
  fimDaMesa: number;
  /** O teto do leque: a borda de baixo das cartas da mesa. */
  teto: number;
  /** O teto quando o leque não cabe (`cabe` falso): o alto da mão, embaixo da vaza em miniatura. */
  tetoSemEspaco: number;
  /** O leque cabe entre as cartas da mesa e o dedo (`cabeOLeque`, consultas.ts). */
  cabe: boolean;
  /** Largura da carta fechada; aberta, ela cresce `escala` vezes. */
  larguraDaCarta: number;
  escala: number;
  /** O centro de cada carta fechada, na ordem da mão. */
  fechadas: readonly Ponto[];
  /** A área "Coberta" (2ª e 3ª vazas, na minha vez); null sem ela. */
  coberta: Retangulo | null;
  /** Dá para jogar agora (minha vez, sem pedido, sem pausa, nada esperando a sala). */
  podeJogar: boolean;
}

/** Uma carta do leque aberto: o centro e o giro. */
export interface CartaDoLeque extends Ponto {
  giro: number;
}

export type Gesto =
  | { fase: 'fechada' }
  | {
      fase: 'aberta' | 'levando';
      /** O `pointerId` do dedo que abriu (só ele conta). */
      dedo: number;
      /** Onde o dedo encostou. */
      inicio: Ponto;
      /** Onde o dedo está. */
      ponto: Ponto;
      /** O leque aberto (fica onde abriu enquanto o dedo segura). */
      leque: readonly CartaDoLeque[];
      /** O centro de cada carta fechada (de onde cada uma sai). */
      fechadas: readonly Ponto[];
      escala: number;
      /** Altura da carta aberta (px). */
      altura: number;
      /** O leque coube acima do dedo (sem ele, a vaza aparece em miniatura na linha da vez). */
      cabe: boolean;
      /** A carta na mira (posição na mão mostrada). */
      mira: number;
      /** Levando: onde o dedo está. */
      sobre: Alvo;
      /** Subiu fora da vez: não repete o aviso até descer de novo. */
      recusou: boolean;
    };

export type GestoAberto = Exclude<Gesto, { fase: 'fechada' }>;

export type EventoDoGesto =
  /** `primario`: o primeiro dedo (e, no mouse, o botão esquerdo). */
  | { tipo: 'apertar'; dedo: number; x: number; y: number; primario: boolean }
  | { tipo: 'mover'; dedo: number; x: number; y: number }
  | { tipo: 'soltar'; dedo: number; x: number; y: number }
  /** O sistema tirou o dedo (pointercancel, a aba saiu, a mão mudou): fecha sem jogar. */
  | { tipo: 'cancelar' };

export type EfeitoDoGesto =
  | { tipo: 'abriu' }
  /** A mira trocou de carta (o "tic" de papel, etapa 11). */
  | { tipo: 'mirou'; indice: number }
  | { tipo: 'levou'; indice: number }
  | { tipo: 'desistiu' }
  /** Subiu a carta sem poder jogar: ela fica na mão e a linha diz por quê. */
  | { tipo: 'recusou' }
  | { tipo: 'jogou'; indice: number; coberta: boolean }
  | { tipo: 'fechou' };

export interface Passo {
  gesto: Gesto;
  efeitos: EfeitoDoGesto[];
}

export const FECHADA: Gesto = { fase: 'fechada' };

/** Altura de uma carta aberta (px). */
export function alturaAberta(larguraDaCarta: number, escala: number): number {
  return larguraDaCarta * escala * ALTURA_POR_LARGURA;
}

/**
 * O leque aberto para o dedo em (`x`, `y`): centrado no dedo e preso ao palco; acima do dedo, mas
 * nunca acima do teto (com a carta da mira já erguida). Com pouco espaço (`cabe` falso), o teto é o
 * alto da mão e o leque desce sobre o polegar: o índice fica no canto de cima.
 */
export function lequeAberto(medidas: Medidas, x: number, y: number): CartaDoLeque[] {
  const n = medidas.fechadas.length;
  const largura = medidas.larguraDaCarta * medidas.escala;
  const altura = alturaAberta(medidas.larguraDaCarta, medidas.escala);
  const passo = PASSO_DO_LEQUE * largura;
  const meia = ((n - 1) * passo) / 2;
  const minimo = medidas.esquerda + MARGEM_DO_LEQUE + largura / 2 + meia;
  const maximo = medidas.direita - MARGEM_DO_LEQUE - largura / 2 - meia;
  const cx = minimo > maximo ? (medidas.esquerda + medidas.direita) / 2 : Math.min(maximo, Math.max(minimo, x));
  const teto = medidas.cabe ? medidas.teto : medidas.tetoSemEspaco;
  const cy = Math.max(teto + ERGUE_DA_MIRA + altura / 2, y - FOLGA_DO_DEDO - altura / 2);
  return Array.from({ length: n }, (_, i) => ({ x: cx - meia + i * passo, y: cy, giro: (i - (n - 1) / 2) * GIRO_DO_LEQUE }));
}

/** A carta do leque mais perto do dedo, na horizontal. */
export function cartaNaMira(leque: readonly Ponto[], x: number): number {
  let melhor = 0;
  leque.forEach((c, i) => {
    if (Math.abs(c.x - x) < Math.abs((leque[melhor] as Ponto).x - x)) melhor = i;
  });
  return melhor;
}

function dentro(r: Retangulo, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.largura && y >= r.y && y <= r.y + r.altura;
}

/** Onde o dedo está, levando a carta. */
export function alvoDoDedo(medidas: Pick<Medidas, 'coberta' | 'fimDaMesa'>, x: number, y: number): Alvo {
  if (medidas.coberta && dentro(medidas.coberta, x, y)) return 'coberta';
  return y < medidas.fimDaMesa ? 'mesa' : 'mao';
}

/** O centro da carta levada: segue o dedo, um pouco acima dele. */
export function cartaLevada(gesto: GestoAberto): Ponto {
  return { x: gesto.ponto.x, y: gesto.ponto.y - ACIMA_DO_DEDO - gesto.altura / 2 };
}

/** Um passo da máquina: o gesto novo e o que a tela tem de fazer. */
export function avancar(gesto: Gesto, evento: EventoDoGesto, medidas: Medidas): Passo {
  const nada: Passo = { gesto, efeitos: [] };
  if (evento.tipo === 'cancelar') return gesto.fase === 'fechada' ? nada : { gesto: FECHADA, efeitos: [{ tipo: 'fechou' }] };

  if (gesto.fase === 'fechada') {
    if (evento.tipo !== 'apertar' || !evento.primario || medidas.fechadas.length === 0) return nada;
    if (evento.x < BORDA_DO_GESTO || evento.x > medidas.tela - BORDA_DO_GESTO) return nada;
    const leque = lequeAberto(medidas, evento.x, evento.y);
    const ponto = { x: evento.x, y: evento.y };
    return {
      gesto: {
        fase: 'aberta',
        dedo: evento.dedo,
        inicio: ponto,
        ponto,
        leque,
        fechadas: medidas.fechadas,
        escala: medidas.escala,
        altura: alturaAberta(medidas.larguraDaCarta, medidas.escala),
        cabe: medidas.cabe,
        mira: cartaNaMira(leque, evento.x),
        sobre: 'mao',
        recusou: false,
      },
      efeitos: [{ tipo: 'abriu' }],
    };
  }

  // Aberta ou levando: só o dedo que abriu conta (um segundo dedo não abre outra mão).
  if (evento.tipo === 'apertar' || evento.dedo !== gesto.dedo) return nada;
  const ponto = { x: evento.x, y: evento.y };
  const subiu = gesto.inicio.y - evento.y;

  if (evento.tipo === 'soltar') {
    const sobre = alvoDoDedo(medidas, evento.x, evento.y);
    if (gesto.fase === 'levando' && sobre !== 'mao' && medidas.podeJogar) {
      return { gesto: FECHADA, efeitos: [{ tipo: 'jogou', indice: gesto.mira, coberta: sobre === 'coberta' }, { tipo: 'fechou' }] };
    }
    return { gesto: FECHADA, efeitos: [{ tipo: 'fechou' }] };
  }

  // Mover.
  const efeitos: EfeitoDoGesto[] = [];
  if (gesto.fase === 'levando') {
    if (subiu < DESCER_PARA_DESISTIR) return { gesto: { ...gesto, fase: 'aberta', ponto, sobre: 'mao' }, efeitos: [{ tipo: 'desistiu' }] };
    // A vez passou com a carta no ar (a mesa parou, alguém pediu truco): ela volta.
    if (!medidas.podeJogar) return { gesto: { ...gesto, fase: 'aberta', ponto, sobre: 'mao', recusou: true }, efeitos: [{ tipo: 'recusou' }] };
    return { gesto: { ...gesto, ponto, sobre: alvoDoDedo(medidas, evento.x, evento.y) }, efeitos };
  }
  const mira = cartaNaMira(gesto.leque, evento.x);
  if (mira !== gesto.mira) efeitos.push({ tipo: 'mirou', indice: mira });
  let recusou = gesto.recusou && subiu > DESCER_PARA_DESISTIR;
  if (subiu > SUBIR_PARA_LEVAR) {
    if (medidas.podeJogar) {
      efeitos.push({ tipo: 'levou', indice: mira });
      return { gesto: { ...gesto, fase: 'levando', ponto, mira, sobre: alvoDoDedo(medidas, evento.x, evento.y), recusou: false }, efeitos };
    }
    if (!recusou) efeitos.push({ tipo: 'recusou' });
    recusou = true;
  }
  return { gesto: { ...gesto, ponto, mira, recusou }, efeitos };
}
