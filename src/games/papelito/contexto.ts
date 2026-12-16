import { createContext, useContext } from 'react';
import type { Jogador } from '../../core/sala/contrato';
import type { Preferencias } from './preferencias';
import { ordemAtiva, quemDaADica, turnoAtual, type AcaoDoPapelito, type EstadoDoPapelito, type JogadorDoPapelito } from './regras';

/**
 * O papel de quem olha esta tela (docs/fase-3-papelito.md, seção 5):
 * - `dica`: quem dá (ou deu, no resumo) a dica; no modo um celular, sempre (quem segura pode tudo);
 * - `adivinha`: do time da vez;
 * - `fiscaliza`: de outro time (e, fora da chamada, do turno e do resumo, qualquer participante);
 * - `assiste`: está na sala mas não nesta partida (entrou depois do pote fechado).
 */
export type Papel = 'dica' | 'adivinha' | 'fiscaliza' | 'assiste';

/** O que toda tela do Papelito recebe. */
export interface ContextoDoPapelito {
  /** No modo vários celulares, a visão (o estado com o que eu não posso ver escondido). */
  estado: EstadoDoPapelito;
  /**
   * Aplica uma ação; devolve se ela foi aceita (recusada, vira aviso na tela).
   * Na sala devolve sempre true: a recusa chega depois, como aviso da sala.
   */
  enviar: (acao: AcaoDoPapelito) => boolean;
  preferencias: Preferencias;
  mudarPreferencias: (mudanca: Partial<Preferencias>) => void;
  /** Abre a pausa; no meio do turno, pausa o turno (na sala, para todos). */
  abrirPausa: () => void;
  /** A pausa está aberta (a chamada cancela o 3·2·1). */
  pausado: boolean;
  sair: () => void;
  movimentoReduzido: boolean;
  /** Cada um no seu celular (kit.sala). */
  online: boolean;
  /** Meu id ('local' no modo um celular). */
  eu: string;
  /** Id do anfitrião da sala (null no modo um celular). */
  anfitriao: string | null;
  papel: Papel;
  /** Quem está na sala, com a presença ●/○ (vazio no modo um celular). */
  sala: readonly Jogador[];
  /** Relógio para os cronômetros: o do servidor na sala (Date.now() + ajuste), o do celular no modo local. */
  agora: () => number;
}

export const Contexto = createContext<ContextoDoPapelito | null>(null);

export function usePapelito(): ContextoDoPapelito {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('usePapelito fora do Papelito');
  return contexto;
}

/** O papel de `eu` no estado (ou visão) atual, numa partida na sala. */
export function papelNaSala(estado: EstadoDoPapelito, eu: string): Papel {
  const fase = estado.fase.tipo;
  if (fase !== 'preparando' && !estado.jogadores.some((j) => j.id === eu)) return 'assiste';
  if (quemDaADica(estado) === eu) return 'dica';
  const meuTime = estado.jogadores.find((j) => j.id === eu)?.time;
  const daVez = fase === 'resumo' ? turnoAtual(estado)?.time : fase === 'chamada' || fase === 'turno' ? ordemAtiva(estado)[estado.vez] : undefined;
  return daVez !== undefined && meuTime === daVez ? 'adivinha' : 'fiscaliza';
}

/** Eu posso fazer o que é do anfitrião (no modo um celular, sempre). */
export function souAnfitriao(contexto: ContextoDoPapelito): boolean {
  return !contexto.online || contexto.anfitriao === contexto.eu;
}

/** O nome de alguém da sala (ou da partida), para "Esperando Fulano". */
export function nomeNaSala(contexto: ContextoDoPapelito, id: string | null): string {
  if (!id) return '?';
  return contexto.sala.find((j) => j.id === id)?.nome ?? contexto.estado.jogadores.find((j: JogadorDoPapelito) => j.id === id)?.nome ?? '?';
}

/** Está na sala e conectado (no modo um celular, todo mundo está "presente"). */
export function presente(contexto: ContextoDoPapelito, id: string): boolean {
  if (!contexto.online) return true;
  return contexto.sala.some((j) => j.id === id && j.conectado);
}
