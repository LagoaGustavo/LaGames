import { describe, expect, it } from 'vitest';
import {
  CEDO_MINIMO_MS,
  DURACAO_DO_TOQUE_FIRME_MS,
  FOLGA_DO_ROCAR,
  PARADO,
  avancarToque,
  type EfeitoDoToque,
  type EventoDoToque,
  type ToqueFirme,
} from './toqueFirme';

/**
 * O toque firme dos gritos (design [8]; plano da Fase 5, etapa 7), com eventos simulados: o dedo
 * aperta em (100, 700) no instante 1.000 e o relógio anda em ms.
 */
const T0 = 1_000;

function rodar(eventos: EventoDoToque[], inicio: ToqueFirme = PARADO): { toque: ToqueFirme; efeitos: EfeitoDoToque['tipo'][] } {
  let toque = inicio;
  const efeitos: EfeitoDoToque['tipo'][] = [];
  for (const evento of eventos) {
    const passo = avancarToque(toque, evento);
    toque = passo.toque;
    efeitos.push(...passo.efeitos.map((e) => e.tipo));
  }
  return { toque, efeitos };
}

const apertar = (agora = T0, dedo = 1, x = 100, y = 700, primario = true): EventoDoToque => ({ tipo: 'apertar', dedo, x, y, agora, primario });
const soltar = (agora: number, dedo = 1): EventoDoToque => ({ tipo: 'soltar', dedo, agora });
const tempo = (agora: number): EventoDoToque => ({ tipo: 'tempo', agora });
const mover = (x: number, y: number, dedo = 1): EventoDoToque => ({ tipo: 'mover', dedo, x, y });

describe('o tempo mínimo', () => {
  it('o anel começa a encher ao apertar', () => {
    const { toque, efeitos } = rodar([apertar()]);
    expect(toque).toEqual({ fase: 'segurando', dedo: 1, x: 100, y: 700, desde: T0 });
    expect(efeitos).toEqual(['encher']);
  });

  it('segurando 0,15 s, o grito sai (pelo relógio da tela), uma vez só', () => {
    expect(DURACAO_DO_TOQUE_FIRME_MS).toBe(150);
    const { toque, efeitos } = rodar([apertar(), tempo(T0 + 150), tempo(T0 + 400), soltar(T0 + 420)]);
    expect(toque).toEqual({ fase: 'disparado' });
    expect(efeitos).toEqual(['encher', 'disparou']);
  });

  it('o relógio da tela chegou cedo: não dispara e pede para conferir de novo no que falta (o dedo segue segurando)', () => {
    const segurando = rodar([apertar()]).toque;
    expect(avancarToque(segurando, tempo(T0 + 149.6))).toEqual({ toque: segurando, efeitos: [{ tipo: 'conferir', ms: expect.closeTo(0.4, 5) }] });
    expect(avancarToque(segurando, tempo(T0 + 20))).toEqual({ toque: segurando, efeitos: [{ tipo: 'conferir', ms: 130 }] });
    // Sem soltar o dedo, o grito sai na conferência seguinte.
    expect(rodar([apertar(), tempo(T0 + 149), tempo(T0 + 150)]).efeitos).toEqual(['encher', 'conferir', 'disparou']);
    // Parado ou já disparado, o relógio atrasado não faz nada.
    expect(avancarToque(PARADO, tempo(T0 + 149)).efeitos).toEqual([]);
    expect(avancarToque({ fase: 'disparado' }, tempo(T0 + 149)).efeitos).toEqual([]);
  });

  it('o relógio da tela atrasou: soltar depois dos 0,15 s também vale', () => {
    expect(rodar([apertar(), soltar(T0 + 180)]).efeitos).toEqual(['encher', 'disparou']);
  });

  it('o pointerup e o click do dedo que vêm depois do grito não contam', () => {
    const { efeitos } = rodar([apertar(), tempo(T0 + 150), soltar(T0 + 200), { tipo: 'clique', detalhe: 1 }, { tipo: 'clique', detalhe: 0 }]);
    expect(efeitos).toEqual(['encher', 'disparou']);
  });
});

describe('soltar antes cancela', () => {
  it('soltar com 0,1 s: nada sai, o anel esvazia e a tela lembra do toque firme', () => {
    const { toque, efeitos } = rodar([apertar(), soltar(T0 + 100), tempo(T0 + 150)]);
    expect(toque).toEqual(PARADO);
    expect(efeitos).toEqual(['encher', 'esvaziar', 'cedo']);
  });

  it('o click de dedo (detail 1) depois de soltar cedo não dispara', () => {
    expect(rodar([apertar(), soltar(T0 + 90), { tipo: 'clique', detalhe: 1 }]).efeitos).toEqual(['encher', 'esvaziar', 'cedo']);
  });

  it('soltar junto do apertar (o leitor de tela) não lembra nada; o click dele dispara', () => {
    const { toque, efeitos } = rodar([apertar(), soltar(T0 + CEDO_MINIMO_MS - 1), { tipo: 'clique', detalhe: 0 }]);
    expect(toque).toEqual({ fase: 'disparado' });
    expect(efeitos).toEqual(['encher', 'esvaziar', 'disparou']);
  });

  it('o sistema tirou o dedo (pointercancel): esvazia, sem lembrar', () => {
    expect(rodar([apertar(), { tipo: 'cancelar' }, tempo(T0 + 200)]).efeitos).toEqual(['encher', 'esvaziar']);
  });

  it('depois de cancelar, apertar de novo começa do zero', () => {
    const { efeitos } = rodar([apertar(), soltar(T0 + 60), apertar(T0 + 300), tempo(T0 + 420), tempo(T0 + 450)]);
    // O relógio da 1ª vez (T0 + 420, 120 ms depois do 2º aperto) ainda não vale: confere de novo.
    expect(efeitos).toEqual(['encher', 'esvaziar', 'cedo', 'encher', 'conferir', 'disparou']);
  });
});

describe('roçar não dispara', () => {
  it(`o dedo que anda mais de ${FOLGA_DO_ROCAR} px desiste; o tempo depois não dispara`, () => {
    const { toque, efeitos } = rodar([apertar(), mover(105, 695), mover(100 + FOLGA_DO_ROCAR + 1, 700), tempo(T0 + 200), soltar(T0 + 210)]);
    expect(toque).toEqual(PARADO);
    expect(efeitos).toEqual(['encher', 'esvaziar']);
  });

  it('tremer de leve no lugar (até a folga) continua valendo', () => {
    const { efeitos } = rodar([apertar(), mover(108, 706), mover(100, 700 - FOLGA_DO_ROCAR), tempo(T0 + 150)]);
    expect(efeitos).toEqual(['encher', 'disparou']);
  });

  it('roçar de passagem (aperta, anda e solta rápido) não dispara nem lembra', () => {
    expect(rodar([apertar(), mover(130, 700), soltar(T0 + 80)]).efeitos).toEqual(['encher', 'esvaziar']);
  });
});

describe('um dedo só', () => {
  it('um segundo dedo não reinicia o anel nem solta o primeiro', () => {
    const { efeitos } = rodar([apertar(), apertar(T0 + 50, 2), soltar(T0 + 60, 2), mover(300, 300, 2), tempo(T0 + 150)]);
    expect(efeitos).toEqual(['encher', 'disparou']);
  });

  it('o botão direito do mouse (não primário) não aperta; o que não é apertar não faz nada parado', () => {
    expect(rodar([apertar(T0, 1, 100, 700, false), tempo(T0 + 200), mover(1, 1), soltar(T0 + 300), { tipo: 'cancelar' }]).efeitos).toEqual([]);
  });
});

describe('teclado e leitor de tela disparam na hora', () => {
  it('Enter e Espaço', () => {
    expect(rodar([{ tipo: 'tecla', tecla: 'Enter', repetida: false }]).efeitos).toEqual(['disparou']);
    expect(rodar([{ tipo: 'tecla', tecla: ' ', repetida: false }]).efeitos).toEqual(['disparou']);
  });

  it('a tecla segurada (repetida) e as outras teclas não disparam', () => {
    expect(rodar([{ tipo: 'tecla', tecla: 'Enter', repetida: true }, { tipo: 'tecla', tecla: 'a', repetida: false }]).efeitos).toEqual([]);
  });

  it('click com detail === 0 (teclado, TalkBack) dispara; o de dedo (detail ≥ 1) não', () => {
    expect(rodar([{ tipo: 'clique', detalhe: 0 }]).efeitos).toEqual(['disparou']);
    expect(rodar([{ tipo: 'clique', detalhe: 1 }, { tipo: 'clique', detalhe: 2 }]).efeitos).toEqual([]);
  });

  it('Enter com o dedo segurando dispara na hora; o tempo depois não dispara de novo', () => {
    expect(rodar([apertar(), { tipo: 'tecla', tecla: 'Enter', repetida: false }, tempo(T0 + 150)]).efeitos).toEqual(['encher', 'disparou']);
  });

  it('o Enter e o click que o navegador gera dele: um grito só', () => {
    expect(rodar([{ tipo: 'tecla', tecla: 'Enter', repetida: false }, { tipo: 'clique', detalhe: 0 }]).efeitos).toEqual(['disparou']);
  });
});

describe('reiniciar', () => {
  it('disparado volta a parado e pode gritar de novo', () => {
    const { toque, efeitos } = rodar([{ tipo: 'clique', detalhe: 0 }, { tipo: 'reiniciar' }, apertar(), tempo(T0 + 150)]);
    expect(toque).toEqual({ fase: 'disparado' });
    expect(efeitos).toEqual(['disparou', 'encher', 'disparou']);
  });

  it('segurando, reiniciar esvazia o anel; parado, nada', () => {
    expect(rodar([apertar(), { tipo: 'reiniciar' }]).efeitos).toEqual(['encher', 'esvaziar']);
    expect(rodar([{ tipo: 'reiniciar' }]).efeitos).toEqual([]);
  });
});
