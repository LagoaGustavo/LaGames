/**
 * O andamento de uma partida na tela: o que está escrito, as dicas que já apareceram, o recado, a
 * festa e a folha do resultado. Sem DOM e sem React: a tela assina e desenha.
 *
 * - **Nada trava o teclado** (design 5.1): a jogada vale na hora; mostrar as dicas é outra coisa, que
 *   corre por cima. As letras já entram na linha seguinte, e um palpite novo não corta o anterior.
 * - Cada linha tem a sua conta de casas mostradas: duas podem estar aparecendo ao mesmo tempo.
 * - Palavra recusada: as letras ficam, para corrigir.
 */
import type { PartidaLocal } from '../../../core/partida-local';
import { lanceFalado } from '../anuncios';
import { LETRAS, TENTATIVAS } from '../motor/dicas';
import { grafia } from '../palavras/dicionario';
import { EM_BRANCO, letrasDe, teclar, tocarCasa, type Rascunho } from '../rascunho';
import { roteiroDoPalpite, VIBRA } from '../roteiro';
import type { NomeDoSom } from '../som';
import type { Tecla } from '../teclaFisica';
import { ESCREVA, faltamLetras, ULTIMA_TENTATIVA } from '../textos';
import { lancesDe, type Partida } from './regras';

/** O recado comum some sozinho (design, tela [2]). */
export const RECADO_MS = 2000;

export interface Andamento {
  estado: Partida;
  rascunho: Rascunho;
  /** Quantas casas de cada palpite já mostraram a dica (0 a 5). */
  mostradas: readonly number[];
  /** festa: a barra da vitória salta. folha: o resultado está no lugar do teclado. */
  fase: 'jogando' | 'festa' | 'folha';
  /** `n` muda a cada recado: o mesmo texto de novo é outro recado. */
  recado: { texto: string; n: number } | null;
  /** O que o leitor de tela fala agora: a resposta de cada palpite e os recados. */
  falado: { texto: string; n: number } | null;
  /** Quantas palavras já foram recusadas: a cada uma, o trilho vai e volta. */
  recusas: number;
}

export interface ControleDoAndamento {
  readonly atual: Andamento;
  assinar(aoMudar: () => void): () => void;
  /** Uma tecla, da tela ou do teclado físico: letra, 'apaga', 'limpa', 'tenta', 'esquerda' ou 'direita'. */
  tecla(tecla: Tecla): void;
  /** Tocar numa casa da linha da vez: escolhe a letra para corrigir. */
  casa(casa: number): void;
  /** A tela fechou: para tudo o que estava marcado. */
  parar(): void;
}

export interface OpcoesDoAndamento {
  partida: PartidaLocal<Partida>;
  /** Movimento reduzido agora (o sistema e a Config podem mudar no meio). */
  reduzido: () => boolean;
  tocar: (nome: NomeDoSom, emMs?: number) => void;
  vibrar: (padrao: number | readonly number[]) => void;
}

export function criarAndamento({ partida, reduzido, tocar, vibrar }: OpcoesDoAndamento): ControleDoAndamento {
  const ouvintes = new Set<() => void>();
  const esperas = new Set<ReturnType<typeof setTimeout>>();
  let fimDoRecado: ReturnType<typeof setTimeout> | undefined;

  const { estado } = partida.atual;
  // A que se retoma, e a que se reabre só para ver, já vêm prontas.
  let atual: Andamento = {
    estado,
    rascunho: EM_BRANCO,
    mostradas: estado.palpites.map(() => LETRAS),
    fase: estado.fim ? 'folha' : 'jogando',
    recado: null,
    falado: null,
    recusas: 0,
  };

  const mudar = (novo: Partial<Andamento>) => {
    atual = { ...atual, ...novo };
    for (const ouvinte of ouvintes) ouvinte();
  };

  /** Daqui a tanto; o que é para já acontece já, antes de a tela desenhar. */
  const depois = (ms: number, fazer: () => void) => {
    if (ms === 0) return fazer();
    const espera = setTimeout(() => {
      esperas.delete(espera);
      fazer();
    }, ms);
    esperas.add(espera);
  };

  const avisar = (texto: string) => {
    clearTimeout(fimDoRecado);
    fimDoRecado = setTimeout(() => mudar({ recado: null }), RECADO_MS);
    mudar({ recado: { texto, n: (atual.recado?.n ?? 0) + 1 }, falado: falar(texto) });
  };
  const falar = (texto: string) => ({ texto, n: (atual.falado?.n ?? 0) + 1 });

  const escreverCom = (rascunho: Rascunho, som: NomeDoSom | null) => {
    if (rascunho === atual.rascunho) return;
    if (som) tocar(som);
    mudar({ rascunho });
  };

  const tentar = () => {
    const letras = letrasDe(atual.rascunho);
    if (letras.length < LETRAS) return avisar(faltamLetras(letras.length));
    partida.enviar({ tipo: 'palpite', letras });
    const { estado, aviso } = partida.atual;
    if (aviso) {
      tocar('recusa');
      vibrar(VIBRA.recusa);
      mudar({ recusas: atual.recusas + 1 });
      return avisar(aviso.mensagem);
    }

    const linha = estado.palpites.length - 1;
    clearTimeout(fimDoRecado);
    const { dicas } = lancesDe(estado)[linha];
    // O recado que fica na tela também se ouve.
    const ultima = !estado.fim && linha === TENTATIVAS - 2 ? ` ${ULTIMA_TENTATIVA}.` : '';
    const falado = falar(lanceFalado(linha + 1, { grafia: grafia(letras), dicas }) + ultima);
    mudar({ estado, rascunho: EM_BRANCO, recado: null, falado, mostradas: [...atual.mostradas, 0] });

    const roteiro = roteiroDoPalpite(dicas, estado.fim, reduzido());
    for (const { nome, emMs } of roteiro.sons) tocar(nome, emMs);
    roteiro.casas.forEach((em, casa) => depois(em, () => mudar({ mostradas: atual.mostradas.map((n, i) => (i === linha ? casa + 1 : n)) })));
    if (roteiro.festaEm !== null) {
      depois(roteiro.festaEm, () => {
        vibrar(VIBRA.acerto);
        mudar({ fase: 'festa' });
      });
    }
    if (roteiro.folhaEm !== null) depois(roteiro.folhaEm, () => mudar({ fase: 'folha' }));
  };

  return {
    get atual() {
      return atual;
    },
    assinar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    tecla(tecla) {
      if (atual.estado.fim) return;
      if (tecla === 'tenta') return tentar();
      const { rascunho, som } = teclar(atual.rascunho, tecla);
      escreverCom(rascunho, som);
    },
    casa(casa) {
      if (!atual.estado.fim) escreverCom(tocarCasa(atual.rascunho, casa), null);
    },
    parar() {
      esperas.forEach(clearTimeout);
      esperas.clear();
      clearTimeout(fimDoRecado);
    },
  };
}

/**
 * O recado da vez: o que acabou de acontecer ou, sem nada novo, o que fica. `estreia`: ninguém jogou
 * ainda neste celular.
 */
export function recadoDaVez({ recado, estado, rascunho, mostradas }: Andamento, estreia: boolean): string | null {
  if (recado) return recado.texto;
  if (estado.fim) return null;
  if (estreia && !mostradas.length && !letrasDe(rascunho)) return ESCREVA;
  // Só depois que as dicas da 5ª aparecem: antes, é para elas que se olha.
  return mostradas.length === TENTATIVAS - 1 && mostradas.at(-1) === LETRAS ? ULTIMA_TENTATIVA : null;
}
