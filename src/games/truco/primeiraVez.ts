/**
 * As dicas de primeira vez do aparelho (design [7] e [8], plano da Fase 5, etapas 6 e 7), guardadas
 * neste celular: "Segure para ver" nas costas da mão até a 3ª mão; "Solte em Coberta para jogar de
 * costas…" e "Toque firme para gritar." uma vez só; e o Como jogar ([4], etapa 12), que abre sozinho
 * uma vez, no primeiro lobby do aparelho (`comoJogarSozinho`).
 *
 * O armazenamento chega como parâmetro (o `localStorage` na tela, um falso nos testes em Node).
 * Sem armazenamento (modo privado que recusa, cheio), as dicas valem só até fechar o app.
 */

export const CHAVE_DA_PRIMEIRA_VEZ = 'lagames:truco:primeira-vez';

/** "Segure para ver" aparece nas primeiras mãos do aparelho e some na seguinte (design [7]). */
export const MAOS_COM_SEGURE_PARA_VER = 3;

/**
 * As dicas que aparecem uma vez só: a da área "Coberta" ([7]), a do toque firme do TRUCO! ([8]) e o
 * Como jogar que abre sozinho ([4]).
 */
export type Dica = 'coberta' | 'toqueFirme' | 'comoJogar';

const DICAS: readonly Dica[] = ['coberta', 'toqueFirme', 'comoJogar'];

export interface Armazenamento {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

interface Registro {
  /** Quantas mãos este aparelho já recebeu sentado. */
  maos: number;
  /** A última mão contada (a mesma mão não conta duas vezes: redesenho, recarga da página). */
  ultimaMao: string | null;
  vistas: Dica[];
}

const VAZIO: Registro = { maos: 0, ultimaMao: null, vistas: [] };

/** Lê o que está guardado; o que não fizer sentido volta ao começo (sem quebrar a mesa). */
export function interpretarPrimeiraVez(texto: string | null): Registro {
  let lido: unknown;
  try {
    lido = JSON.parse(texto ?? 'null');
  } catch {
    return VAZIO;
  }
  if (typeof lido !== 'object' || lido === null) return VAZIO;
  const { maos, ultimaMao, vistas } = lido as Partial<Record<keyof Registro, unknown>>;
  return {
    maos: Number.isInteger(maos) && (maos as number) > 0 ? (maos as number) : 0,
    ultimaMao: typeof ultimaMao === 'string' ? ultimaMao : null,
    vistas: Array.isArray(vistas) ? DICAS.filter((d) => vistas.includes(d)) : [],
  };
}

export interface PrimeiraVez {
  /**
   * Conta a mão que chegou (`chave`: o que identifica a mão; a mesma chave conta uma vez só) e diz
   * se ela ainda mostra "Segure para ver".
   */
  contarMao(chave: string): boolean;
  /** "Segure para ver" ainda aparece (sem contar mão nenhuma). */
  segurePraVer(): boolean;
  jaViu(dica: Dica): boolean;
  marcar(dica: Dica): void;
  /**
   * O Como jogar abre sozinho agora? Só na primeira vez do aparelho (`true` uma vez, e já fica
   * marcado: fechar a aba no meio dele não o faz abrir de novo).
   */
  comoJogarSozinho(): boolean;
}

export function criarPrimeiraVez(armazenamento: Armazenamento | null): PrimeiraVez {
  // Lido a cada pergunta (é pouco): outra aba do mesmo aparelho, ou alguém limpando os dados do
  // site, valem na hora. Sem armazenamento (ou se ele recusou gravar), vale a cópia daqui.
  let copia: Registro = VAZIO;
  let guardado = armazenamento;
  const ler = (): Registro => {
    try {
      if (guardado) copia = interpretarPrimeiraVez(guardado.getItem(CHAVE_DA_PRIMEIRA_VEZ));
    } catch {
      // sem acesso ao armazenamento: vale a cópia daqui
    }
    return copia;
  };
  const gravar = (novo: Registro) => {
    copia = novo;
    try {
      guardado?.setItem(CHAVE_DA_PRIMEIRA_VEZ, JSON.stringify(novo));
    } catch {
      guardado = null; // cheio ou bloqueado: daqui em diante, só a cópia (vale até fechar)
    }
  };
  const segurePraVer = () => ler().maos <= MAOS_COM_SEGURE_PARA_VER;
  return {
    contarMao(chave) {
      const registro = ler();
      if (chave !== registro.ultimaMao) gravar({ ...registro, maos: registro.maos + 1, ultimaMao: chave });
      return segurePraVer();
    },
    segurePraVer,
    jaViu: (dica) => ler().vistas.includes(dica),
    marcar(dica) {
      const registro = ler();
      if (!registro.vistas.includes(dica)) gravar({ ...registro, vistas: [...registro.vistas, dica] });
    },
    comoJogarSozinho() {
      const registro = ler();
      if (registro.vistas.includes('comoJogar')) return false;
      gravar({ ...registro, vistas: [...registro.vistas, 'comoJogar'] });
      return true;
    },
  };
}

/** O `localStorage` deste aparelho, se der para usar (alguns navegadores lançam erro só de tocar nele). */
export function armazenamentoDoAparelho(): Armazenamento | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
