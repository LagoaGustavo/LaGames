/** O que o jogo livre lembra, neste celular, para repetir pouco (motor/livre.ts). */
import { MEMORIA_VAZIA, PARTIDAS_LEMBRADAS, type Memoria } from './motor/livre';

export const CHAVE_DA_MEMORIA = 'lagames:cruzadinha:memoria';

export function interpretarMemoria(texto: string | null): Memoria {
  try {
    const { usadas, ultimas } = JSON.parse(texto ?? 'null') as Record<string, unknown>;
    const textos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    return { usadas: textos(usadas), ultimas: (Array.isArray(ultimas) ? ultimas : []).slice(-PARTIDAS_LEMBRADAS).map(textos) };
  } catch {
    return MEMORIA_VAZIA;
  }
}

export function lerMemoria(): Memoria {
  try {
    return interpretarMemoria(localStorage.getItem(CHAVE_DA_MEMORIA));
  } catch {
    return MEMORIA_VAZIA;
  }
}

export function gravarMemoria(m: Memoria): void {
  try {
    localStorage.setItem(CHAVE_DA_MEMORIA, JSON.stringify(m));
  } catch {
    // sem onde guardar: só repete um pouco mais
  }
}
