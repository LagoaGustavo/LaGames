/**
 * Quem está na mesa e quem está fora (design 7.4 e 7.6), para as regras e para a visão. A pausa é
 * calculada da presença, sem nada gravado no estado: a sala entrega quem está ○ e desde quando
 * (`Jogador.foraDesde`), e só conta como **fora** quem passou da tolerância de saída.
 */
import type { Jogador } from '../../core/sala/contrato';
import { TOLERANCIA_DE_SAIDA_MS, type EstadoDoTruco } from './tipos';

/**
 * Fora da sala de verdade: ○ há `TOLERANCIA_DE_SAIDA_MS` ou mais. Sem `foraDesde` (a sala não
 * sabe desde quando) ou sem o relógio, quem está ○ já conta como fora. Quem nem está na lista da
 * sala também.
 */
export function estaFora(jogador: Jogador | undefined, agora: number | undefined): boolean {
  if (!jogador) return true;
  if (jogador.conectado) return false;
  return jogador.foraDesde === undefined || agora === undefined || agora - jogador.foraDesde >= TOLERANCIA_DE_SAIDA_MS;
}

/** `estaFora` pelo id. */
export function idFora(id: string, jogadores: readonly Jogador[], agora: number | undefined): boolean {
  return estaFora(
    jogadores.find((j) => j.id === id),
    agora,
  );
}

/** ● agora (a condição do Começar e da Revanche, e de quem a fila pode sentar). */
export function conectado(id: string, jogadores: readonly Jogador[]): boolean {
  return jogadores.some((j) => j.id === id && j.conectado);
}

/**
 * O anfitrião: o primeiro da lista da sala (o criador é o primeiro) que está ● ou fora há menos
 * da tolerância. Um tropeço de rede não troca o anfitrião; 15 s fora, sim; voltando, o papel
 * volta. Sem ninguém assim, o primeiro da lista.
 */
export function anfitriao(jogadores: readonly Jogador[], agora: number | undefined): string | null {
  return (jogadores.find((j) => !estaFora(j, agora)) ?? jogadores[0])?.id ?? null;
}

/** O lugar de `id` na mesa, ou null se está assistindo. */
export function lugarDe(estado: EstadoDoTruco, id: string): number | null {
  const lugar = estado.lugares.indexOf(id);
  return lugar < 0 ? null : lugar;
}

/** Na partida, os lugares com o dono fora: enquanto houver algum, ninguém joga ([14]). */
export function esperando(estado: EstadoDoTruco, jogadores: readonly Jogador[], agora: number | undefined): number[] {
  if (estado.fase !== 'partida') return [];
  return estado.lugares.flatMap((id, lugar) => (id !== null && idFora(id, jogadores, agora) ? [lugar] : []));
}

/** Quem a fila pode sentar agora, na ordem: só quem está ● (quem está fora é pulado). Quem senta sai da fila. */
export function filaPresente(estado: EstadoDoTruco, jogadores: readonly Jogador[]): string[] {
  return estado.fila.filter((id) => conectado(id, jogadores));
}
