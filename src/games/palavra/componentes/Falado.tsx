/**
 * Só para o leitor de tela: fala cada texto novo, sem aparecer. Fica sempre montado, porque uma região que
 * nasce já com o texto muitos leitores não falam. `n` muda: o mesmo texto é falado de novo.
 */
export function Falado({ falado }: { falado: { texto: string; n: number } | null }) {
  return (
    <p className="pl-so-leitor" role="status">
      {falado && <span key={falado.n}>{falado.texto}</span>}
    </p>
  );
}
