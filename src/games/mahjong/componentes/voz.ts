import { useCallback, useEffect, useRef } from 'react';

/** Uma frase que vem logo atrás da outra não a apaga: as duas são ditas juntas. */
const JUNTAS_MS = 800;

/** O que o leitor de tela diz sem ninguém perguntar. A região esvazia antes: a mesma frase duas vezes também é dita. */
export function useVoz() {
  const voz = useRef<HTMLParagraphElement>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);
  const ultima = useRef({ texto: '', em: -Infinity });
  /** `emSeguida`: completa o que acabou de ser dito. */
  const falar = useCallback((frase: string, emSeguida = false) => {
    const agora = performance.now();
    const texto = emSeguida && agora - ultima.current.em < JUNTAS_MS ? `${ultima.current.texto} ${frase}` : frase;
    ultima.current = { texto, em: agora };
    clearTimeout(relogio.current);
    if (voz.current) voz.current.textContent = '';
    relogio.current = setTimeout(() => {
      if (voz.current) voz.current.textContent = texto;
    }, 30);
  }, []);
  return { voz, falar };
}
