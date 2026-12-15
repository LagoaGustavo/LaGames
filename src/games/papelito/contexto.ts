import { createContext, useContext } from 'react';
import type { Preferencias } from './preferencias';
import type { AcaoDoPapelito, EstadoDoPapelito } from './regras';

/** O que toda tela do Papelito recebe. */
export interface ContextoDoPapelito {
  estado: EstadoDoPapelito;
  /** Aplica uma ação; devolve se ela foi aceita (recusada, vira aviso na tela). */
  enviar: (acao: AcaoDoPapelito) => boolean;
  preferencias: Preferencias;
  mudarPreferencias: (mudanca: Partial<Preferencias>) => void;
  abrirPausa: () => void;
  /** A pausa está aberta (a chamada cancela o 3·2·1). */
  pausado: boolean;
  sair: () => void;
  movimentoReduzido: boolean;
}

export const Contexto = createContext<ContextoDoPapelito | null>(null);

export function usePapelito(): ContextoDoPapelito {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('usePapelito fora do Papelito');
  return contexto;
}
