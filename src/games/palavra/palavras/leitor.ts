// Abre a lista compacta de aceitas.ts. GERADO por ferramentas/palavra/gerar.mjs.
import { ACEITAS_COMPACTAS } from './aceitas';

/** A palavra sem acento e com ç = c: o que se digita e o que se compara. */
export const chave = (palavra: string): string =>
  palavra
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Mapa de chave para a grafia que se mostra: "lapis" → "lápis". Abra uma vez só e guarde. */
export function lerAceitas(): Map<string, string> {
  const aceitas = new Map<string, string>();
  for (const grupo of ACEITAS_COMPACTAS.trim().split(/\s+/)) {
    const final = grupo.slice(0, 3);
    for (let i = 3; i < grupo.length; i += 2) {
      const palavra = grupo.slice(i, i + 2) + final;
      aceitas.set(chave(palavra), palavra);
    }
  }
  return aceitas;
}
