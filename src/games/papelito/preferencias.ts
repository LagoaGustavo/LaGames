/**
 * Preferências do aparelho no Papelito: valem para as próximas partidas e ficam
 * fora do save (que é apagado no fim da partida).
 */
export interface Preferencias {
  som: boolean;
  tique: boolean;
  vibracao: boolean;
  /** 'reduzidos' tira pulos, tremores, partículas e confete. */
  efeitos: 'completos' | 'reduzidos';
  /** iPhone: tocar mesmo com a chave de silêncio ligada (pausa música tocando neste celular). */
  noSilencioso: boolean;
  /** Já viu a roleta e as cerimônias: a partir daí, um toque pula a animação. */
  veterano: boolean;
}

const CHAVE = 'lagames:papelito:preferencias';

export const PADRAO: Preferencias = { som: true, tique: true, vibracao: true, efeitos: 'completos', noSilencioso: true, veterano: false };

export function lerPreferencias(): Preferencias {
  try {
    return { ...PADRAO, ...(JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Preferencias>) };
  } catch {
    return PADRAO;
  }
}

export function gravarPreferencias(preferencias: Preferencias): void {
  localStorage.setItem(CHAVE, JSON.stringify(preferencias));
}

export function movimentoReduzido(preferencias: Preferencias): boolean {
  return preferencias.efeitos === 'reduzidos' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
