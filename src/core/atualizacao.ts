import { registerSW } from 'virtual:pwa-register';
import { lerRota } from './rotas';

/**
 * Atualização do app depois de um deploy (docs/PLANO.md, 3.8).
 *
 * Quando uma versão nova é publicada, o service worker novo assume e apaga os
 * arquivos da versão antiga, inclusive o código dos jogos (que só é baixado ao
 * abrir cada jogo). Uma aba que continuasse na versão antiga falharia ao abrir
 * um jogo. Por isso a página recarrega assim que a versão nova assume.
 *
 * O recarregamento nunca interrompe uma partida: com um jogo ou uma sala na
 * tela, ele espera a pessoa sair. A exceção é a sala avisar que este app está
 * velho demais para ela (`forcarAtualizacao`).
 */
let atualizacaoPendente = false;
let forcar = false;
let registro: ServiceWorkerRegistration | undefined;

function jogoNaTela(): boolean {
  const rota = lerRota(window.location.hash);
  return rota.tela === 'sala' || (rota.tela === 'jogo' && rota.modo !== undefined);
}

function recarregarSePuder() {
  // `forcar` só vale dentro da sala que pediu: fora dela, volta a regra normal.
  const forcadoAqui = forcar && lerRota(window.location.hash).tela === 'sala';
  if (atualizacaoPendente && (forcadoAqui || !jogoNaTela())) window.location.reload();
}

/** Chamar uma vez, ao iniciar o app. */
export function iniciarAtualizacao() {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      registro = registration;
    },
    onNeedReload() {
      atualizacaoPendente = true;
      recarregarSePuder();
    },
  });
  window.addEventListener('hashchange', recarregarSePuder);
}

/**
 * A sala recusou este app por ser de outra versão: busca a versão nova e
 * recarrega assim que ela chegar, mesmo dentro da sala.
 */
export function forcarAtualizacao(): void {
  forcar = true;
  if (atualizacaoPendente) window.location.reload();
  else registro?.update().catch(() => undefined);
}
