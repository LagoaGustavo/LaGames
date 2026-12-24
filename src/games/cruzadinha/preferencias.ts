/** As preferências da Ciranda neste celular, fora do save. */
import { LETRAS, MENOS_PALAVRAS, maisPalavras, type Letras } from './motor/acervo';

export interface Preferencias {
  tema: 'claro' | 'escuro' | 'sistema';
  som: boolean;
  vibracao: boolean;
  /** 'sistema' até a pessoa mexer na chave. */
  movimento: 'completo' | 'reduzido' | 'sistema';
  /** Já viu o Como jogar. */
  veterano: boolean;
  /** A última escolha do Jogo livre. `quantas` pode passar do limite de 5 letras: volta com 6 ou 7. */
  letras: Letras;
  quantas: number;
}

export const PREFERENCIAS_PADRAO: Preferencias = { tema: 'sistema', som: true, vibracao: true, movimento: 'sistema', veterano: false, letras: 6, quantas: 6 };
export const CHAVE_DAS_PREFERENCIAS = 'lagames:cruzadinha:preferencias';

/** Quantas palavras valem com estas letras: 12 vira 8 na roda de 5. */
export const quantasCom = (letras: Letras, quantas: number): number => Math.min(quantas, maisPalavras(letras));

/** Lê o texto guardado: o que faltar ou vier estragado volta ao padrão, campo a campo. */
export function interpretarPreferencias(texto: string | null): Preferencias {
  let lido: unknown;
  try {
    lido = JSON.parse(texto ?? 'null');
  } catch {
    return PREFERENCIAS_PADRAO;
  }
  if (typeof lido !== 'object' || lido === null) return PREFERENCIAS_PADRAO;
  const g = lido as Record<string, unknown>;
  const p = PREFERENCIAS_PADRAO;
  const escolha = <T>(valor: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(valor as T) ? (valor as T) : padrao);
  const simNao = (valor: unknown, padrao: boolean) => (typeof valor === 'boolean' ? valor : padrao);
  const q = g.quantas;
  return {
    tema: escolha(g.tema, ['claro', 'escuro', 'sistema'], p.tema),
    som: simNao(g.som, p.som),
    vibracao: simNao(g.vibracao, p.vibracao),
    movimento: escolha(g.movimento, ['completo', 'reduzido', 'sistema'], p.movimento),
    veterano: simNao(g.veterano, p.veterano),
    letras: escolha(g.letras, LETRAS, p.letras),
    quantas: Number.isInteger(q) && (q as number) >= MENOS_PALAVRAS && (q as number) <= maisPalavras(7) ? (q as number) : p.quantas,
  };
}

export function lerPreferencias(): Preferencias {
  try {
    return interpretarPreferencias(localStorage.getItem(CHAVE_DAS_PREFERENCIAS));
  } catch {
    return PREFERENCIAS_PADRAO;
  }
}

export function gravarPreferencias(p: Preferencias): void {
  try {
    localStorage.setItem(CHAVE_DAS_PREFERENCIAS, JSON.stringify(p));
  } catch {
    // sem onde guardar: vale só até fechar
  }
}

export const temaEfetivo = (p: Preferencias, sistemaEscuro: boolean): 'claro' | 'escuro' => (p.tema === 'sistema' ? (sistemaEscuro ? 'escuro' : 'claro') : p.tema);
export const movimentoReduzido = (p: Preferencias, sistemaReduz: boolean): boolean => (p.movimento === 'sistema' ? sistemaReduz : p.movimento === 'reduzido');
