/**
 * Tela acesa durante a partida (Screen Wake Lock; design [5], decisão 12.12). Cópia mínima da
 * do Papelito: cada jogo tem a sua até um terceiro precisar (aí vai para o core).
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

export function liberarTela(): void {
  geracao++;
  void trava?.release().catch(() => undefined);
  trava = null;
}
