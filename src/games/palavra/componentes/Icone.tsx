/** Os ícones do jogo: SVG 24 × 24, traço de 2,2 px, na cor do texto. */
const RISCOS = {
  volta: 'M14.5 5.5 8 12l6.5 6.5',
  vai: 'M9.5 5.5 16 12l-6.5 6.5',
  ajuda: 'M9 9.2a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2.1M12 17.6v.1',
  menu: 'M5 7h14M5 12h14M5 17h14',
  menos: 'M6 12h12',
  mais: 'M6 12h12M12 6v12',
  apaga: 'M9 6h10a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H9l-5.5-6zM11.5 9.8l4.4 4.4m0-4.4-4.4 4.4',
};

export function Icone({ nome }: { nome: keyof typeof RISCOS }) {
  return (
    <svg className="pl-icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={RISCOS[nome]} />
    </svg>
  );
}
