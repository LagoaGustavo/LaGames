/**
 * Preferências do Letras neste aparelho, fora do save (design, tela [8]). A chave é só deste jogo: o
 * tema daqui não muda nenhum outro.
 */
export type Tema = 'sistema' | 'claro' | 'escuro';
export type Animacoes = 'sistema' | 'completas' | 'reduzidas';

export interface Preferencias {
  tema: Tema;
  som: boolean;
  vibracao: boolean;
  /** Obriga a usar as dicas já reveladas. Ligar vale a partir da próxima palavra; desligar, na hora. */
  exigente: boolean;
  animacoes: Animacoes;
  /** Já viu o Como jogar, que abre sozinho na primeira vez (não é opção da Config). */
  veterano: boolean;
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  tema: 'sistema',
  som: true,
  vibracao: true,
  exigente: false,
  animacoes: 'sistema',
  veterano: false,
};

export const CHAVE_DAS_PREFERENCIAS = 'lagames:palavra:preferencias';

const TEMAS: readonly Tema[] = ['sistema', 'claro', 'escuro'];
const ANIMACOES: readonly Animacoes[] = ['sistema', 'completas', 'reduzidas'];
const SIM_OU_NAO = ['som', 'vibracao', 'exigente', 'veterano'] as const;

/** Lê o texto guardado: o que faltar ou vier estragado volta ao padrão, campo a campo. */
export function interpretarPreferencias(texto: string | null): Preferencias {
  let guardadas: unknown;
  try {
    guardadas = JSON.parse(texto ?? 'null');
  } catch {
    return PREFERENCIAS_PADRAO;
  }
  const g = (guardadas ?? {}) as Record<string, unknown>;
  const lidas = {
    ...PREFERENCIAS_PADRAO,
    tema: TEMAS.find((t) => t === g.tema) ?? PREFERENCIAS_PADRAO.tema,
    animacoes: ANIMACOES.find((a) => a === g.animacoes) ?? PREFERENCIAS_PADRAO.animacoes,
  };
  for (const campo of SIM_OU_NAO) {
    const valor = g[campo];
    if (typeof valor === 'boolean') lidas[campo] = valor;
  }
  return lidas;
}

export function lerPreferencias(): Preferencias {
  try {
    return interpretarPreferencias(localStorage.getItem(CHAVE_DAS_PREFERENCIAS));
  } catch {
    return PREFERENCIAS_PADRAO;
  }
}

/** Guarda neste aparelho (armazenamento cheio ou bloqueado: vale só até fechar). */
export function gravarPreferencias(p: Preferencias): void {
  try {
    localStorage.setItem(CHAVE_DAS_PREFERENCIAS, JSON.stringify(p));
  } catch {
    // sem onde guardar
  }
}

/** O tema de verdade: "Igual ao celular" segue o sistema. */
export function temaEfetivo(p: Preferencias, sistemaEscuro: boolean): 'claro' | 'escuro' {
  if (p.tema !== 'sistema') return p.tema;
  return sistemaEscuro ? 'escuro' : 'claro';
}

/** Movimento reduzido: "Reduzidas", ou "Igual ao celular" com o sistema pedindo (design 5.1). */
export function movimentoReduzido(p: Preferencias, sistemaReduz: boolean): boolean {
  return p.animacoes === 'reduzidas' || (p.animacoes === 'sistema' && sistemaReduz);
}
