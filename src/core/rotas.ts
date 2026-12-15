import { useSyncExternalStore } from 'react';
import type { Modo } from './jogo';

/**
 * Rotas por hash (#/...): funcionam offline e em qualquer hospedagem.
 *
 *   #/                     catálogo
 *   #/entrar               entrar numa sala com código
 *   #/jogo/:id             abre um jogo (pergunta o modo, se houver dois)
 *   #/jogo/:id/um          joga em um celular
 *   #/jogo/:id/varios      cria uma sala para jogar em vários celulares
 *   #/sala/:codigo         dentro de uma sala online
 */
export type Rota =
  | { tela: 'catalogo' }
  | { tela: 'entrar' }
  | { tela: 'jogo'; id: string; modo?: Modo }
  | { tela: 'sala'; codigo: string };

const MODO_NA_URL: Record<Modo, string> = {
  'um-aparelho': 'um',
  'varios-aparelhos': 'varios',
};

function lerModo(trecho: string | undefined): Modo | undefined {
  return (Object.keys(MODO_NA_URL) as Modo[]).find((modo) => MODO_NA_URL[modo] === trecho);
}

function decodificar(trecho: string): string {
  try {
    return decodeURIComponent(trecho);
  } catch {
    // "%" solto (link colado pela metade): segue cru e cai em "Jogo não encontrado".
    return trecho;
  }
}

export function lerRota(hash: string): Rota {
  const [tela, id, modo] = hash.replace(/^#\/?/, '').split('/');
  if (tela === 'entrar') return { tela: 'entrar' };
  if (tela === 'jogo' && id) return { tela: 'jogo', id: decodificar(id), modo: lerModo(modo) };
  if (tela === 'sala' && id) return { tela: 'sala', codigo: decodificar(id) };
  return { tela: 'catalogo' };
}

export function linkPara(rota: Rota): string {
  switch (rota.tela) {
    case 'catalogo':
      return '#/';
    case 'entrar':
      return '#/entrar';
    case 'jogo': {
      const base = `#/jogo/${encodeURIComponent(rota.id)}`;
      return rota.modo ? `${base}/${MODO_NA_URL[rota.modo]}` : base;
    }
    case 'sala':
      return `#/sala/${encodeURIComponent(rota.codigo)}`;
  }
}

/* ------------------------------------------------------------------------------
 * Histórico
 *
 * Cada entrada do histórico criada pelo LaGames guarda sua profundidade
 * (0 = a primeira tela aberta). Com isso, "voltar" e "sair" desfazem a navegação
 * em vez de empilhar telas novas: o botão voltar do celular nunca reabre a tela
 * (ou o jogo) de onde a pessoa acabou de sair.
 * ---------------------------------------------------------------------------- */

let profundidade = 0;
let aoChegarNaBase: (() => void) | undefined;

function profundidadeSalva(): number | undefined {
  const salva = (window.history.state as { profundidade?: unknown } | null)?.profundidade;
  return typeof salva === 'number' ? salva : undefined;
}

function aoMudarHash() {
  const salva = profundidadeSalva();
  if (salva === undefined) {
    // Entrada nova (link ou location.hash): marca um nível abaixo da anterior.
    profundidade += 1;
    window.history.replaceState({ profundidade }, '');
  } else {
    profundidade = salva;
  }
  conferirBase();
}

/** Chegou à primeira entrada (no caminho de "sair para o catálogo")? Confere onde está. */
function conferirBase() {
  if (profundidade === 0 && aoChegarNaBase) {
    const callback = aoChegarNaBase;
    aoChegarNaBase = undefined;
    callback();
  }
}

/** Chamar uma vez, antes de renderizar o app. */
export function iniciarHistorico() {
  const salva = profundidadeSalva();
  if (salva === undefined) window.history.replaceState({ profundidade: 0 }, '');
  else if (naEntradaDeGuarda()) {
    // Recarregou (ou a aba foi restaurada) em cima de uma guarda que nenhum jogo pediu
    // ainda: desce para a entrada de baixo, senão o primeiro "voltar" não faria nada.
    profundidade = salva - 1;
    ignorarProximoPopstate = true;
    window.history.back();
  } else profundidade = salva; // recarregou a página no meio da navegação
  window.addEventListener('hashchange', aoMudarHash);
  window.addEventListener('popstate', aoPopstate);
}

export function irPara(rota: Rota, { substituir = false } = {}) {
  const destino = linkPara(rota);
  if (substituir) {
    // Troca a entrada atual: o "voltar" não cai numa tela que só redireciona.
    window.history.replaceState(window.history.state, '', destino);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = destino;
  }
}

/** Uma tela para trás, como o botão voltar do celular. */
export function voltar() {
  if (profundidade > 0) window.history.back();
  else irPara({ tela: 'catalogo' }, { substituir: true }); // abriu direto por um link
}

/* ------------------------------------------------------------------------------
 * Capturar o "voltar" do celular (kit.aoVoltar)
 *
 * Um jogo no meio da partida pode pedir que o voltar do celular chame uma função
 * sua (o Papelito abre a pausa) em vez de sair. O LaGames empilha uma entrada de
 * "guarda" com o mesmo endereço; o voltar consome a guarda e a função é chamada.
 * A guarda é recolocada no PRÓXIMO TOQUE: o Chrome pula, no voltar, entradas
 * empilhadas sem um gesto do usuário. O jogo nunca mexe no histórico.
 * ---------------------------------------------------------------------------- */

let guarda: { aoVoltar: () => void; base: number; pendente: boolean } | null = null;
let ignorarProximoPopstate = false;

function naEntradaDeGuarda(): boolean {
  return (window.history.state as { guarda?: unknown } | null)?.guarda === true;
}

function empilharGuarda(base: number) {
  profundidade = base + 1;
  window.history.pushState({ profundidade, guarda: true }, '');
}

/** Recoloca a guarda consumida, dentro de um gesto do usuário. */
function rearmarNoToque() {
  if (guarda?.pendente) {
    guarda.pendente = false;
    empilharGuarda(guarda.base);
  }
}

function aoPopstate() {
  const salva = profundidadeSalva();
  if (salva !== undefined) profundidade = salva;
  conferirBase();

  if (ignorarProximoPopstate) {
    ignorarProximoPopstate = false;
    // O jogo pediu a guarda de novo enquanto ela estava sendo tirada: volta para o lugar.
    if (guarda && !guarda.pendente) empilharGuarda(guarda.base);
    return;
  }
  if (!guarda) return;
  if (guarda.pendente) {
    // Voltou para a guarda pelo "avançar": ela já está de pé de novo, não rearmar no toque
    // (empilharia uma segunda guarda e a profundidade deixaria de bater).
    if (salva === guarda.base + 1 && naEntradaDeGuarda()) guarda.pendente = false;
    return;
  }
  // Voltou da guarda para a entrada logo abaixo dela (mesmo endereço): é o "voltar" do celular.
  if (salva === guarda.base && !naEntradaDeGuarda()) {
    guarda.pendente = true;
    guarda.aoVoltar();
  }
}

/**
 * Faz o "voltar" do celular chamar `aoVoltar` enquanto estiver ligado.
 * Devolve a função que desliga (e tira a guarda do histórico).
 */
export function capturarVoltar(aoVoltar: () => void): () => void {
  if (guarda) {
    guarda.aoVoltar = aoVoltar; // já ligado: só troca a função
  } else if (naEntradaDeGuarda()) {
    // Já estamos numa guarda (recarregou a página, ou ligou de novo antes de sair dela): adota.
    guarda = { aoVoltar, base: (profundidadeSalva() ?? 1) - 1, pendente: false };
  } else {
    guarda = { aoVoltar, base: profundidade, pendente: false };
    empilharGuarda(profundidade);
  }
  window.addEventListener('click', rearmarNoToque, true);
  window.addEventListener('pointerup', rearmarNoToque, true);
  const esta = guarda;
  return () => {
    window.removeEventListener('click', rearmarNoToque, true);
    window.removeEventListener('pointerup', rearmarNoToque, true);
    if (guarda !== esta) return; // já foi desligada (por exemplo, ao sair para o catálogo)
    guarda = null;
    if (esta.pendente) return; // a guarda já tinha sido consumida pelo voltar
    if (naEntradaDeGuarda() && profundidadeSalva() === esta.base + 1) {
      ignorarProximoPopstate = true;
      window.history.back();
    }
  };
}

/** Volta até o catálogo, desfazendo todo o caminho percorrido até aqui. */
export function sairParaCatalogo() {
  guarda = null; // a entrada de guarda vai junto no caminho de volta
  const garantirCatalogo = () => {
    if (lerRota(window.location.hash).tela !== 'catalogo') irPara({ tela: 'catalogo' }, { substituir: true });
  };
  if (profundidade === 0) {
    garantirCatalogo();
  } else {
    // A primeira tela pode não ser o catálogo (abriu por um link): confere ao chegar.
    aoChegarNaBase = garantirCatalogo;
    window.history.go(-profundidade);
  }
}

function assinar(aoMudar: () => void) {
  window.addEventListener('hashchange', aoMudar);
  return () => window.removeEventListener('hashchange', aoMudar);
}

/** A rota atual; re-renderiza quando a URL muda. */
export function useRota(): Rota {
  const hash = useSyncExternalStore(assinar, () => window.location.hash);
  return lerRota(hash);
}
