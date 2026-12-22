import { describe, expect, it } from 'vitest';
import {
  ACIMA_DO_DEDO,
  BORDA_DO_GESTO,
  ERGUE_DA_MIRA,
  FECHADA,
  FOLGA_DO_DEDO,
  PASSO_DO_LEQUE,
  alturaAberta,
  alvoDoDedo,
  avancar,
  cartaLevada,
  cartaNaMira,
  escalaDoLeque,
  larguraDaCartaNaMao,
  lequeAberto,
  type EfeitoDoGesto,
  type EventoDoGesto,
  type Gesto,
  type GestoAberto,
  type Medidas,
} from './gestoDaMao';

/**
 * O gesto da mão (design [7]), com eventos de ponteiro simulados, numa tela de 360 × 780: o palco
 * (o tampo) vai de 6 a 354; a mesa acaba em 504 (a linha da vez); as cartas da mesa acabam em 408;
 * a mão vai de 532 a 702; 3 cartas de 104 px fechadas no meio da mão.
 */
const MEDIDAS: Medidas = {
  tela: 360,
  esquerda: 6,
  direita: 354,
  fimDaMesa: 504,
  teto: 408,
  tetoSemEspaco: 532,
  cabe: true,
  larguraDaCarta: 104,
  escala: 1.1,
  fechadas: [
    { x: 117, y: 617 },
    { x: 180, y: 617 },
    { x: 243, y: 617 },
  ],
  coberta: { x: 262, y: 330, largura: 86, altura: 72 },
  podeJogar: true,
};

/** Roda uma sequência de eventos a partir da mão fechada; devolve o gesto final e todos os efeitos. */
function rodar(eventos: EventoDoGesto[], medidas: Medidas = MEDIDAS, inicio: Gesto = FECHADA): { gesto: Gesto; efeitos: EfeitoDoGesto[] } {
  let gesto = inicio;
  const efeitos: EfeitoDoGesto[] = [];
  for (const evento of eventos) {
    const passo = avancar(gesto, evento, medidas);
    gesto = passo.gesto;
    efeitos.push(...passo.efeitos);
  }
  return { gesto, efeitos };
}

const apertar = (x: number, y: number, dedo = 1, primario = true): EventoDoGesto => ({ tipo: 'apertar', dedo, x, y, primario });
const mover = (x: number, y: number, dedo = 1): EventoDoGesto => ({ tipo: 'mover', dedo, x, y });
const soltar = (x: number, y: number, dedo = 1): EventoDoGesto => ({ tipo: 'soltar', dedo, x, y });

function aberto(gesto: Gesto): GestoAberto {
  if (gesto.fase === 'fechada') throw new Error('a mão devia estar aberta');
  return gesto;
}

describe('segurar para ver', () => {
  it('encostar abre o leque; soltar na mão fecha sem jogar nada', () => {
    const { gesto, efeitos } = rodar([apertar(180, 620)]);
    expect(gesto.fase).toBe('aberta');
    expect(efeitos).toEqual([{ tipo: 'abriu' }]);
    const fim = rodar([apertar(180, 620), mover(190, 630), soltar(190, 630)]);
    expect(fim.gesto).toEqual(FECHADA);
    expect(fim.efeitos).toEqual([{ tipo: 'abriu' }, { tipo: 'fechou' }]);
  });

  it('toque começando a menos de 28 px da borda é ignorado (o "voltar" do sistema)', () => {
    for (const x of [0, 10, BORDA_DO_GESTO - 1, 360 - BORDA_DO_GESTO + 1, 359]) {
      const { gesto, efeitos } = rodar([apertar(x, 620), mover(180, 620), soltar(180, 620)]);
      expect(gesto).toEqual(FECHADA);
      expect(efeitos).toEqual([]);
    }
    expect(rodar([apertar(BORDA_DO_GESTO, 620)]).gesto.fase).toBe('aberta');
    expect(rodar([apertar(360 - BORDA_DO_GESTO, 620)]).gesto.fase).toBe('aberta');
  });

  it('só o primeiro dedo conta: o segundo não abre outra mão, não mexe nem fecha', () => {
    const { gesto, efeitos } = rodar([apertar(180, 620, 1), apertar(250, 600, 2), mover(90, 520, 2), soltar(90, 400, 2)]);
    expect(aberto(gesto).dedo).toBe(1);
    expect(aberto(gesto).ponto).toEqual({ x: 180, y: 620 });
    expect(efeitos).toEqual([{ tipo: 'abriu' }]);
    // Um dedo que não é o primário (ou o botão direito do mouse) não abre.
    expect(rodar([apertar(180, 620, 3, false)]).gesto).toEqual(FECHADA);
    // Fechada, mover e soltar não fazem nada.
    expect(rodar([mover(180, 620), soltar(180, 620)]).efeitos).toEqual([]);
  });

  it('sem cartas na mão, segurar não abre', () => {
    expect(rodar([apertar(180, 620)], { ...MEDIDAS, fechadas: [] }).gesto).toEqual(FECHADA);
  });

  it('cancelar (o sistema tirou o dedo) fecha sem jogar, mesmo levando a carta', () => {
    const { gesto, efeitos } = rodar([apertar(180, 620), mover(180, 450), { tipo: 'cancelar' }]);
    expect(gesto).toEqual(FECHADA);
    expect(efeitos).toEqual([{ tipo: 'abriu' }, { tipo: 'levou', indice: 1 }, { tipo: 'fechou' }]);
    expect(rodar([{ tipo: 'cancelar' }]).efeitos).toEqual([]);
  });
});

describe('o leque aberto', () => {
  it('a carta fechada: 84 px em 320, 104 em 360, entre 84 e 124', () => {
    expect(larguraDaCartaNaMao(320)).toBe(84);
    expect(larguraDaCartaNaMao(360)).toBe(104);
    expect(larguraDaCartaNaMao(280)).toBe(84);
    expect(larguraDaCartaNaMao(400)).toBe(124);
    expect(larguraDaCartaNaMao(1200)).toBe(124);
  });

  it('cresce 1,1× até 360 px e 1,2× acima', () => {
    expect(escalaDoLeque(320)).toBe(1.1);
    expect(escalaDoLeque(360)).toBe(1.1);
    expect(escalaDoLeque(361)).toBe(1.2);
  });

  it('sobreposto com passo de 0,62×, centrado no dedo, acima dele, com o giro do meio para fora', () => {
    const leque = lequeAberto(MEDIDAS, 180, 640);
    const largura = 104 * 1.1;
    expect(leque.map((c) => c.x)).toEqual([180 - PASSO_DO_LEQUE * largura, 180, 180 + PASSO_DO_LEQUE * largura]);
    expect(leque.map((c) => c.giro)).toEqual([-2, 0, 2]);
    const altura = alturaAberta(104, 1.1);
    expect(leque[0]!.y).toBeCloseTo(640 - FOLGA_DO_DEDO - altura / 2);
  });

  it('preso às bordas do palco (o dedo na beirada não joga cartas para fora)', () => {
    const largura = 104 * 1.1;
    const esquerda = lequeAberto(MEDIDAS, 40, 640);
    expect(esquerda[0]!.x - largura / 2).toBeCloseTo(6 + 8);
    const direita = lequeAberto(MEDIDAS, 330, 640);
    expect(direita[2]!.x + largura / 2).toBeCloseTo(354 - 8);
    // Palco estreito demais para o leque: fica no meio dele.
    const estreito = lequeAberto({ ...MEDIDAS, esquerda: 100, direita: 200 }, 120, 640);
    expect(estreito[1]!.x).toBe(150);
  });

  it('nunca acima do teto (a borda de baixo das cartas da mesa), com a carta da mira erguida', () => {
    const altura = alturaAberta(104, 1.1);
    const alto = lequeAberto(MEDIDAS, 180, 540);
    expect(alto[1]!.y - altura / 2 - ERGUE_DA_MIRA).toBeCloseTo(MEDIDAS.teto);
    // Sem espaço (320 × 600), o teto é o alto da mão e o leque desce sobre o polegar.
    const apertado = lequeAberto({ ...MEDIDAS, cabe: false }, 180, 640);
    expect(apertado[1]!.y - altura / 2 - ERGUE_DA_MIRA).toBeCloseTo(MEDIDAS.tetoSemEspaco);
  });

  it('uma carta só fica no dedo, sem giro', () => {
    const leque = lequeAberto({ ...MEDIDAS, fechadas: [{ x: 180, y: 617 }] }, 200, 640);
    expect(leque).toHaveLength(1);
    expect(leque[0]!.x).toBe(200);
    expect(leque[0]!.giro).toBe(0);
  });
});

describe('escolher deslizando', () => {
  it('a carta mais perto do dedo fica na mira; cada troca é um "tic"', () => {
    const leque = lequeAberto(MEDIDAS, 180, 640);
    expect(cartaNaMira(leque, 180)).toBe(1);
    expect(cartaNaMira(leque, 0)).toBe(0);
    expect(cartaNaMira(leque, 400)).toBe(2);
    const { gesto, efeitos } = rodar([apertar(180, 640), mover(150, 640), mover(100, 640), mover(105, 642), mover(260, 640)]);
    expect(aberto(gesto).mira).toBe(2);
    expect(efeitos).toEqual([{ tipo: 'abriu' }, { tipo: 'mirou', indice: 0 }, { tipo: 'mirou', indice: 2 }]);
  });

  it('o leque fica onde abriu enquanto o dedo segura', () => {
    const { gesto } = rodar([apertar(180, 640), mover(90, 660)]);
    expect(aberto(gesto).leque).toEqual(lequeAberto(MEDIDAS, 180, 640));
    expect(aberto(gesto).inicio).toEqual({ x: 180, y: 640 });
  });
});

describe('subir para jogar', () => {
  it('subir mais de 48 px leva a carta da mira; ela segue o dedo, um pouco acima dele', () => {
    const { gesto, efeitos } = rodar([apertar(180, 640), mover(100, 640), mover(100, 600), mover(110, 560)]);
    expect(gesto.fase).toBe('levando');
    expect(aberto(gesto).mira).toBe(0);
    expect(efeitos).toEqual([{ tipo: 'abriu' }, { tipo: 'mirou', indice: 0 }, { tipo: 'levou', indice: 0 }]);
    const levada = cartaLevada(aberto(gesto));
    expect(levada.x).toBe(110);
    expect(levada.y).toBeCloseTo(560 - ACIMA_DO_DEDO - alturaAberta(104, 1.1) / 2);
  });

  it('levando, deslizar para os lados não troca a carta', () => {
    const { gesto } = rodar([apertar(180, 640), mover(180, 580), mover(60, 470), mover(320, 470)]);
    expect(aberto(gesto).mira).toBe(1);
  });

  it('subir 48 px ou menos não leva', () => {
    expect(rodar([apertar(180, 640), mover(180, 592)]).gesto.fase).toBe('aberta');
  });

  it('soltar em cima da mesa joga a carta da mira, aberta', () => {
    const { gesto, efeitos } = rodar([apertar(180, 640), mover(180, 560), mover(170, 450), soltar(170, 450)]);
    expect(gesto).toEqual(FECHADA);
    expect(efeitos.slice(-2)).toEqual([{ tipo: 'jogou', indice: 1, coberta: false }, { tipo: 'fechou' }]);
  });

  it('soltar na área "Coberta" joga de costas', () => {
    const { efeitos } = rodar([apertar(180, 640), mover(260, 640), mover(260, 560), mover(300, 360), soltar(300, 360)]);
    expect(efeitos.slice(-2)).toEqual([{ tipo: 'jogou', indice: 2, coberta: true }, { tipo: 'fechou' }]);
  });

  it('sem a área "Coberta" (1ª vaza), soltar ali joga aberta', () => {
    const { efeitos } = rodar([apertar(180, 640), mover(180, 560), mover(300, 360), soltar(300, 360)], { ...MEDIDAS, coberta: null });
    expect(efeitos.slice(-2)).toEqual([{ tipo: 'jogou', indice: 1, coberta: false }, { tipo: 'fechou' }]);
  });

  it('levando, o dedo diz onde está: na mão, em cima da mesa ou na Coberta', () => {
    expect(aberto(rodar([apertar(180, 640), mover(180, 560)]).gesto).sobre).toBe('mao');
    expect(aberto(rodar([apertar(180, 640), mover(180, 560), mover(180, 480)]).gesto).sobre).toBe('mesa');
    expect(aberto(rodar([apertar(180, 640), mover(180, 560), mover(300, 360)]).gesto).sobre).toBe('coberta');
    expect(alvoDoDedo(MEDIDAS, 262, 330)).toBe('coberta');
    expect(alvoDoDedo(MEDIDAS, 348, 402)).toBe('coberta');
    expect(alvoDoDedo(MEDIDAS, 349, 402)).toBe('mesa');
    expect(alvoDoDedo(MEDIDAS, 180, 504)).toBe('mao');
  });

  it('soltar levando, mas ainda em cima da mão: a carta volta', () => {
    const { efeitos } = rodar([apertar(180, 640), mover(180, 560), soltar(180, 560)]);
    expect(efeitos.slice(-1)).toEqual([{ tipo: 'fechou' }]);
    expect(efeitos.some((e) => e.tipo === 'jogou')).toBe(false);
  });

  it('descer de volta (a menos de 24 px do começo) desiste: a carta volta e a mão segue aberta', () => {
    const { gesto, efeitos } = rodar([apertar(180, 640), mover(180, 560), mover(180, 620)]);
    expect(gesto.fase).toBe('aberta');
    expect(aberto(gesto).sobre).toBe('mao');
    expect(efeitos.slice(-1)).toEqual([{ tipo: 'desistiu' }]);
    // Entre 24 e 48 px acima do começo, levando, ainda leva (não fica trocando por um tremor).
    expect(rodar([apertar(180, 640), mover(180, 560), mover(180, 610)]).gesto.fase).toBe('levando');
    // Desistiu e soltou: nada jogado.
    expect(rodar([apertar(180, 640), mover(180, 560), mover(180, 630), soltar(180, 630)]).efeitos.some((e) => e.tipo === 'jogou')).toBe(false);
  });
});

describe('fora da vez', () => {
  const foraDaVez: Medidas = { ...MEDIDAS, podeJogar: false };

  it('dá para segurar e olhar; subir a carta não leva, avisa uma vez só até descer', () => {
    const { gesto, efeitos } = rodar([apertar(180, 640), mover(180, 560), mover(180, 500), mover(180, 450)], foraDaVez);
    expect(gesto.fase).toBe('aberta');
    expect(efeitos).toEqual([{ tipo: 'abriu' }, { tipo: 'recusou' }]);
    const deNovo = rodar([apertar(180, 640), mover(180, 560), mover(180, 630), mover(180, 560)], foraDaVez);
    expect(deNovo.efeitos.filter((e) => e.tipo === 'recusou')).toHaveLength(2);
  });

  it('soltar em cima da mesa fora da vez não joga', () => {
    const { efeitos } = rodar([apertar(180, 640), mover(180, 560), mover(180, 450), soltar(180, 450)], foraDaVez);
    expect(efeitos.some((e) => e.tipo === 'jogou')).toBe(false);
  });

  it('a vez passou com a carta no ar: ela volta e a linha diz por quê; soltar não joga', () => {
    const levando = rodar([apertar(180, 640), mover(180, 560)]).gesto;
    const { gesto, efeitos } = rodar([mover(180, 450), soltar(180, 450)], foraDaVez, levando);
    expect(efeitos).toEqual([{ tipo: 'recusou' }, { tipo: 'fechou' }]);
    expect(gesto).toEqual(FECHADA);
  });

  it('a vez chegou com a mão aberta: subir agora leva', () => {
    const olhando = rodar([apertar(180, 640)], foraDaVez).gesto;
    expect(rodar([mover(180, 560)], MEDIDAS, olhando).gesto.fase).toBe('levando');
  });
});
