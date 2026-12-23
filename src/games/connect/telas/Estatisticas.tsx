import { useState } from 'react';
import { Barra, NomeDoNivel } from '../componentes/Comuns';
import { daFase, type Estatisticas as Dados } from '../estatisticas';
import { TAMANHOS, type Tamanho } from '../motor/geometria';
import { niveisDe } from '../motor/niveis';
import { formatarTempo } from '../regras';

export function Estatisticas({ dados, tamanho, voltar }: { dados: Dados; tamanho: Tamanho; voltar: () => void }) {
  const [n, setN] = useState(tamanho);
  const prontos = Object.values(dados.fases).reduce((soma, f) => soma + f.prontos, 0);
  const dias = Object.keys(dados.dias).length;
  return (
    <div className="cn-tela">
      <Barra titulo="Estatísticas" voltar={voltar} />
      <div className="cn-dois">
        <p className="cn-total">
          <b>{prontos}</b> {prontos === 1 ? 'piso pronto' : 'pisos prontos'}
        </p>
        <p className="cn-total">
          <b>{dias}</b> {dias === 1 ? 'desafio do dia' : 'desafios do dia'}
        </p>
      </div>
      <div className="cn-tamanhos cn-so-texto" role="group" aria-label="Tamanho">
        {TAMANHOS.map((t) => (
          <button key={t} type="button" aria-pressed={t === n} onClick={() => setN(t)}>
            {t}×{t}
          </button>
        ))}
      </div>
      <table className="cn-tabela">
        <thead>
          <tr>
            <th scope="col">Nível</th>
            <th scope="col">Prontos</th>
            <th scope="col">Melhor tempo</th>
          </tr>
        </thead>
        <tbody>
          {niveisDe(n).map((v) => {
            const f = daFase(dados, n, v);
            return (
              <tr key={v}>
                <th scope="row">
                  <NomeDoNivel nivel={v} />
                </th>
                <td>{f.prontos}</td>
                <td>{f.melhor === null ? '–' : formatarTempo(f.melhor)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="cn-nota">O melhor tempo só conta sem dica.</p>
    </div>
  );
}
