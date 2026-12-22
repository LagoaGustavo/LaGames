/**
 * Carta rara, o movimento (a opção da Config; decisão do dono de 21/12/2026, sem fogo no zap). Na
 * abertura, cada manilha:
 *   1. salta para fora do leque (agacha, dispara, paira, assenta; o zap treme antes e bate na mesa);
 *   2. a mais forte empurra as cartas comuns ao lado e, no copas e no zap, escurece a mesa;
 *   3. lampeja atrás da carta (clarão, anéis e, no copas e no zap, raios de rótulo antigo);
 *   4. a moldura de raridade carimba, os brilhos contam 1, 2, 3, 4 e um reflexo cruza a carta (no
 *      zap, o de prisma);
 *   5. o zap bate: a mesa treme, corre uma onda e a coroa de raios estoura atrás;
 *   6. a aura atrás da mão acende e as faíscas voam (no zap, 2/3 no alto e 1/3 na batida).
 * Depois do PA, os laços calmos do CSS ("viva") enquanto o dedo segura, e o reflexo do metal (e
 * uma leve inclinação) segue o dedo. As horas e os quadros vêm de manilhas/cartaRara.ts; as
 * camadas, de CartaRara.tsx; os laços e o estado parado, de carta-rara.css. Só `transform` e
 * `opacity` animam.
 */
import { ACOMPANHAR_A_AURA, ESMAECER, faisca, quadrosDoEmpurrao, quadrosDoSalto, reflexoDoDedo, roteiroDaCartaRara } from '../../manilhas/cartaRara';
import type { PassoDoPA } from '../../manilhas/roteiro';
import type { ContextoDoPA, EstiloDoPA } from './pa';

/** O que vive enquanto a mão está aberta, além da sessão: as auras a reposicionar e o dedo. */
interface Acompanhamento {
  /** Põe cada aura já acesa atrás da sua carta, onde ela estiver agora. */
  auras: (() => void)[];
  ultimoDedo: number;
  esperando: boolean;
}
const acompanhamentos = new WeakMap<ContextoDoPA, Acompanhamento>();

const raizDe = (carta: HTMLElement | null | undefined) => carta?.querySelector<HTMLElement>('.tc-cr') ?? null;

/** Põe a aura (atrás da mão) no centro da carta, do tamanho da carta na tela. */
function posicionarAura(aura: HTMLElement, carta: HTMLElement, fundo: HTMLElement, escala: number): void {
  const rf = fundo.getBoundingClientRect();
  const rc = carta.getBoundingClientRect();
  aura.style.setProperty('--tc-mn-w', `${(carta.offsetWidth * escala).toFixed(1)}px`);
  aura.style.transform = `translate(${(rc.left + rc.width / 2 - rf.left).toFixed(1)}px, ${(rc.top + rc.height / 2 - rf.top).toFixed(1)}px)`;
}

/** Desfaz a inclinação e o reflexo que o dedo moveu. */
function largarDedo(contexto: ContextoDoPA): void {
  for (const passo of contexto.plano) {
    raizDe(contexto.cartas[passo.indice])
      ?.querySelectorAll<HTMLElement>('.tc-cr-inclina, .tc-cr-reflexo-tinta, .tc-cr-reflexo-luz')
      .forEach((el) => {
        el.style.transform = '';
      });
  }
}

export const PA_DA_CARTA_RARA: EstiloDoPA = {
  preparar(contexto) {
    acompanhamentos.set(contexto, { auras: [], ultimoDedo: 0, esperando: false });
    contexto.sessao.aoCancelar(() => largarDedo(contexto));
  },
  tocar,
  dedo(contexto, x, y) {
    for (const passo of contexto.plano) {
      const carta = contexto.cartas[passo.indice];
      const raiz = raizDe(carta);
      if (!carta || !raiz) continue;
      const r = carta.getBoundingClientRect();
      const { inclina, reflexo } = reflexoDoDedo(x, y, r.left + r.width / 2, r.top + r.height / 2, carta.offsetWidth);
      const elInclina = raiz.querySelector<HTMLElement>('.tc-cr-inclina');
      if (elInclina) elInclina.style.transform = inclina;
      raiz.querySelectorAll<HTMLElement>('.tc-cr-reflexo-tinta, .tc-cr-reflexo-luz').forEach((el) => {
        el.style.transform = reflexo;
      });
    }
    // A carta na mira sobe (a mão a move): a aura vai junto agora e de novo quando o dedo parar.
    const acompanha = acompanhamentos.get(contexto);
    if (!acompanha) return;
    acompanha.auras.forEach((reposicionar) => reposicionar());
    acompanha.ultimoDedo = performance.now();
    if (acompanha.esperando) return;
    acompanha.esperando = true;
    const conferir = () => {
      const falta = ACOMPANHAR_A_AURA.dedo - (performance.now() - acompanha.ultimoDedo);
      if (falta > 0) return contexto.sessao.depois(falta, conferir);
      acompanha.esperando = false;
      acompanha.auras.forEach((reposicionar) => reposicionar());
    };
    contexto.sessao.depois(ACOMPANHAR_A_AURA.dedo, conferir);
  },
};

/** A mesa parada (o começo e o fim do tremor da batida). */
const MESA_PARADA = 'translate(0px, 0px)';
/** Um reflexo que cruza a carta na diagonal (o relâmpago branco ou o prisma). */
const cruzar = (de: string, ate: string): Keyframe[] => [{ transform: `translateX(${de}) rotate(20deg)` }, { transform: `translateX(${ate}) rotate(20deg)` }];

function tocar(contexto: ContextoDoPA, passo: PassoDoPA): void {
  const { sessao: s, palco } = contexto;
  const carta = contexto.cartas[passo.indice];
  const vaga = contexto.vagas[passo.indice];
  const raiz = raizDe(carta);
  if (!carta || !vaga || !raiz) return;
  const forca = passo.forca;
  const fundo = palco.fundo ?? null;
  const aura = fundo?.querySelector<HTMLElement>(`.tc-cr-aura[data-forca="${forca}"]`) ?? null;
  const auraDentro = aura?.querySelector<HTMLElement>('.tc-cr-aura-in') ?? null;
  const um = (seletor: string) => raiz.querySelector<HTMLElement>(seletor);
  const todos = (seletor: string) => Array.from(raiz.querySelectorAll<HTMLElement>(seletor));
  /** As animações deste PA (fill `backwards`: fora delas, vale o CSS, que é o estado de repouso). */
  const minhas: Animation[] = [];
  const animar = (el: Element | null | undefined, quadros: Keyframe[], duracao: number, atraso = 0, easing = 'linear', fill: FillMode = 'backwards') => {
    const animacao = s.animar(el, quadros, { duration: duracao, delay: Math.max(0, atraso), easing, fill });
    if (animacao) minhas.push(animacao);
    return animacao;
  };

  s.aoCancelar(() => {
    delete raiz.dataset.fase;
    if (aura) {
      delete aura.dataset.fase;
      delete aura.dataset.reduzido;
      aura.style.removeProperty('transform');
      aura.style.removeProperty('--tc-mn-w');
    }
  });
  raiz.dataset.fase = 'pa';
  if (aura && fundo) {
    const escala = contexto.leque?.escala ?? 1;
    const reposicionar = () => posicionarAura(aura, carta, fundo, escala);
    reposicionar();
    // A mão ainda está abrindo (as cartas sobem e crescem): a posição certa é a do leque aberto.
    s.depois(ACOMPANHAR_A_AURA.abrir, reposicionar);
    acompanhamentos.get(contexto)?.auras.push(reposicionar);
    aura.dataset.fase = 'pa';
  }
  const viva = () => {
    raiz.dataset.fase = 'viva';
    if (aura) aura.dataset.fase = 'viva';
  };

  /* ---------- Movimento reduzido: nada salta nem voa; a moldura, os brilhos e a aura só esmaecem. ---------- */
  if (contexto.reduzido) {
    if (aura) aura.dataset.reduzido = '';
    const acende: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
    animar(um('.tc-cr-moldura'), acende, ESMAECER.moldura.duracao, ESMAECER.moldura.atraso);
    todos('.tc-cr-estrela').forEach((el, i) => animar(el, acende, ESMAECER.estrela.duracao, ESMAECER.estrela.atraso + i * ESMAECER.estrela.passo));
    animar(auraDentro, acende, ESMAECER.aura.duracao, ESMAECER.aura.atraso);
    s.depois(ESMAECER.viva, viva);
    return;
  }

  const r = roteiroDaCartaRara(forca, contexto.pa, passo.duracao);
  const k = carta.offsetWidth / 104;

  /* ---------- 1. O salto, por cima das vizinhas; volta à sua altura no leque quando assentou. ---------- */
  animar(um('.tc-cr-salto'), quadrosDoSalto(forca, contexto.pa, k), r.duracao);
  s.elevar(vaga, 10 + forca);
  s.depois(r.baixa, () => s.baixar(vaga));

  /* ---------- 2. As cartas comuns ao lado abrem espaço e a mesa escurece (só a mais forte). ---------- */
  if (passo.principal && r.empurrao) {
    contexto.cartas.forEach((outra, j) => {
      if (outra && !contexto.plano.some((p) => p.indice === j)) animar(outra, quadrosDoEmpurrao(forca, j < passo.indice ? -1 : 1, k), r.duracao);
    });
  }
  const veu = fundo?.querySelector<HTMLElement>('.tc-cr-veu');
  if (passo.principal && r.veu && veu) {
    const { alvo, escuro } = r.veu;
    animar(veu, [{ opacity: 0 }, { opacity: alvo, offset: escuro[0] }, { opacity: alvo, offset: escuro[1] }, { opacity: 0 }], r.veu.duracao, r.veu.atraso, 'ease-in-out');
  }

  /* ---------- 3. O lampejo atrás da carta. Anéis e onda sem `backwards`: ficariam acesos, parados, até a hora. ---------- */
  animar(
    um('.tc-cr-flash'),
    [{ opacity: 0, transform: 'scale(.3)' }, { opacity: r.clarao.brilho, transform: 'scale(1)', offset: 0.28 }, { opacity: 0, transform: `scale(${r.clarao.escala.toFixed(2)})` }],
    r.clarao.duracao,
    r.clarao.atraso,
    'ease-out',
  );
  todos('.tc-cr-anel').forEach((el, i) => {
    const anel = r.aneis[i];
    if (anel) animar(el, [{ opacity: 0.95, transform: 'scale(.35)' }, { opacity: 0, transform: `scale(${anel.escala.toFixed(2)})` }], anel.duracao, anel.atraso, 'cubic-bezier(.1,.7,.3,1)', 'none');
  });
  if (r.raios) {
    animar(
      um('.tc-cr-raios-pa'),
      [{ opacity: 0, transform: 'scale(.5) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.05) rotate(10deg)', offset: 0.3 }, { opacity: 0, transform: `scale(1.4) rotate(${r.raios.giro}deg)` }],
      r.raios.duracao,
      r.raios.atraso,
      'ease-out',
    );
  }

  /* ---------- 4. A moldura carimba, os brilhos contam 1, 2, 3, 4 e um reflexo cruza a carta. ---------- */
  animar(
    um('.tc-cr-moldura'),
    [{ opacity: 0, transform: `scale(${r.moldura.de})` }, { opacity: 1, transform: 'scale(.97)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }],
    r.moldura.duracao,
    r.moldura.atraso,
    'cubic-bezier(.2,.8,.3,1)',
  );
  todos('.tc-cr-estrela').forEach((el, i) => {
    const estrela = r.estrelas[i];
    if (estrela) {
      animar(
        el,
        [{ opacity: 0, transform: 'scale(0) rotate(-120deg)' }, { opacity: 1, transform: 'scale(1.7) rotate(12deg)', offset: 0.55 }, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
        estrela.duracao,
        estrela.atraso,
        'ease-out',
      );
    }
  });
  // No zap, quem cruza é o reflexo de prisma (com o seu miolo branco), enquanto ele paira no alto.
  const prisma = r.reflexo.tipo === 'prisma';
  const reflexo = um(prisma ? '.tc-cr-prisma' : '.tc-cr-relampago');
  animar(
    reflexo,
    prisma ? cruzar('-170%', '250%') : cruzar('-360%', '680%'),
    r.reflexo.duracao,
    r.reflexo.atraso,
    prisma ? 'cubic-bezier(.35,0,.35,1)' : 'cubic-bezier(.4,0,.2,1)',
  );

  /* ---------- 5. Zap: na batida a mesa treme e corre uma onda. ---------- */
  // Criadas na hora da batida, e não já com `delay`: no Chrome, cancelar (soltar o dedo) uma
  // animação da mesa ainda na espera deixava a mão fechada, que está dentro dela, desenhada uns
  // pixels diferente da de quem não tem manilha, até a próxima animação da mesa.
  const { batida } = r;
  if (batida) {
    s.depois(batida.tremor.atraso, () =>
      animar(
        palco.tremor,
        [{ transform: MESA_PARADA }, { transform: 'translate(-5px, 3px)' }, { transform: 'translate(4px, -3px)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, -1px)' }, { transform: MESA_PARADA }],
        batida.tremor.duracao,
        0,
        'linear',
        'none',
      ),
    );
    s.depois(batida.onda.atraso, () =>
      animar(aura?.querySelector('.tc-cr-onda'), [{ opacity: 0.95, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(2.6)' }], batida.onda.duracao, 0, 'cubic-bezier(.1,.7,.3,1)', 'none'),
    );
  }

  /* ---------- 6. A aura atrás da mão acende e fica (no zap, a coroa de raios nasce pequena, passa do tamanho e assenta). ---------- */
  animar(
    auraDentro,
    r.aura.estoura
      ? [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.14)', offset: 0.42 }, { opacity: 1, transform: 'scale(1)' }]
      : [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }],
    r.aura.duracao,
    r.aura.atraso,
    r.aura.estoura ? 'cubic-bezier(.2,.8,.3,1)' : 'ease-out',
  );

  /* ---------- 7. Faíscas: saem de onde a carta está (já no salto). ---------- */
  const soltar = (quantas: number, onde: 'alto' | 'batida') => {
    const salto = um('.tc-cr-salto');
    if (!salto) return;
    const rc = palco.ceu.getBoundingClientRect();
    const rs = salto.getBoundingClientRect();
    const x = rs.left + rs.width / 2 - rc.left;
    const y = (onde === 'alto' ? rs.top + rs.height * 0.45 : rs.bottom - rs.height * 0.2) - rc.top;
    for (let i = 0; i < quantas; i++) {
      const f = faisca(forca, onde, i, k, Math.random);
      const voo: Keyframe[] = [
        { transform: 'translate(0px, 0px) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: `translate(${(f.dx * 0.72).toFixed(1)}px, ${(f.dy * 0.72).toFixed(1)}px) scale(1) rotate(${(f.giro * 0.6).toFixed(0)}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${f.dx.toFixed(1)}px, ${(f.dy + f.queda).toFixed(1)}px) scale(.15) rotate(${f.giro.toFixed(0)}deg)`, opacity: 0 },
      ];
      // Nasce já visível (pequena, na origem) durante o atraso curto, como no protótipo.
      s.particula(palco.ceu, `tc-cr-p--${f.forma}`, x, y, f.tamanho, f.tamanho, voo, f.duracao, f.atraso, 'cubic-bezier(.12,.7,.3,1)', 'both')?.style.setProperty('--tc-cr-c', f.cor);
    }
  };
  const [noAlto = 0, naBatida = 0] = passo.rajadas;
  if (noAlto > 0) s.depois(r.faiscas.alto, () => soltar(noAlto, 'alto'));
  if (naBatida > 0) s.depois(r.faiscas.batida, () => soltar(naBatida, 'batida'));

  /* ---------- 8. Terminado o PA: os laços calmos do CSS. ---------- */
  // As animações do PA que já terminaram saem dos elementos: o Chrome não manda para o compositor
  // um laço do CSS num elemento que ainda guarda outra animação da mesma propriedade (o relâmpago do
  // PA travava o relâmpago calmo no thread principal, quadro a quadro, enquanto o dedo segurasse).
  // Por isso o laço só começa quando o reflexo do PA terminou DE FATO: com a CPU lenta, as
  // animações começam um quadro longo depois do relógio e ainda podiam estar correndo.
  s.depois(r.duracao + 30, () => {
    const correndo = minhas.filter((a) => a.playState === 'running' && a.effect instanceof KeyframeEffect && a.effect.target === reflexo);
    Promise.all(correndo.map((a) => a.finished)).then(
      () => {
        minhas.forEach((a) => {
          if (a.playState === 'finished') s.largar(a);
        });
        viva();
      },
      () => undefined, // a mão fechou antes: a sessão já desligou tudo
    );
  });
}
