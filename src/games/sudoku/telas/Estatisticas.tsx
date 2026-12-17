/**
 * [16] Estatísticas por nível: resolvidos, sem ajudas, melhor (só sem ajudas) e média (de
 * todos). A semana do puzzle do dia é só um calendário. Nada aqui pune: sem taxa de vitória,
 * sem desistências, sem sequência de dias.
 */
import { Pontos } from '../componentes/Icone';
import { Topo } from '../componentes/Topo';
import { formatarTempo, nomeDoNivel } from '../consultas';
import { diasFeitos, mediaDoNivel, semanaDoDia, totais, type Estatisticas as Dados } from '../estatisticas';
import { NIVEIS } from '../motor/niveis';
import { CLASSE_DO_NIVEL } from './Partida';

interface Props {
  estatisticas: Dados;
  hoje: string;
  novoJogo: () => void;
  apagar: () => void;
  voltar: () => void;
}

const MARCA = { feito: '✓', nao: '·', hoje: '○', depois: '' } as const;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Estatisticas({ estatisticas, hoje, novoJogo, apagar, voltar }: Props) {
  const t = totais(estatisticas);
  const feitos = diasFeitos(estatisticas);
  const vazio = t.resolvidas === 0 && feitos === 0;
  return (
    <div className="sd-tela">
      <Topo titulo="Estatísticas" voltar={voltar} />
      {vazio ? (
        <div className="sd-vazio">
          <p>Nenhum puzzle resolvido ainda. Seus tempos vão aparecer aqui.</p>
          <button type="button" className="sd-botao sd-botao-principal" onClick={novoJogo}>
            Novo jogo
          </button>
        </div>
      ) : (
        <>
          <p className="sd-resumo">
            {plural(t.resolvidas, 'resolvido', 'resolvidos')} · {t.semAjudas} sem ajudas
          </p>
          <ul className="sd-lista">
            {NIVEIS.map((n) => {
              const d = estatisticas.niveis[n];
              const media = mediaDoNivel(d);
              return (
                <li key={n} className={`sd-cartao ${CLASSE_DO_NIVEL[n]}`}>
                  <span className="sd-nivel">
                    <Pontos nivel={n} />
                    {nomeDoNivel(n)}
                  </span>
                  {d.resolvidas ? (
                    <>
                      <span className="sd-cartao-texto">
                        {plural(d.resolvidas, 'resolvido', 'resolvidos')} · {d.semAjudas} sem ajudas
                      </span>
                      <span className="sd-cartao-texto">
                        {d.melhor !== null && `Melhor ${formatarTempo(d.melhor)} · `}
                        Média {formatarTempo(media ?? 0)}
                      </span>
                    </>
                  ) : (
                    <span className="sd-cartao-texto">Ainda não resolvido</span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <section className="sd-semana" aria-label="Puzzle do dia nesta semana">
        <h2 className="sd-rotulo">Puzzle do dia</h2>
        <ol>
          {semanaDoDia(estatisticas, hoje).map((d) => (
            <li key={d.data} data-marca={d.marca} aria-label={`${d.rotulo}: ${d.marca === 'feito' ? 'feito' : d.marca === 'hoje' ? 'hoje, ainda aberto' : d.marca === 'nao' ? 'não feito' : 'ainda vem'}`}>
              <span>{d.rotulo}</span>
              <b aria-hidden="true">{MARCA[d.marca]}</b>
            </li>
          ))}
        </ol>
        <p className="sd-resumo">{feitos === 1 ? '1 feito no total' : `${feitos} feitos no total`}</p>
      </section>
      {!vazio && (
        <button type="button" className="sd-link sd-link-discreto" onClick={apagar}>
          Apagar estatísticas
        </button>
      )}
    </div>
  );
}
