/**
 * "Mostrar a mão sem segurar" (design [18] e 6; plano da Fase 5, etapa 12), puro e testado em Node:
 * a mão fica à vista, de face; **tocar levanta** a carta (com Jogar e, na 2ª e 3ª vazas, Coberta ao
 * lado), **tocar de novo** joga, e **deslizar para cima** joga direto. É a irmã de gestoDaMao.ts (o
 * segurar para ver): a tela (MaoSemSegurar.tsx) repassa os toques e faz o que os efeitos pedem
 * (o "tic", a jogada, o recado); a máquina só decide.
 *
 * ⚠️ Ajuste ao código (plano, seção 8): o Vitest roda só em Node, sem DOM, por isso o modo mora aqui.
 *
 * - **O toque** chega pelo `click` (o dedo, o mouse, o teclado e o clique do leitor de tela, que o
 *   TalkBack manda de uma vez: um caminho só, sem contar duas vezes). O deslizar chega pelos
 *   ponteiros (`apertar` e `soltar`); a tela engole o clique que o navegador ainda manda depois
 *   dele (o efeito `deslizou`).
 * - **Fora da vez** dá para levantar (escolher com calma); jogar não sai: o efeito `recusou` faz a
 *   linha da vez dizer por quê, e a carta fica levantada.
 * - **Coberta** só quando dá (2ª e 3ª vazas, na minha vez): fora disso, o pedido não faz nada.
 * - **A mão mudou** (a jogada saiu, mão nova): a carta levantada que não está mais na mão baixa.
 */

/** Quanto o dedo sobe (px), de onde encostou na carta até soltar, para o deslizar jogar. */
export const DESLIZAR_PARA_JOGAR = 48;

export interface MaoAVista {
  /** A carta levantada: a posição dela na mão dada (o `indice` da ação), ou null. */
  levantada: number | null;
  /** O dedo que encostou numa carta (para saber se deslizou ao soltar). */
  dedo: { id: number; carta: number; x: number; y: number } | null;
}

export const MAO_BAIXADA: MaoAVista = { levantada: null, dedo: null };

/** O que a mesa deixa agora (a tela passa a cada evento). */
export interface RegrasDaMaoAVista {
  /** Minha vez, sem pedido, sem pausa, nada esperando a sala. */
  podeJogar: boolean;
  /** Na minha vez, na 2ª ou 3ª vaza, fora da mão de ferro. */
  podeCobrir: boolean;
  /** As cartas que estão na mão (as posições, o `indice` de cada uma). */
  cartas: readonly number[];
}

export type EventoDaMaoAVista =
  /** Tocou na carta (o `click`). */
  | { tipo: 'tocar'; carta: number }
  /** O dedo encostou numa carta. `primario`: o primeiro dedo (e, no mouse, o botão esquerdo). */
  | { tipo: 'apertar'; dedo: number; carta: number; x: number; y: number; primario: boolean }
  | { tipo: 'soltar'; dedo: number; x: number; y: number }
  /** O sistema tirou o dedo (pointercancel). */
  | { tipo: 'cancelar' }
  /** Os botões ao lado da carta levantada: Jogar e Coberta. */
  | { tipo: 'jogar'; coberta: boolean }
  /** Baixa a carta levantada (Esc, o "voltar"). */
  | { tipo: 'baixar' }
  /** A mão mudou: confere se a levantada ainda está nela. */
  | { tipo: 'conferir' };

export type EfeitoDaMaoAVista =
  | { tipo: 'levantou'; carta: number }
  | { tipo: 'baixou' }
  | { tipo: 'jogou'; carta: number; coberta: boolean }
  /** Tentou jogar sem poder (fora da vez, com truco esperando): a linha da vez diz por quê. */
  | { tipo: 'recusou' }
  /** O dedo deslizou para cima numa carta: o clique que o navegador manda depois não conta. */
  | { tipo: 'deslizou' };

export interface PassoDaMaoAVista {
  mao: MaoAVista;
  efeitos: EfeitoDaMaoAVista[];
}

/** Jogar a carta `carta` agora: sai (e a mão baixa) ou é recusada (e fica levantada). */
function tentarJogar(mao: MaoAVista, carta: number, coberta: boolean, regras: RegrasDaMaoAVista, antes: EfeitoDaMaoAVista[] = []): PassoDaMaoAVista {
  if (!regras.podeJogar) {
    const levantou: EfeitoDaMaoAVista[] = mao.levantada === carta ? [] : [{ tipo: 'levantou', carta }];
    return { mao: { ...mao, levantada: carta }, efeitos: [...antes, ...levantou, { tipo: 'recusou' }] };
  }
  return { mao: { ...mao, levantada: null }, efeitos: [...antes, { tipo: 'jogou', carta, coberta }] };
}

/** Um passo da máquina: a mão nova e o que a tela tem de fazer. */
export function avancarMaoAVista(mao: MaoAVista, evento: EventoDaMaoAVista, regras: RegrasDaMaoAVista): PassoDaMaoAVista {
  const nada: PassoDaMaoAVista = { mao, efeitos: [] };
  const naMao = (carta: number) => regras.cartas.includes(carta);
  switch (evento.tipo) {
    case 'tocar': {
      if (!naMao(evento.carta)) return nada;
      if (mao.levantada !== evento.carta) return { mao: { ...mao, levantada: evento.carta }, efeitos: [{ tipo: 'levantou', carta: evento.carta }] };
      return tentarJogar(mao, evento.carta, false, regras);
    }
    case 'jogar': {
      if (mao.levantada === null || !naMao(mao.levantada)) return nada;
      if (evento.coberta && !regras.podeCobrir) return nada;
      return tentarJogar(mao, mao.levantada, evento.coberta, regras);
    }
    case 'apertar': {
      if (!evento.primario || mao.dedo !== null || !naMao(evento.carta)) return nada;
      return { mao: { ...mao, dedo: { id: evento.dedo, carta: evento.carta, x: evento.x, y: evento.y } }, efeitos: [] };
    }
    case 'soltar': {
      const dedo = mao.dedo;
      if (dedo === null || dedo.id !== evento.dedo) return nada;
      const solta = { ...mao, dedo: null };
      const subiu = dedo.y - evento.y;
      // Deslizar é subir: o dedo que andou mais para o lado do que para cima não joga.
      if (subiu < DESLIZAR_PARA_JOGAR || Math.abs(evento.x - dedo.x) > subiu || !naMao(dedo.carta)) return { mao: solta, efeitos: [] };
      return tentarJogar(solta, dedo.carta, false, regras, [{ tipo: 'deslizou' }]);
    }
    case 'cancelar':
      return mao.dedo === null ? nada : { mao: { ...mao, dedo: null }, efeitos: [] };
    case 'baixar':
      return mao.levantada === null ? nada : { mao: { ...mao, levantada: null }, efeitos: [{ tipo: 'baixou' }] };
    case 'conferir': {
      const dedo = mao.dedo !== null && !naMao(mao.dedo.carta) ? null : mao.dedo;
      const some = mao.levantada !== null && !naMao(mao.levantada);
      if (!some && dedo === mao.dedo) return nada;
      return { mao: { levantada: some ? null : mao.levantada, dedo }, efeitos: some ? [{ tipo: 'baixou' }] : [] };
    }
  }
}
