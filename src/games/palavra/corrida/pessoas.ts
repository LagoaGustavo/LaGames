/** Quem comanda e quem larga: a mesma conta no servidor, que decide, e na tela, que mostra. Puro. */
import type { Jogador } from '../../../core/sala/contrato';

/** Quem comanda: a primeira pessoa conectada, na ordem de chegada à sala (como no Papelito). */
export function quemComanda(jogadores: readonly Jogador[]): string | null {
  return jogadores.find((j) => j.conectado)?.id ?? null;
}

/** Quem está na sala e não escolheu só assistir: é quem larga com o "Começar". */
export function quemLarga(jogadores: readonly Jogador[], soAssistem: readonly string[]): string[] {
  return jogadores.filter((j) => j.conectado && !soAssistem.includes(j.id)).map((j) => j.id);
}
