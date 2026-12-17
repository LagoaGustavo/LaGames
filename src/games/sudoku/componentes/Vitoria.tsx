/**
 * [14] O cartão da vitória, calmo: tempo (mesmo com o cronômetro escondido), nível, o recorde
 * (só sem ajudas), as ajudas sem punir, a ordem das caixas e a técnica mais difícil que o
 * puzzle pedia. Ele sobe depois da celebração "Folha concluída" (5.4; CSS) e os botões
 * ignoram toques até `liberadoEm` (300 ms depois de o cartão aparecer: um toque no
 * tabuleiro não vira "Próximo"). Recorde novo: o som `recorde`.
 */
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { ajudasUsadas, formatarTempo, nomeDoNivel, ordemDasCaixas } from '../consultas';
import { ehRecordeNovo, textoDoRecorde, type Estatisticas } from '../estatisticas';
import { focoPerdido } from '../foco';
import { avaliar } from '../motor/avaliador';
import { lerGrade } from '../motor/geometria';
import type { Nivel } from '../motor/tecnicas';
import { dataDoDiario, type EstadoDoSudoku } from '../regras';
import { tocar } from '../som';
import { dataPorExtenso, tecnicaNaFrase } from '../textos';
import { Pontos } from './Icone';

const ESPERA_MS = 300;

interface Props {
  estado: EstadoDoSudoku;
  estatisticas: Estatisticas;
  novaPartida: (nivel: Nivel) => void;
  escolherNivel: () => void;
  voltarAoInicio: () => void;
  /** Os botões aceitam toques a partir daqui (performance.now); 0: 300 ms depois de montar. */
  liberadoEm?: number;
  /** Quando tocar o som do recorde (performance.now), se houver recorde novo. */
  recordeEm?: number | null;
}

export function Vitoria({ estado, estatisticas, novaPartida, escolherNivel, voltarAoInicio, liberadoEm = 0, recordeEm = null }: Props) {
  const nascido = useRef(performance.now());
  const depois = (f: () => void) => () => {
    const agora = performance.now();
    if (agora - nascido.current >= ESPERA_MS && agora >= liberadoEm) f();
  };
  // As estatísticas chegam logo depois do fim: o recorde novo toca uma vez.
  const recordeNovo = ehRecordeNovo(estatisticas, estado);
  const tocou = useRef(false);
  useEffect(() => {
    if (!recordeNovo || recordeEm === null || tocou.current) return;
    tocou.current = true;
    tocar('recorde', { emMs: Math.max(0, recordeEm - performance.now()) });
  }, [recordeNovo, recordeEm]);
  // O teclado e as ferramentas somem no fim: o foco, se ficou perdido, vai para o botão principal
  // quando ele passa a aceitar toques (teclado físico e leitor de tela não ficam sem lugar).
  const principal = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const espera = Math.max(ESPERA_MS, liberadoEm - performance.now());
    const t = setTimeout(() => {
      // Também do tabuleiro: com a partida acabada, o lugar do teclado é o cartão.
      const ativo = document.activeElement;
      if (focoPerdido(ativo) || ativo?.closest('.sd-tab')) principal.current?.focus({ preventScroll: true });
    }, espera);
    return () => clearTimeout(t);
  }, [liberadoEm]);
  const nome = nomeDoNivel(estado.nivel);
  const dia = dataDoDiario(estado);
  // A técnica mais difícil: o avaliador refaz o caminho (uma vez, alguns ms).
  const teto = useMemo(() => avaliar(lerGrade(estado.pistas)).teto, [estado.pistas]);
  const recorde = textoDoRecorde(estatisticas, estado);

  return (
    <div className="sd-folha sd-resultado sd-vitoria">
      <div className="sd-vitoria-topo">
        <p className={dia ? 'sd-resolvido sd-resolvido-dia' : 'sd-resolvido'}>{dia ? 'Puzzle do dia feito!' : 'Resolvido!'}</p>
        <span className="sd-nivel">
          <Pontos nivel={estado.nivel} />
          {nome}
        </span>
      </div>
      <p className="sd-resultado-tempo">{formatarTempo(estado.fim?.tempo ?? 0)}</p>
      {recorde && <p className="sd-recorde">{recorde}</p>}
      <ResumoDaPartida
        ajudas={ajudasUsadas(estado.ajudas)}
        ordem={ordemDasCaixas(estado)}
        tecnica={teto && tecnicaNaFrase(teto)}
        dia={dia}
      />
      {dia ? (
        <button ref={principal} type="button" className="sd-botao sd-botao-principal" onClick={depois(escolherNivel)}>
          Jogar um puzzle normal
        </button>
      ) : (
        <button ref={principal} type="button" className="sd-botao sd-botao-principal" onClick={depois(() => novaPartida(estado.nivel))}>
          Próximo {nome}
        </button>
      )}
      <div className="sd-vitoria-botoes">
        {!dia && (
          <button type="button" className="sd-link" onClick={depois(escolherNivel)}>
            Mudar nível
          </button>
        )}
        <button type="button" className="sd-link" onClick={depois(voltarAoInicio)}>
          Início
        </button>
      </div>
    </div>
  );
}

export { focoPerdido };

/** As ajudas, a técnica, a data do dia e a ordem das caixas (também no cartão do dia, só para ver). */
export function ResumoDaPartida({ ajudas, ordem, tecnica, dia }: { ajudas: readonly string[]; ordem: readonly number[]; tecnica: string | null; dia: string | null }) {
  return (
    <div className="sd-vitoria-linhas">
      <p>
        {ajudas.length ? `Com ajudas: ${ajudas.join(', ')}` : 'Sem ajudas'}
        {tecnica && (
          <>
            <br />
            Este puzzle pedia: {tecnica}.
          </>
        )}
        {dia && (
          <span className="sd-vitoria-data">
            <br />
            {dataPorExtenso(dia)} · o próximo sai amanhã.
          </span>
        )}
      </p>
      <div className="sd-ordem" role="img" aria-label="Ordem em que as caixas foram completadas">
        {ordem.map((n, cx) => (
          <span key={cx} style={{ '--ordem': n } as CSSProperties}>
            {n || ''}
          </span>
        ))}
      </div>
    </div>
  );
}
