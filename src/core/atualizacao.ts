import { registerSW } from 'virtual:pwa-register';
import { lerRota } from './rotas';

/**
 * Atualização do app depois de um deploy.
 *
 * Quando uma versão nova é publicada, o service worker novo assume e apaga os
 * arquivos da versão antiga, inclusive o código dos jogos (que só é baixado ao
 * abrir cada jogo). Uma aba que continuasse na versão antiga falharia ao abrir
 * um jogo. Por isso a página recarrega assim que a versão nova assume.
 *
 * O recarregamento nunca interrompe uma partida: com um jogo na tela, ele
 * espera a pessoa sair do jogo.
 */
let atualizacaoPendente = false;

function jogoNaTela(): boolean {
  const rota = lerRota(window.location.hash);
  return rota.tela === 'jogo' && rota.modo !== undefined;
}

function recarregarSePuder() {
  if (atualizacaoPendente && !jogoNaTela()) window.location.reload();
}

/** Chamar uma vez, ao iniciar o app. */
export function iniciarAtualizacao() {
  registerSW({
    immediate: true,
    onNeedReload() {
      atualizacaoPendente = true;
      recarregarSePuder();
    },
  });
  window.addEventListener('hashchange', recarregarSePuder);
}
