/**
 * Tela acesa (Screen Wake Lock), para os jogos online em que a tela apagar atrapalha a mesa: no
 * Truco, a tela que apaga derruba a conexão e, depois da tolerância, para a partida ([14],
 * docs/fase-5-truco.md, etapa 9). Cópia da do Sudoku (src/games/sudoku/telaAcesa.ts); o Sudoku e o
 * Papelito continuam com a deles até a migração para o core (passo separado, depois da Fase 5).
 *
 * O navegador solta a trava quando o app sai da tela: quem usa pede de novo ao voltar e a cada
 * toque (`manterTelaAcesa` não faz nada se a trava ainda vale).
 */
let trava: WakeLockSentinel | null = null;
let pedido: Promise<void> | null = null;
/** Muda a cada liberarTela: um pedido que chega depois de liberado é solto na hora. */
let geracao = 0;

/** Pede para a tela não apagar. Chamar num toque ou ao voltar para a tela. Falha em silêncio. */
export function manterTelaAcesa(): Promise<void> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator) || (trava && !trava.released)) return Promise.resolve();
  if (pedido) return pedido;
  const minha = geracao;
  pedido = navigator.wakeLock
    .request('screen')
    .then((nova) => {
      if (minha !== geracao) void nova.release().catch(() => undefined);
      else trava = nova;
    })
    .catch(() => undefined)
    .finally(() => {
      pedido = null;
    });
  return pedido;
}

/** A tela pode apagar de novo. */
export function liberarTela(): void {
  geracao++;
  void trava?.release().catch(() => undefined);
  trava = null;
}
