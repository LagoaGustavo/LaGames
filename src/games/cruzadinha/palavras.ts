/** Liga as listas de palavras ao jogo. Tudo é montado uma vez só, na primeira vez em que é preciso. */
import { VERSAO_1 } from './dados/pedidas-v1';
import { RECONHECIDAS } from './dados/reconhecidas';
import { abrirAcervo, type Acervo, type DadosDoAcervo } from './motor/acervo';
import { chave } from './motor/letras';

export type Achado =
  | { tipo: 'nada' }
  /** Reconhecida em silêncio: sem som, sem recado e sem contar. */
  | { tipo: 'calada' }
  /** `mostra`: a palavra, ou as duas grafias separadas por barra. */
  | { tipo: 'extra'; mostra: string };

/**
 * As versões das palavras pedidas, da mais nova para a mais velha, com o dia em que cada uma começou a
 * valer no desafio. Lista nova entra em cima com a data de início, e as velhas ficam: um dia nunca muda
 * (design 9.2). O mesmo vale para o gerador: mudar o código dele obriga a guardar o antigo.
 */
const VERSOES: readonly { desde: string; dados: DadosDoAcervo }[] = [{ desde: '', dados: VERSAO_1 }];

const abertos = new Map<DadosDoAcervo, Acervo>();
function abrir(dados: DadosDoAcervo): Acervo {
  const acervo = abertos.get(dados) ?? abrirAcervo(dados);
  abertos.set(dados, acervo);
  return acervo;
}
/** A versão mais nova: a do jogo livre. */
export const acervo = (): Acervo => abrir(VERSOES[0].dados);
/** A versão que vale para o desafio de uma data. */
export const acervoDoDia = (data: string): Acervo => abrir(VERSOES.find((v) => data >= v.desde)!.dados);

let mapa: Map<string, string> | null = null;
function reconhecidas(): Map<string, string> {
  if (!mapa) {
    mapa = new Map();
    for (const item of RECONHECIDAS.split(/\s+/)) {
      if (!item) continue;
      const barra = item.indexOf('/');
      mapa.set(chave(item[0] === '~' ? item.slice(1) : barra < 0 ? item : item.slice(0, barra)), item);
    }
  }
  return mapa;
}

/** O que o jogo sabe da palavra formada com estas letras da roda (sem acento). */
export function procurar(k: string): Achado {
  const item = reconhecidas().get(k);
  if (item === undefined) return { tipo: 'nada' };
  return item[0] === '~' ? { tipo: 'calada' } : { tipo: 'extra', mostra: item };
}

/** Monta tudo antes de a pessoa precisar: a primeira palavra não espera. */
export function aquecer(): void {
  acervo();
  reconhecidas();
}
