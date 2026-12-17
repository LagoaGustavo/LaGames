/** Ícones do caderno (design 2.8): SVG 24×24, traço de 2 px, `currentColor`. */
const DESENHOS = {
  desfazer: (
    <>
      <path d="M9 7 4 12l5 5" />
      <path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -6)" />
    </>
  ),
  refazer: (
    <>
      <path d="m15 7 5 5-5 5" />
      <path d="M20 12H10a6 6 0 0 0 0 12h2" transform="translate(0 -6)" />
    </>
  ),
  apagar: (
    <>
      <path d="m7 21-4-4 11-11 7 7-8 8z" />
      <path d="M8.5 10.5l7 7" />
      <path d="M11 21h10" />
    </>
  ),
  lapis: (
    <>
      <path d="M4 20l1-5L16 4l4 4L9 19z" />
      <path d="M13.5 6.5l4 4" />
      <path d="M4 20l5-1" />
    </>
  ),
  dica: (
    <>
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </>
  ),
  pausa: <path d="M9 5v14M15 5v14" />,
  fechar: <path d="M6 6l12 12M18 6 6 18" />,
  voltar: <path d="M19 12H5M11 6l-6 6 6 6" />,
};

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="sd-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {DESENHOS[nome]}
    </svg>
  );
}

/** Os pontos do nível, desenhados (a fonte não tem ● nem ○). */
export function Pontos({ nivel }: { nivel: number }) {
  return (
    <span className="sd-pontos" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} data-cheio={n <= nivel || undefined} />
      ))}
    </span>
  );
}
