/**
 * Meu quintal: o mês, com a miniatura de cada desafio feito. Dia em aberto não é cobrado: só
 * continua ali para jogar, desde o primeiro dia do jogo.
 */
import { useState } from 'react';
import { Barra } from '../componentes/Comuns';
import { Icone } from '../componentes/Icone';
import { Miniatura } from '../componentes/Miniatura';
import type { Estatisticas } from '../estatisticas';
import { PRIMEIRO_DIA, diasDoMes } from '../motor/desafio';
import { decodificar } from '../motor/geometria';
import { diaEMes, mesEAno, vaosDoMes } from '../textos';

interface Props {
  estatisticas: Estatisticas;
  hoje: string;
  /** O mês a mostrar primeiro ('AAAA-MM'), para voltar ao mesmo lugar. */
  mes: string;
  /** O desafio pela metade, se houver. */
  andamento: string | null;
  mudarMes: (mes: string) => void;
  abrir: (data: string) => void;
  voltar: () => void;
}

const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const dois = (v: number) => String(v).padStart(2, '0');

function outroMes(mes: string, passo: number): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + m - 1 + passo;
  return `${Math.floor(total / 12)}-${dois((total % 12) + 1)}`;
}

export function Quintal({ estatisticas, hoje, mes, andamento, mudarMes, abrir, voltar }: Props) {
  const [visto, setVisto] = useState(mes);
  const [ano, numero] = visto.split('-').map(Number);
  const feitos = Object.keys(estatisticas.dias).sort();
  // Um relógio acertado para trás pode ter deixado dias feitos fora do intervalo: continuam visíveis.
  const primeiro = [PRIMEIRO_DIA, hoje, ...feitos].reduce((a, b) => (a < b ? a : b)).slice(0, 7);
  const ultimo = [hoje, ...feitos].reduce((a, b) => (a > b ? a : b)).slice(0, 7);
  const ir = (passo: number) => {
    const novo = outroMes(visto, passo);
    setVisto(novo);
    mudarMes(novo);
  };

  return (
    <div className="cn-tela">
      <Barra titulo="Meu quintal" voltar={voltar} />
      <div className="cn-mes">
        <button type="button" className="cn-botao-icone" aria-label="Mês anterior" disabled={visto <= primeiro} onClick={() => ir(-1)}>
          <Icone nome="voltar" />
        </button>
        <h2 aria-live="polite">{mesEAno(ano, numero)}</h2>
        <button type="button" className="cn-botao-icone" aria-label="Próximo mês" disabled={visto >= ultimo} onClick={() => ir(1)}>
          <Icone nome="avancar" />
        </button>
      </div>
      <div className="cn-calendario">
        {SEMANA.map((d, i) => (
          <span key={i} className="cn-semana" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: vaosDoMes(ano, numero) }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: diasDoMes(ano, numero) }, (_, i) => {
          const data = `${visto}-${dois(i + 1)}`;
          const feito = estatisticas.dias[data];
          const lida = feito && decodificar(feito.fase);
          const aberto = data >= PRIMEIRO_DIA && data <= hoje;
          if (!lida && !aberto) {
            return (
              <span key={data} className="cn-dia">
                <span className="cn-dia-chao" />
                {i + 1}
              </span>
            );
          }
          const situacao = lida ? 'pronto' : data === andamento ? 'pela metade' : 'em aberto';
          return (
            <button
              key={data}
              type="button"
              className={`cn-dia${lida ? '' : ' cn-aberto'}${data === hoje ? ' cn-hoje' : ''}${data === andamento ? ' cn-metade' : ''}`}
              aria-label={`${diaEMes(data)}${data === hoje ? ', hoje' : ''}: ${situacao}`}
              onClick={() => abrir(data)}
            >
              <span className="cn-dia-chao">{lida && <Miniatura n={lida.n} solucao={lida.solucao} rotulo="" />}</span>
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="cn-nota cn-rodape">Toque num piso para vê-lo grande. Os dias em aberto continuam aqui para jogar quando quiser.</p>
    </div>
  );
}
