/** O que vale como palpite e como se escreve. Sempre por chave: a palavra sem acento e com ç = c. */
import { lerAceitas } from './leitor';

let aceitas: Map<string, string> | null = null;

/** Abre a lista, uma vez só. O `abrirSolo` chama ao entrar: a primeira conferência fica instantânea. */
export function abrirDicionario(): ReadonlyMap<string, string> {
  return (aceitas ??= lerAceitas());
}

export function existe(chave: string): boolean {
  return abrirDicionario().has(chave);
}

/** A grafia certa: "lapis" → "lápis". Palavra que saiu da lista depois de jogada: a própria chave. */
export function grafia(chave: string): string {
  return abrirDicionario().get(chave) ?? chave;
}
