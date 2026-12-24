/**
 * A mesa limpa vira folheto (design, seção 7): o papel desce, os carimbos caem na ordem do jogo, acelerando, e o
 * último bate grande. Uns 2,4 s, e um toque pula.
 */
import { som } from '../som';
import { RAIOS } from './peca';

/** Quando o papel acaba de descer, e quanto levam todos os carimbos menos o último (ms). */
const INICIO = 430;
const CARIMBOS = 1270;
/** A batida grande. */
const FINAL = 2060;
/** Tempo e botões, depois dela. */
const RESTO = 2280;

/** O instante em que cada carimbo encosta no papel (ms), menos o último, que é o FINAL. */
export function batidas(n: number): number[] {
  return Array.from({ length: n }, (_, k) => {
    const u = n > 1 ? k / (n - 1) : 1;
    return INICIO + CARIMBOS * (0.3 * u + 0.7 * (1 - (1 - u) ** 2));
  });
}

/** `papel` é o .mj-folheto; `resto`, o que só aparece no fim. Devolve como pular e como desistir sem som. */
export function comemorar(papel: HTMLElement, resto: Iterable<HTMLElement>, aoAcabar: () => void): { pular(): void; desistir(): void } {
  const carimbos = [...papel.querySelectorAll<HTMLElement>('.mj-carimbo')];
  const ultimo = carimbos.length - 1;
  const instantes = batidas(ultimo);

  const desce = papel.animate(
    [
      { transform: 'translateY(-118%) rotate(-3deg)', easing: 'cubic-bezier(.2,.75,.3,1)' },
      { transform: 'translateY(6px) rotate(.5deg)', offset: 0.8, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    { duration: 420, fill: 'backwards' },
  );
  const animacoes = [desce];
  carimbos.forEach((carimbo, k) => {
    const [bate, dura, de] = k < ultimo ? [instantes[k], 130, 2] : [FINAL, 210, 1.75];
    animacoes.push(
      carimbo.animate(
        [
          { transform: `translateY(-10px) scale(${de})`, opacity: 0, easing: 'cubic-bezier(.55,0,.9,.5)' },
          { transform: `translateY(-3px) scale(${1 + (de - 1) * 0.55})`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.6,.1,1,1)' },
          { transform: 'scale(.93)', opacity: 1, offset: 0.8, easing: 'ease-out' },
          { transform: 'none', opacity: 1 },
        ],
        // A batida é aos 80% da animação; daí em diante ele só assenta.
        { duration: dura / 0.8, delay: bate - dura, fill: 'backwards' },
      ),
    );
  });

  // O tremor do papel e os raios, no instante da batida grande.
  const golpe = document.createElement('i');
  golpe.className = 'mj-golpe mj-grande';
  golpe.innerHTML = RAIOS;
  papel.insertBefore(golpe, carimbos[ultimo]);
  animacoes.push(
    papel.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(4px) rotate(.7deg) scale(.985)', offset: 0.18 },
        { transform: 'translateY(-2px) rotate(-.55deg)', offset: 0.42 },
        { transform: 'translateY(1px) rotate(.3deg)', offset: 0.68 },
        { transform: 'none' },
      ],
      { duration: 300, delay: FINAL },
    ),
    golpe.animate(
      [
        { transform: 'scale(.75)', opacity: 0.9, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: 'scale(1.3)', opacity: 0 },
      ],
      { duration: 340, delay: FINAL },
    ),
  );
  for (const parte of resto) {
    animacoes.push(
      parte.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 220, delay: RESTO, fill: 'backwards', easing: 'ease-out' },
      ),
    );
  }

  let tocando = false;
  let acabou = false;
  const acabar = () => {
    acabou = true;
    golpe.remove();
  };
  // O som espera o primeiro quadro: num celular lento, montar o papel demora, e a batida sairia antes da imagem.
  desce.ready.then(
    () => {
      if (acabou) return;
      tocando = true;
      som.folheto(instantes, FINAL);
    },
    () => undefined,
  );
  Promise.all(animacoes.map((a) => a.finished)).then(
    () => {
      if (acabou) return;
      acabar();
      aoAcabar();
    },
    () => undefined,
  );

  return {
    pular() {
      if (acabou) return;
      acabar();
      if (tocando) som.pular();
      else som.folheto([], 0);
      for (const a of animacoes) a.finish();
      aoAcabar();
    },
    desistir() {
      acabar();
      for (const a of animacoes) a.cancel();
    },
  };
}
