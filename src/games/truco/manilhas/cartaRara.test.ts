import { describe, expect, it } from 'vitest';
import {
  ACOMPANHAR_A_AURA,
  CINTILAS,
  DIAMANTES,
  ESMAECER,
  GRADIENTES,
  MOLDURA,
  NIVEIS,
  PRISMA,
  Y_DA_ESTRELA,
  caixa,
  cantoneira,
  faisca,
  fioInterno,
  losango,
  quadrosDoEmpurrao,
  quadrosDoSalto,
  raios,
  reflexoDoDedo,
  roteiroDaCartaRara as roteiroComDuracao,
  type QuadroDoSalto,
} from './cartaRara';
import { receitaDoPA, type ForcaDaManilha, type TipoDePA } from './roteiro';

const FORCAS: readonly ForcaDaManilha[] = [1, 2, 3, 4];
const TIPOS: readonly TipoDePA[] = ['completo', 'curto'];
const fim = (t: { atraso: number; duracao: number }) => t.atraso + t.duracao;
/** O roteiro com a duração do plano (como o PA chama). */
const roteiroDaCartaRara = (forca: ForcaDaManilha, pa: TipoDePA) => roteiroComDuracao(forca, pa, receitaDoPA('carta-rara', forca, pa).duracao);
/** Um sorteio repetível: devolve os valores da lista, em roda. */
const sorteio = (valores: readonly number[]) => {
  let i = 0;
  return () => valores[i++ % valores.length]!;
};

describe('os 4 níveis de raridade', () => {
  it('bronze, prata, ouro e lendária, da pica-fumo ao zap', () => {
    expect(FORCAS.map((f) => NIVEIS[f].metal)).toEqual(['bronze', 'prata', 'ouro', 'lendária']);
  });

  it('a escada é óbvia: cada degrau salta mais alto, cresce mais e empurra mais', () => {
    const alturas = FORCAS.map((f) => Math.min(...NIVEIS[f].salto.map((q) => q[2])));
    const escalas = FORCAS.map((f) => Math.max(...NIVEIS[f].salto.map((q) => q[3])));
    const empurroes = FORCAS.map((f) => NIVEIS[f].empurra);
    for (let i = 1; i < 4; i++) {
      expect(alturas[i]).toBeLessThan(alturas[i - 1]!);
      expect(escalas[i]).toBeGreaterThan(escalas[i - 1]!);
      expect(empurroes[i]).toBeGreaterThan(empurroes[i - 1]!);
    }
    expect(empurroes[0]).toBe(0); // a pica-fumo só dá um pulinho
    // No curto também, mais baixo que no completo.
    for (const f of FORCAS) expect(Math.min(...NIVEIS[f].saltoCurto.map((q) => q[2]))).toBeGreaterThan(Math.min(...NIVEIS[f].salto.map((q) => q[2])));
  });

  it('todo salto começa e termina em repouso, com o tempo em ordem; o alto vem antes do pouso', () => {
    const repouso = (q: QuadroDoSalto) => q.slice(1);
    for (const f of FORCAS) {
      for (const lista of [NIVEIS[f].salto, NIVEIS[f].saltoCurto]) {
        expect(lista[0]![0]).toBe(0);
        expect(lista.at(-1)![0]).toBe(1);
        expect(repouso(lista[0]!)).toEqual([0, 0, 1, 0]);
        expect(repouso(lista.at(-1)!)).toEqual([0, 0, 1, 0]);
        for (let i = 1; i < lista.length; i++) expect(lista[i]![0]).toBeGreaterThan(lista[i - 1]![0]);
      }
      expect(NIVEIS[f].pico).toBeLessThan(NIVEIS[f].pouso);
      // O alto do salto é mesmo o ponto mais alto.
      const alto = NIVEIS[f].salto.find((q) => q[0] === NIVEIS[f].pico);
      expect(alto?.[2]).toBe(Math.min(...NIVEIS[f].salto.map((q) => q[2])));
    }
  });

  it('só o zap treme antes de saltar (vai e volta de lado, sem subir)', () => {
    for (const f of FORCAS) {
      const deLado = NIVEIS[f].salto.filter((q) => q[1] !== 0 && q[0] < NIVEIS[f].pico);
      expect(deLado.length > 0, `força ${f}`).toBe(f === 4);
    }
  });
});

describe('os quadros do salto', () => {
  it('na escala da carta: px de uma carta de 104 vezes k', () => {
    const quadros = quadrosDoSalto(4, 'completo', 0.5);
    expect(quadros).toHaveLength(NIVEIS[4].salto.length);
    expect(quadros[1]!.transform).toBe('translate(-1.0px, 1.0px) scale(0.97) rotate(-1.5deg)');
    expect(quadros[6]!.transform).toBe('translate(0.0px, -43.0px) scale(1.42) rotate(8deg)');
    expect(quadros.map((q) => q.offset)).toEqual(NIVEIS[4].salto.map((q) => q[0]));
  });

  it('subindo sai rápido e freia; descendo acelera; de lado é suave; o último quadro não tem curva', () => {
    const quadros = quadrosDoSalto(4, 'completo', 1);
    expect(quadros[0]!.easing).toBe('cubic-bezier(.55,0,.85,.45)'); // agacha (y 0 → 2)
    expect(quadros[2]!.easing).toBe('ease-in-out'); // treme de lado (y 3 → 3)
    expect(quadros[5]!.easing).toBe('cubic-bezier(.2,.9,.3,1)'); // dispara (y 4 → −86)
    expect(quadros[9]!.easing).toBe('cubic-bezier(.55,0,.85,.45)'); // cai na mesa (y −80 → 8)
    expect(quadros.at(-1)!.easing).toBe('linear');
  });

  it('o curto é o salto curto do nível', () => {
    for (const f of FORCAS) {
      expect(quadrosDoSalto(f, 'curto', 1).map((q) => q.offset)).toEqual(NIVEIS[f].saltoCurto.map((q) => q[0]));
    }
  });
});

describe('as vizinhas abrem espaço', () => {
  it('vão para o lado da carta, voltam e quicam um pouco para dentro no pouso', () => {
    const k = 84 / 104;
    for (const f of [2, 3, 4] as const) {
      const n = NIVEIS[f];
      for (const lado of [-1, 1] as const) {
        const quadros = quadrosDoEmpurrao(f, lado, k);
        expect(quadros[0]!.transform).toBe('none');
        expect(quadros.at(-1)!.transform).toBe('none');
        expect(quadros[1]).toMatchObject({ offset: n.pico, transform: `translateX(${(lado * n.empurra * k).toFixed(1)}px) rotate(${lado * 3}deg)` });
        expect(quadros[2]!.offset).toBe(Math.max(n.pico + 0.05, n.pouso - 0.12));
        expect(quadros[3]!.transform).toBe(`translateX(${(-lado * 2 * k).toFixed(1)}px)`);
        for (let i = 1; i < quadros.length; i++) expect(quadros[i]!.offset).toBeGreaterThan(quadros[i - 1]!.offset);
      }
    }
  });
});

describe('o roteiro do PA', () => {
  it('a duração é a do roteiro de manilhas; o alto vem antes do pouso', () => {
    for (const f of FORCAS) {
      for (const pa of TIPOS) {
        const r = roteiroDaCartaRara(f, pa);
        expect(r.duracao).toBe(receitaDoPA('carta-rara', f, pa).duracao);
        expect(r.alto).toBeGreaterThan(0);
        expect(r.pouso).toBeGreaterThan(r.alto);
        expect(r.baixa).toBeGreaterThanOrEqual(r.pouso);
        expect(r.baixa).toBeLessThan(r.duracao);
      }
    }
  });

  it('igual ao protótipo aprovado (zap completo, carta-rara.tsx)', () => {
    const r = roteiroDaCartaRara(4, 'completo');
    expect([r.alto, r.pouso, r.baixa]).toEqual([392, 812, 1148]);
    expect(r.clarao).toEqual({ atraso: 332, duracao: 600, brilho: 1, escala: 1.2 + 0.48 });
    expect(r.aneis.map((a) => [a.atraso, a.duracao])).toEqual([
      [352, 700],
      [472, 700],
    ]);
    expect(r.raios).toEqual({ atraso: 312, duracao: 800, giro: 45 });
    expect(r.estrelas.map((e) => e.atraso)).toEqual([462, 577, 692, 807]);
    expect(r.reflexo).toEqual({ tipo: 'prisma', atraso: 332, duracao: 640 });
    expect(r.batida).toEqual({ tremor: { atraso: 812, duracao: 320 }, onda: { atraso: 802, duracao: 700 } });
    expect(r.aura).toEqual({ atraso: 772, duracao: 720, estoura: true });
    expect(r.faiscas).toEqual({ alto: 362, batida: 812 });
    expect(r.veu).toEqual({ atraso: 0, duracao: 1600, alvo: 0.55, escuro: [0.28, 0.58] });
  });

  it('nada começa antes do PA; a moldura e os brilhos acabam dentro dele, o resto logo depois', () => {
    for (const f of FORCAS) {
      for (const pa of TIPOS) {
        const r = roteiroDaCartaRara(f, pa);
        const lampejo = [r.clarao, ...r.aneis, ...(r.raios ? [r.raios] : [])];
        for (const t of [...lampejo, r.moldura, ...r.estrelas, r.reflexo, r.aura]) expect(t.atraso, `força ${f} ${pa}`).toBeGreaterThanOrEqual(0);
        for (const t of [r.moldura, ...r.estrelas]) expect(fim(t), `força ${f} ${pa}`).toBeLessThanOrEqual(r.duracao);
        // O lampejo, a aura e a onda do zap somem (ou assentam) até 0,23 s depois; o véu volta em 0,2 s.
        // Nenhum deles é elemento de laço calmo: podem passar do PA sem tirar laço do compositor.
        for (const t of [...lampejo, r.aura, ...(r.batida ? [r.batida.onda, r.batida.tremor] : [])]) expect(fim(t), `força ${f} ${pa}`).toBeLessThanOrEqual(r.duracao + 230);
        if (r.veu) expect(fim(r.veu)).toBe(r.duracao + 200);
      }
    }
  });

  it('o reflexo do PA acaba antes de o laço calmo começar (senão o laço sai do compositor)', () => {
    for (const f of FORCAS) for (const pa of TIPOS) expect(fim(roteiroDaCartaRara(f, pa).reflexo)).toBeLessThanOrEqual(roteiroDaCartaRara(f, pa).duracao);
    // A pica-fumo curta é o caso apertado: 300 ms de PA, o relâmpago só cabe encurtado.
    const pica = roteiroDaCartaRara(1, 'curto');
    expect(pica.reflexo).toEqual({ tipo: 'relampago', atraso: 105, duracao: 195 });
  });

  it('no zap passa o prisma; nas outras, o relâmpago branco', () => {
    for (const pa of TIPOS) {
      expect(FORCAS.map((f) => roteiroDaCartaRara(f, pa).reflexo.tipo)).toEqual(['relampago', 'relampago', 'relampago', 'prisma']);
    }
    expect(roteiroDaCartaRara(4, 'curto').reflexo).toEqual({ tipo: 'prisma', atraso: 170, duracao: 420 });
  });

  it('o completo é a cena inteira; o curto só lembra (sem empurrão, véu, batida nem segundo anel)', () => {
    for (const f of FORCAS) {
      const curto = roteiroDaCartaRara(f, 'curto');
      expect(curto.empurrao).toBe(false);
      expect(curto.veu).toBeNull();
      expect(curto.batida).toBeNull();
      expect(curto.aneis).toHaveLength(1);
      expect(curto.aura.estoura).toBe(false);
      expect(curto.moldura.de).toBeLessThan(roteiroDaCartaRara(f, 'completo').moldura.de);
    }
    expect(FORCAS.map((f) => roteiroDaCartaRara(f, 'completo').empurrao)).toEqual([false, true, true, true]);
    expect(FORCAS.map((f) => roteiroDaCartaRara(f, 'completo').aneis.length)).toEqual([1, 1, 2, 2]);
  });

  it('só o copas e o zap completos escurecem a mesa, o zap mais', () => {
    expect(roteiroDaCartaRara(1, 'completo').veu).toBeNull();
    expect(roteiroDaCartaRara(2, 'completo').veu).toBeNull();
    const copas = roteiroDaCartaRara(3, 'completo').veu!;
    const zap = roteiroDaCartaRara(4, 'completo').veu!;
    expect(zap.alvo).toBeGreaterThan(copas.alvo);
    expect(copas.escuro).toEqual([NIVEIS[3].pico, NIVEIS[3].pouso]);
  });

  it('só o zap completo bate na mesa; a coroa de raios estoura na batida', () => {
    for (const f of FORCAS) for (const pa of TIPOS) expect(roteiroDaCartaRara(f, pa).batida !== null).toBe(f === 4 && pa === 'completo');
    const zap = roteiroDaCartaRara(4, 'completo');
    expect(zap.batida!.tremor.atraso).toBe(zap.pouso);
    expect(zap.aura.atraso).toBe(zap.pouso - 40);
    expect(zap.faiscas.batida).toBe(zap.pouso);
  });

  it('a aura acende depois do alto (o copas um pouco mais tarde, o zap na batida)', () => {
    const completos = FORCAS.map((f) => roteiroDaCartaRara(f, 'completo'));
    expect(completos.map((r) => r.aura.atraso - r.alto)).toEqual([60, 60, 180, completos[3]!.pouso - 40 - completos[3]!.alto]);
    for (const f of FORCAS) {
      const r = roteiroDaCartaRara(f, 'curto');
      expect(r.aura).toEqual({ atraso: r.alto, duracao: 260, estoura: false });
    }
    expect(roteiroDaCartaRara(2, 'completo').aura.duracao).toBe(520);
  });

  it('o lampejo cresce com a força; raios só no copas e no zap', () => {
    const completos = FORCAS.map((f) => roteiroDaCartaRara(f, 'completo'));
    for (let i = 1; i < 4; i++) {
      expect(completos[i]!.clarao.escala).toBeGreaterThan(completos[i - 1]!.clarao.escala);
      expect(completos[i]!.clarao.duracao).toBeGreaterThan(completos[i - 1]!.clarao.duracao);
      expect(completos[i]!.aneis[0]!.escala).toBeGreaterThan(completos[i - 1]!.aneis[0]!.escala);
    }
    expect(completos.map((r) => r.clarao.brilho)).toEqual([0.75, 1, 1, 1]);
    expect(completos.map((r) => r.raios?.giro ?? null)).toEqual([null, null, 25, 45]);
    expect(roteiroDaCartaRara(3, 'curto').raios).toEqual({ atraso: 81, duracao: 420, giro: 25 });
  });

  it('um brilho por ponto de força, um depois do outro (no zap, mais espaçados)', () => {
    for (const f of FORCAS) {
      for (const pa of TIPOS) {
        const { estrelas, alto } = roteiroDaCartaRara(f, pa);
        expect(estrelas).toHaveLength(f);
        expect(estrelas[0]!.atraso).toBe(pa === 'curto' ? alto : alto + 70);
        const passo = pa === 'curto' ? 45 : f === 4 ? 115 : 95;
        estrelas.forEach((e, i) => expect(e.atraso - estrelas[0]!.atraso).toBe(i * passo));
      }
    }
  });

  it('movimento reduzido: só esmaece (de 0,1 a 0,32 s cada coisa; os brilhos um depois do outro)', () => {
    for (const t of [ESMAECER.moldura, ESMAECER.estrela, ESMAECER.aura]) {
      expect(t.duracao).toBeGreaterThanOrEqual(100);
      expect(t.duracao).toBeLessThanOrEqual(320);
    }
    expect(ESMAECER.estrela.passo).toBeLessThan(ESMAECER.estrela.duracao);
    expect(ESMAECER.viva).toBeGreaterThan(ESMAECER.aura.duracao);
    // A aura atrás da mão é reposta depois que a mão termina de abrir (120 ms) e quando o dedo para.
    expect(ACOMPANHAR_A_AURA.abrir).toBeGreaterThan(120);
    expect(ACOMPANHAR_A_AURA.dedo).toBeGreaterThanOrEqual(170);
  });
});

describe('as faíscas', () => {
  it('formas em rodízio e cores da paleta do nível', () => {
    const sorte = sorteio([0.5]);
    expect([0, 1, 2, 3].map((i) => faisca(4, 'alto', i, 1, sorte).forma)).toEqual(['brilhante', 'brilhante', 'estrela', 'brilhante']);
    expect([0, 1, 2].map((i) => faisca(1, 'alto', i, 1, sorte).forma)).toEqual(['ponto', 'ponto', 'estrela']);
    for (const f of FORCAS) {
      for (const v of [0, 0.3, 0.99]) expect(NIVEIS[f].cores).toContain(faisca(f, 'alto', 0, 1, sorteio([v])).cor);
    }
  });

  it('no alto, sobem em leque (no copas e no zap, mais abertas); na batida, espirram rente à mesa', () => {
    for (const f of FORCAS) {
      for (const v of [0, 0.25, 0.5, 0.75, 0.999]) {
        const alto = faisca(f, 'alto', 0, 1, sorteio([v]));
        const dist = Math.hypot(alto.dx, alto.dy);
        const abertura = f >= 3 ? 115 : 85;
        expect(alto.dy / dist).toBeLessThanOrEqual(Math.sin(((abertura - 90) * Math.PI) / 180) + 1e-9);
        expect(alto.queda).toBeGreaterThanOrEqual(14);
        expect(dist).toBeGreaterThanOrEqual(34 + 14 * f - 1e-9);
      }
    }
    // Na batida: para os dois lados, no máximo 30° acima da mesa, e sobem no fim (queda negativa).
    const esquerda = faisca(4, 'batida', 0, 1, sorteio([0.2, 0.2, 0.2, 0.9]));
    const direita = faisca(4, 'batida', 0, 1, sorteio([0.2, 0.2, 0.7, 0.9]));
    expect(esquerda.dx).toBeLessThan(0);
    expect(direita.dx).toBeGreaterThan(0);
    for (const b of [esquerda, direita]) {
      expect(Math.abs(b.dy) / Math.hypot(b.dx, b.dy)).toBeLessThanOrEqual(0.5 + 1e-9);
      expect(b.queda).toBeLessThan(0);
    }
  });

  it('tamanho, duração e atraso: o brilhante do zap é o maior; a carta pequena não encolhe demais', () => {
    const meio = sorteio([0.5]);
    const brilhante = faisca(4, 'alto', 0, 1, meio);
    const estrela = faisca(4, 'alto', 2, 1, meio);
    expect(brilhante.tamanho).toBeGreaterThan(estrela.tamanho);
    expect(faisca(2, 'alto', 0, 0.5, meio).tamanho).toBeCloseTo(faisca(2, 'alto', 0, 0.75, meio).tamanho);
    for (const f of FORCAS) {
      const p = faisca(f, 'alto', 0, 1, meio);
      expect(p.duracao).toBeGreaterThanOrEqual(620);
      expect(p.duracao).toBeLessThanOrEqual(1000 + f * 50);
      expect(p.atraso).toBeGreaterThanOrEqual(0);
      expect(p.atraso).toBeLessThan(70);
      expect(Math.abs(p.giro)).toBeLessThanOrEqual(300);
    }
  });
});

describe('o reflexo segue o dedo', () => {
  it('com o dedo no centro da carta, a carta fica reta e o reflexo no meio', () => {
    expect(reflexoDoDedo(100, 200, 100, 200, 104)).toEqual({ inclina: 'rotateY(0.00deg) rotateX(0.00deg)', reflexo: 'translateX(-10.0%) rotate(18deg)' });
  });

  it('acompanha o dedo e para no máximo longe da carta', () => {
    expect(reflexoDoDedo(1000, 1000, 100, 200, 104)).toEqual({ inclina: 'rotateY(12.00deg) rotateX(-8.00deg)', reflexo: 'translateX(70.0%) rotate(18deg)' });
    expect(reflexoDoDedo(-1000, -1000, 100, 200, 104)).toEqual({ inclina: 'rotateY(-12.00deg) rotateX(8.00deg)', reflexo: 'translateX(-90.0%) rotate(18deg)' });
    const meio = reflexoDoDedo(100 + 104 * 0.65, 200, 100, 200, 104);
    expect(meio.inclina).toBe('rotateY(6.00deg) rotateX(0.00deg)');
    expect(meio.reflexo).toBe('translateX(30.0%) rotate(18deg)');
  });
});

describe('os desenhos', () => {
  it('a caixa da carta recuada (e os cantos não somem)', () => {
    expect(caixa(2.1)).toEqual({ x: 2.1, y: 2.1, width: 95.8, height: 135.8, rx: 8 - 2.1 });
    expect(caixa(-4.2)).toMatchObject({ x: -4.2, width: 108.4, rx: 12.2 });
    expect(caixa(7).rx).toBe(1.5);
  });

  it('o fio interno para acima da faixa do apelido (y 118)', () => {
    expect(fioInterno(5.25)).toBe('M5.25 116V8Q5.25 5.25 8 5.25H92Q94.75 5.25 94.75 8V116');
    expect(fioInterno(6, 100)).toBe('M6 100V8.5Q6 6 8.5 6H91.5Q94 6 94 8.5V100');
  });

  it('losango, cantoneira e raios', () => {
    expect(losango(10, 20, 2)).toBe('M10 18L12 20L10 22L8 20Z');
    const quina = cantoneira(22, -4.4, 1.7);
    expect(quina.startsWith('M-4.4 22V')).toBe(true);
    expect(quina.endsWith('H22V1.7H5.7Q1.7 1.7 1.7 5.7V22Z')).toBe(true);
    // Cada raio é uma fatia do centro até a borda (raio 50), centrada no seu ângulo.
    const ponto = (graus: number) => `${(Math.cos((graus * Math.PI) / 180) * 50).toFixed(2)} ${(Math.sin((graus * Math.PI) / 180) * 50).toFixed(2)}`;
    const doze = raios(12, 0.42);
    expect(doze).toHaveLength(12);
    expect(doze[0]).toBe(`M0 0L${ponto(-6.3)}L${ponto(6.3)}Z`);
    expect(doze[3]).toBe(`M0 0L${ponto(90 - 6.3)}L${ponto(90 + 6.3)}Z`);
    expect(raios(8, 0.13)).toHaveLength(8);
  });

  it('a moldura nunca encosta no índice (x e y a partir de 6) e cresce de degrau em degrau', () => {
    for (const f of FORCAS) {
      const m = MOLDURA[f];
      const tinta = 2.1 + m.fio / 2 + 0.25 + 0.45 / 2;
      expect(tinta).toBeLessThan(6);
      if (m.interno) expect(m.interno.recuo + m.interno.largura / 2).toBeLessThan(6);
      if (m.cantos) expect(m.cantos.dentro).toBeLessThan(6);
    }
    expect(FORCAS.map((f) => MOLDURA[f].fio)).toEqual([3.2, 3.4, 3.6, 3.9]);
    expect(FORCAS.map((f) => [MOLDURA[f].interno !== null, MOLDURA[f].aro !== null, MOLDURA[f].cantos !== null])).toEqual([
      [false, false, false],
      [true, false, false],
      [true, true, true],
      [true, true, true],
    ]);
    expect(MOLDURA[4].aro!.largura).toBeGreaterThan(MOLDURA[3].aro!.largura);
    expect(MOLDURA[4].cantos!.braco).toBeGreaterThan(MOLDURA[3].cantos!.braco);
  });

  it('a coluna de brilhos fica no espaço livre sob o naipe do índice e acima da faixa', () => {
    const raio = (11 / 24) * 12.5; // o brilho de 4 pontas numa caixa de 12,5 de largura
    expect(Y_DA_ESTRELA(0) - raio).toBeGreaterThan(60); // o naipe do índice vai até y 60
    expect(Y_DA_ESTRELA(3) + raio).toBeLessThan(118); // a faixa do apelido começa em y 118
  });

  it('as cintilas ficam longe do índice; as do zap, também longe dos diamantes', () => {
    for (const lista of Object.values(CINTILAS)) {
      for (const c of lista) expect(c.x >= 6 && c.x <= 27 && c.y >= 6 && c.y <= 60).toBe(false);
    }
    for (const c of CINTILAS[4]) for (const [y] of DIAMANTES) expect(Math.hypot(c.x - 50, c.y - y)).toBeGreaterThan(15);
    expect(CINTILAS[2]).toHaveLength(2);
    expect(CINTILAS[3]).toHaveLength(3);
    expect(CINTILAS[4]).toHaveLength(6);
    // Nada pisca acima de 2 Hz: uma nova a cada 0,4 s no máximo, em lugares diferentes.
    const atrasos = CINTILAS[4].map((c) => c.atraso);
    for (let i = 1; i < atrasos.length; i++) expect(atrasos[i]! - atrasos[i - 1]!).toBeGreaterThanOrEqual(0.4 - 1e-9);
  });

  it('o prisma vai e volta sem o rosa encostar no amarelo (o meio dos dois seria laranja)', () => {
    const cores = GRADIENTES.prisma.paradas.map(([, cor]) => cor);
    expect(cores).toHaveLength(PRISMA.length * 2 - 1);
    expect(cores[0]).toBe(cores.at(-1));
    expect(GRADIENTES.prisma.paradas.map(([o]) => o)).toEqual(cores.map((_, i) => i / (cores.length - 1)));
    const rosa = PRISMA[0]!;
    const amarelo = PRISMA.at(-1)!;
    for (let i = 1; i < cores.length; i++) expect(new Set([cores[i - 1], cores[i]])).not.toEqual(new Set([rosa, amarelo]));
  });
});
