/** A contagem até a largada, em segundos inteiros, no relógio do servidor. Só no celular. */
export interface Cronometro {
  /** Olha a hora agora: ao ligar e quando o acerto do relógio pode ter mudado. */
  conferir(): void;
  parar(): void;
}

/** Os segundos que faltam, contando o que começou: 0 só quando chegou a hora. */
export const segundosAte = (quando: number, agora: number): number => Math.max(0, Math.ceil((quando - agora) / 1000));

/**
 * Avisa a cada segundo que passa até `quando`, no instante exato da virada. `antes` é o último avisado:
 * um salto maior que 1 é o app que voltou do fundo.
 */
export function criarCronometro(quando: number, agora: () => number, aoMudar: (segundos: number, antes: number | null) => void): Cronometro {
  let proximo: ReturnType<typeof setTimeout> | undefined;
  let visto: number | null = null;
  const conferir = () => {
    clearTimeout(proximo);
    const hora = agora();
    const segundos = segundosAte(quando, hora);
    if (segundos) proximo = setTimeout(conferir, quando - hora - (segundos - 1) * 1000);
    if (segundos === visto) return;
    const antes = visto;
    visto = segundos;
    aoMudar(segundos, antes);
  };
  return { conferir, parar: () => clearTimeout(proximo) };
}
