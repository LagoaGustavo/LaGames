import type { Modo } from './jogo';

/**
 * Partidas salvas dos jogos (docs/fase-2-papelito.md, seção 4).
 *
 * Um save por jogo, no localStorage. O LaGames nunca entende o conteúdo: guarda
 * os `dados` que o jogo entregou e mostra no catálogo a linha de `resumo` que o
 * próprio jogo escreveu ("Papelito · Rodada 3 · ▲ 14 × ■ 11").
 */
export interface SaveGuardado {
  jogo: string;
  modo: Modo;
  resumo: string;
  salvoEm: number;
  dados: unknown;
}

/** O que o jogo enxerga do seu save (em `kit.save`). */
export interface SaveDoJogo {
  /**
   * Os dados gravados e quando foram salvos, ou `null`. O jogo deve validar os
   * dados: podem ser de outra versão. `salvoEm` ajuda a retomar algo que estava
   * correndo (ex.: um turno, quando a bateria acabou).
   */
  ler(): { dados: unknown; salvoEm: number } | null;
  /** Grava o estado e a linha que o catálogo mostra no card "Continuar partida". */
  gravar(dados: unknown, resumo: string): void;
  /** Apaga (fim da partida, ou save inválido). */
  apagar(): void;
}

const PREFIXO = 'lagames:save:';

function lerGuardado(chave: string): SaveGuardado | null {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? 'null') as SaveGuardado | null;
    return valor && typeof valor.jogo === 'string' && typeof valor.resumo === 'string' ? valor : null;
  } catch {
    return null;
  }
}

export function saveDoJogo(jogo: string, modo: Modo): SaveDoJogo {
  const chave = PREFIXO + jogo;
  return {
    ler: () => {
      const guardado = lerGuardado(chave);
      return guardado ? { dados: guardado.dados, salvoEm: guardado.salvoEm } : null;
    },
    gravar(dados, resumo) {
      const guardado: SaveGuardado = { jogo, modo, resumo, salvoEm: Date.now(), dados };
      try {
        localStorage.setItem(chave, JSON.stringify(guardado));
      } catch (erro) {
        // Armazenamento cheio ou bloqueado: o jogo continua, só não fica salvo.
        console.warn('Não foi possível salvar a partida:', erro);
      }
    },
    apagar: () => localStorage.removeItem(chave),
  };
}

/** Todos os saves, do mais recente para o mais antigo (para o catálogo). */
export function savesGuardados(): SaveGuardado[] {
  const saves: SaveGuardado[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (!chave?.startsWith(PREFIXO)) continue;
    const save = lerGuardado(chave);
    if (save) saves.push(save);
  }
  return saves.sort((a, b) => b.salvoEm - a.salvoEm);
}

export function apagarSave(jogo: string): void {
  localStorage.removeItem(PREFIXO + jogo);
}
