import { useRef } from 'react';
import { Icone, Pagina } from '../componentes/Comuns';
import { Miniatura } from '../componentes/Desenhos';
import type { Historico } from '../historico';
import { PRIMEIRO_DIA, diasDoMes } from '../motor/desafio';
import { decodificarGrade } from '../motor/grade';
import { diaFalado, mesEAno, plural, vaosDoMes } from '../textos';

interface Props {
  historico: Historico;
  hoje: string;
  /** "2026-12". */
  mes: string;
  /** O dia que está pela metade. */
  comecado: string | null;
  mudarMes: (mes: string) => void;
  abrir: (data: string) => void;
  voltar: () => void;
}

const dois = (n: number) => String(n).padStart(2, '0');

export function MeusDias({ historico, hoje, mes, comecado, mudarMes, abrir, voltar }: Props) {
  const [ano, m] = mes.split('-').map(Number);
  const vizinho = (passo: number) => {
    const d = new Date(ano, m - 1 + passo, 1);
    return `${d.getFullYear()}-${dois(d.getMonth() + 1)}`;
  };
  const titulo = useRef<HTMLHeadingElement>(null);
  const limite = { [-1]: PRIMEIRO_DIA.slice(0, 7), 1: hoje.slice(0, 7) };
  const virar = (passo: -1 | 1) => {
    const destino = vizinho(passo);
    mudarMes(destino);
    // A seta some no último mês: o foco não pode sumir com ela.
    if (destino === limite[passo]) titulo.current?.focus({ preventScroll: true });
  };
  const seta = (passo: -1 | 1, serve: boolean) => (
    <button type="button" className="cz-ic" aria-label={passo < 0 ? 'Mês anterior' : 'Próximo mês'} disabled={!serve} onClick={() => virar(passo)}>
      <Icone nome={passo < 0 ? 'voltar' : 'avancar'} />
    </button>
  );
  const totais = [
    [historico.cirandas, 'ciranda', 'cirandas'],
    [historico.palavras, 'palavra', 'palavras'],
    [historico.extras, 'extra', 'extras'],
  ] as const;
  return (
    <Pagina titulo="Meus dias" voltar={voltar}>
      <div className="cz-somas">
        {totais.map(([n, um, varios]) => (
          <div key={um}>
            <b>{n.toLocaleString('pt-BR')}</b> <small>{plural(n, um, varios)}</small>
          </div>
        ))}
      </div>
      <div className="cz-mes">
        {seta(-1, mes > limite[-1])}
        <h2 ref={titulo} tabIndex={-1} aria-live="polite">{mesEAno(ano, m)}</h2>
        {seta(1, mes < limite[1])}
      </div>
      <div className="cz-dias">
        {[...'STQQSSD'].map((d, i) => (
          <span key={i} aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: diasDoMes(ano, m) }, (_, i) => {
          const data = `${mes}-${dois(i + 1)}`;
          const feito = historico.dias[data];
          const grade = feito && decodificarGrade(feito.grade);
          const metade = !feito && data === comecado;
          return (
            <button
              key={data}
              type="button"
              className={['cz-dia', feito && 'cz-feito', metade && 'cz-metade', data === hoje && 'cz-hoje'].filter(Boolean).join(' ')}
              style={i ? undefined : { gridColumnStart: vaosDoMes(ano, m) + 1 }}
              disabled={!feito && !metade && (data > hoje || data < PRIMEIRO_DIA)}
              aria-label={diaFalado(data, hoje, feito ? 'pronto' : metade ? 'pela metade' : 'em aberto')}
              onClick={() => abrir(data)}
            >
              {i + 1}
              {grade && <Miniatura grade={grade} />}
            </button>
          );
        })}
      </div>
      <p className="cz-nota">Toque num dia para jogar.</p>
    </Pagina>
  );
}
