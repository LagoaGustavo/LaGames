const DESENHOS = {
  voltar: 'M15 5l-7 7 7 7',
  avancar: 'M9 5l7 7-7 7',
  pausa: 'M8 5v14M16 5v14',
  desfazer: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10',
  refazer: 'M15 7l5 5-5 5M20 12H10a5 5 0 0 0 0 10',
  dica: 'M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0v1h-7z',
  recomecar: 'M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4',
} as const;

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="cn-icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}
