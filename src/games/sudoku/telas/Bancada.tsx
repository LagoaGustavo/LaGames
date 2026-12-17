/**
 * Bancada (design 7.9; decisão 21): mede a geração neste celular, sem ferramenta.
 * Escondida atrás do `?bancada` no endereço. Roda N buscas por nível (sementes fixas, as
 * mesmas em todo celular) no Worker e, à parte, na tela (plano B), e mostra média, p90,
 * p99 e máximo, com a calibração antes e depois. "Copiar os números" leva tudo em texto.
 */
import { useEffect, useReducer, useRef, useState } from 'react';
import type { Kit } from '../../../core/jogo';
import { calibrar, linhasDaMedicao, sementeDaBancada, textoDaBancada, type Lugar, type Medicao } from '../bancada';
import { rodarNaTela, type Fabrica } from '../fabrica';
import { criarBusca } from '../motor/gerador';
import { ALGORITMO, CRITERIOS, NIVEIS } from '../motor/niveis';

const PADRAO = 30;

function cabecalho(n: number): string[] {
  const nucleos = navigator.hardwareConcurrency ? `, ${navigator.hardwareConcurrency} núcleos` : '';
  return [
    `Bancada do Sudoku · LaGames ${__VERSAO__} · algoritmo ${ALGORITMO}`,
    `${new Date().toLocaleString('pt-BR')} · ${n} buscas por nível${nucleos}`,
    navigator.userAgent,
  ];
}

export function Bancada({ kit, fabrica }: { kit: Kit; fabrica: Fabrica }) {
  const [n, setN] = useState(PADRAO);
  const [medicoes, setMedicoes] = useState<Medicao[]>([]);
  const [progresso, setProgresso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const parar = useRef(false);
  const texto = useRef<HTMLTextAreaElement>(null);
  const [, redesenhar] = useReducer((x: number) => x + 1, 0);

  useEffect(() => fabrica.assinar(redesenhar), [fabrica]);
  useEffect(
    () => () => {
      parar.current = true;
    },
    [],
  );

  async function medir(lugar: Lugar) {
    parar.current = false;
    setErro(null);
    setCopiado(false);
    const porNivel: Medicao['porNivel'] = {};
    setProgresso('Calibrando…');
    await new Promise((ok) => setTimeout(ok, 50)); // deixa a tela mostrar o progresso
    const antes = calibrar();
    try {
      for (const nivel of NIVEIS) {
        const tempos: number[] = (porNivel[nivel] = []);
        for (let k = 0; k < n; k++) {
          if (parar.current) throw new Error('Parado.');
          setProgresso(`${lugar === 'worker' ? 'Worker' : 'Tela'} · ${CRITERIOS[nivel].nome}: ${k + 1} de ${n}`);
          const semente = sementeDaBancada(nivel, k);
          if (lugar === 'worker') {
            tempos.push((await fabrica.gerador.gerar({ nivel, semente })).ms);
          } else {
            const inicio = performance.now();
            await rodarNaTela(criarBusca(nivel, semente), undefined, () => parar.current);
            tempos.push(performance.now() - inicio);
          }
        }
      }
      const depois = calibrar();
      const rodouEm = lugar === 'tela' ? 'tela' : fabrica.gerador.onde;
      setMedicoes((atuais) => [...atuais.filter((m) => m.lugar !== lugar), { lugar, rodouEm, porNivel, calibracao: { antes, depois } }]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setProgresso(null);
    }
  }

  const textoCompleto = textoDaBancada(cabecalho(n), medicoes);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoCompleto);
      setCopiado(true);
    } catch {
      texto.current?.select(); // sem permissão: deixa selecionado para copiar à mão
    }
  }

  const { niveis, dia } = fabrica.estoque;
  const medindo = progresso !== null;

  return (
    <div className="tela">
      <header className="tela-topo">
        <button className="botao-voltar" type="button" aria-label="Voltar" onClick={kit.sair}>
          ←
        </button>
        <h1>Bancada do Sudoku</h1>
      </header>
      <main className="tela-conteudo">
        <p className="explicacao">
          Gerador: {fabrica.gerador.onde === 'worker' ? 'Worker' : 'na tela (o Worker falhou)'} · Estoque:{' '}
          {NIVEIS.map((nivel) => (niveis[nivel] ? CRITERIOS[nivel].nome : null))
            .filter(Boolean)
            .join(', ') || 'vazio'}
          {dia ? ` · dia ${dia.data} (${CRITERIOS[dia.nivel].nome})` : ''}
        </p>

        <label className="campo">
          Buscas por nível
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            value={n}
            disabled={medindo}
            onChange={(e) => setN(Math.max(1, Math.min(500, Math.floor(Number(e.target.value)) || 1)))}
          />
        </label>

        {medindo ? (
          <>
            <p aria-live="polite">{progresso}</p>
            <button className="botao" type="button" onClick={() => (parar.current = true)}>
              Parar
            </button>
          </>
        ) : (
          <>
            <button className="botao botao-principal" type="button" onClick={() => medir('worker')}>
              Medir no Worker
            </button>
            <button className="botao" type="button" onClick={() => medir('tela')}>
              Medir o plano B (na tela)
            </button>
            <button className="botao" type="button" onClick={() => fabrica.repor()}>
              Encher o estoque
            </button>
          </>
        )}

        {erro && <p className="aviso-erro">{erro}</p>}

        {medicoes.map((m) => (
          <pre key={m.lugar} style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
            {linhasDaMedicao(m).join('\n')}
          </pre>
        ))}

        {medicoes.length > 0 && (
          <>
            <button className="botao botao-principal" type="button" onClick={copiar}>
              {copiado ? 'Copiado!' : 'Copiar os números'}
            </button>
            <textarea ref={texto} readOnly rows={8} value={textoCompleto} style={{ width: '100%', fontSize: 12 }} />
          </>
        )}
      </main>
    </div>
  );
}
