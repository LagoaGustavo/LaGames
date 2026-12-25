/** Os ícones da casa: traço grosso, como o da gravura. */
interface Desenho {
  traco: string;
  cheio?: string;
  bolas?: readonly (readonly [cx: number, cy: number, r: number])[];
  pontos?: readonly (readonly [cx: number, cy: number, r: number])[];
}

const DESENHOS = {
  voltar: { traco: 'M14.5 4.5L7 12L14.5 19.5' },
  avancar: { traco: 'M9.5 4.5L17 12L9.5 19.5' },
  pausa: { traco: 'M8 5V19M16 5V19' },
  desfazer: { traco: 'M9 4.5L4 9.5L9 14.5M4.5 9.5H14A5.5 5.5 0 0 1 14 20.5H9' },
  dica: { traco: 'M9.5 17.5C9.5 14.5 5.5 13.5 5.5 9A6.5 6.5 0 0 1 18.5 9C18.5 13.5 14.5 14.5 14.5 17.5ZM10 21H14' },
  folheto: {
    traco: 'M5.5 3.5H18.5V20.5H5.5Z',
    cheio: 'M12 7.5L13.4 10.6L16.5 12L13.4 13.4L12 16.5L10.6 13.4L7.5 12L10.6 10.6Z',
  },
  barras: { traco: 'M5 20V12M12 20V4M19 20V9' },
  ajuste: { traco: 'M4 7H11M17 7H20M4 17H7M13 17H20', bolas: [[14, 7, 2.7], [10, 17, 2.7]] },
  ajuda: { traco: 'M8 8.5C8 3 16.5 3 16.5 8.5C16.5 12 12.2 11.8 12.2 15.5', pontos: [[12.2, 20, 1.7]] },
  repetir: { traco: 'M19 12A7 7 0 1 1 16.5 6.6M17 2.5V7H12.5' },
  tempo: { traco: 'M12 7.5V12L15 14', bolas: [[12, 12, 8.5]] },
  embaralhar: { traco: 'M3 7H6.5C12 7 11.5 17 17 17H20.5M3 17H6.5C8.2 17 9.3 16 10.1 14.8M13.4 9.2C14.2 8 15.3 7 17 7H20.5M17.8 3.8L21 7L17.8 10.2M17.8 13.8L21 17L17.8 20.2' },
} as const satisfies Record<string, Desenho>;

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  const { traco, cheio, bolas = [], pontos = [] }: Desenho = DESENHOS[nome];
  return (
    <svg className="mj-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d={traco} />
      {cheio && <path className="mj-cheio" d={cheio} />}
      {bolas.map(([cx, cy, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} />
      ))}
      {pontos.map(([cx, cy, r]) => (
        <circle key={cx} className="mj-cheio" cx={cx} cy={cy} r={r} />
      ))}
    </svg>
  );
}
