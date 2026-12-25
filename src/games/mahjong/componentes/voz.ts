import { useCallback, useEffect, useRef } from 'react';

/** O que o leitor de tela diz sem ninguém perguntar. A região esvazia antes: a mesma frase duas vezes também é dita. */
export function useVoz() {
  const voz = useRef<HTMLParagraphElement>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);
  const falar = useCallback((frase: string) => {
    clearTimeout(relogio.current);
    if (voz.current) voz.current.textContent = '';
    relogio.current = setTimeout(() => {
      if (voz.current) voz.current.textContent = frase;
    }, 30);
  }, []);
  return { voz, falar };
}
