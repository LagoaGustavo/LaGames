/**
 * Preferências do Connect neste aparelho, fora do save (design, tela 10). Só o que é gosto pessoal
 * vira opção; `veterano`, `ultimoTamanho` e `ultimoNivel` são lembranças, não opções da Config.
 */
import { TAMANHOS, type Tamanho } from './motor/geometria';
import { NIVEIS, niveisDe, type Nivel } from './motor/niveis';

export interface Preferencias {
  tema: 'claro' | 'escuro' | 'sistema';
  /** Passar por cima de outra cor: bloqueia (true) ou corta (false). */
  bloquear: boolean;
  som: boolean;
  vibracao: boolean;
  mostrarTempo: boolean;
  movimento: 'completo' | 'reduzido' | 'sistema';
  /** Já viu o "Como jogar". */
  veterano: boolean;
  ultimoTamanho: Tamanho;
  ultimoNivel: Nivel;
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  tema: 'sistema',
  bloquear: false,
  som: true,
  vibracao: true,
  mostrarTempo: false,
  movimento: 'sistema',
  veterano: false,
  ultimoTamanho: 5,
  ultimoNivel: 1,
};

export const CHAVE_DAS_PREFERENCIAS = 'lagames:connect:preferencias';

const TEMAS: readonly Preferencias['tema'][] = ['claro', 'escuro', 'sistema'];
const MOVIMENTOS: readonly Preferencias['movimento'][] = ['completo', 'reduzido', 'sistema'];
const CHAVES_SIM_NAO = ['bloquear', 'som', 'vibracao', 'mostrarTempo', 'veterano'] as const;

/** Lê o texto guardado: o que faltar ou vier estragado volta ao padrão, campo a campo. */
export function interpretarPreferencias(texto: string | null): Preferencias {
  let guardado: unknown;
  try {
    guardado = JSON.parse(texto ?? 'null');
  } catch {
    return PREFERENCIAS_PADRAO;
  }
  if (typeof guardado !== 'object' || guardado === null) return PREFERENCIAS_PADRAO;
  const g = guardado as Record<string, unknown>;
  const escolha = <T>(valor: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(valor as T) ? (valor as T) : padrao);

  const ultimoTamanho = escolha(g.ultimoTamanho, TAMANHOS, PREFERENCIAS_PADRAO.ultimoTamanho);
  const ultimoNivel = escolha(g.ultimoNivel, NIVEIS, PREFERENCIAS_PADRAO.ultimoNivel);
  const lidas: Preferencias = {
    ...PREFERENCIAS_PADRAO,
    tema: escolha(g.tema, TEMAS, PREFERENCIAS_PADRAO.tema),
    movimento: escolha(g.movimento, MOVIMENTOS, PREFERENCIAS_PADRAO.movimento),
    ultimoTamanho,
    // O 5×5 não tem os dois últimos níveis: a escolha lembrada precisa existir na tela.
    ultimoNivel: niveisDe(ultimoTamanho).includes(ultimoNivel) ? ultimoNivel : PREFERENCIAS_PADRAO.ultimoNivel,
  };
  for (const chave of CHAVES_SIM_NAO) {
    const valor = g[chave];
    if (typeof valor === 'boolean') lidas[chave] = valor;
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

/** Movimento reduzido: pedido na Config, ou "Igual ao celular" com o sistema pedindo. */
export function movimentoReduzido(p: Preferencias, sistemaReduz: boolean): boolean {
  return p.movimento === 'reduzido' || (p.movimento === 'sistema' && sistemaReduz);
}
