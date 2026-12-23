/**
 * A partida: o tabuleiro manda. Ele tem lugar fixo; tudo o que muda (recado, ferramentas, dica,
 * cartão do fim) acontece na área de baixo.
 *
 * Cada jogada passa pelas regras (partida-local) e é salva depois do traço. O tempo corre só com a
 * partida na tela.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { criarPartidaLocal } from '../../../core/partida-local';
import { usePartidaLocal } from '../../../core/react';
import { liberarTela, manterTelaAcesa } from '../../../core/telaAcesa';
import { Linha, NomeDoNivel } from '../componentes/Comuns';
import { Icone } from '../componentes/Icone';
import { Tabuleiro, type Selecao } from '../componentes/Tabuleiro';
import { bateuRecorde, daFase, type Estatisticas } from '../estatisticas';
import { focoPerdido } from '../foco';
import { situacao, type Situacao } from '../gesto';
import { nomeDaCor } from '../motor/cores';
import { darDica, type Dica } from '../motor/dica';
import type { Preferencias } from '../preferencias';
import { chaveDaDica, degrauVisto, faseDoEstado, formatarTempo, regrasDoConnect, rotuloDaFase, solucaoDe, tempoDe, type AcaoDoConnect, type EstadoDoConnect } from '../regras';
import { som } from '../som';
import { diaEMes, recadoDaPartida, textoDasDicas } from '../textos';

interface Props {
  inicio: EstadoDoConnect;
  hoje: string;
  preferencias: Preferencias;
  estatisticas: Estatisticas;
  reduzido: boolean;
  /** A Config ou o Como jogar estão por cima (abertos da pausa). */
  coberta: boolean;
  salvar: (e: EstadoDoConnect) => void;
  definirVoltar: (f: (() => void) | null) => void;
  proxima: () => void;
  livre: () => void;
  quintal: () => void;
  sair: () => void;
  config: () => void;
  comoJogar: () => void;
}

const FESTA_MS = 1600;
type Degrau = 1 | 2 | 3;

export function Partida(p: Props) {
  const { inicio, salvar, definirVoltar, sair, coberta } = p;
  const [partida] = useState(() => criarPartidaLocal(regrasDoConnect, { retomar: inicio, aoMudar: salvar }));
  const { estado } = usePartidaLocal(partida);
  const enviar = useCallback((acao: AcaoDoConnect) => partida.enviar(acao), [partida]);
  const fase = useMemo(() => faseDoEstado(inicio), [inicio]);

  const [pausada, setPausada] = useState(false);
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const [dica, setDica] = useState<{ dica: Dica; degrau: Degrau } | null>(null);
  const [conta, setConta] = useState<Situacao>(() => situacao(fase, inicio.caminhos));
  const [riscando, setRiscando] = useState(false);
  const [ultima, setUltima] = useState(0);
  const pronto = estado.fim !== null;
  // A festa começa na mesma passada em que o piso fica pronto: o cartão nunca aparece antes dela.
  const [festaAcabou, setFestaAcabou] = useState(false);
  const festa = pronto && !festaAcabou;

  /* --- O tempo: corre só com a partida à vista --- */
  const parada = pausada || coberta || pronto;
  useEffect(() => {
    if (parada) return;
    const conferir = () => {
      if (document.visibilityState === 'visible') {
        enviar({ tipo: 'continuar' });
        void manterTelaAcesa();
      } else enviar({ tipo: 'pausar' });
    };
    const acordar = () => void manterTelaAcesa();
    conferir();
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('pointerdown', acordar, true);
    return () => {
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('pointerdown', acordar, true);
      if (!partida.atual.estado.fim) enviar({ tipo: 'pausar' });
      liberarTela();
    };
  }, [parada, enviar, partida]);

  /* --- Jogadas --- */
  const contar = useCallback((s: Situacao, noGesto: boolean) => {
    setConta(s);
    setRiscando(noGesto);
  }, []);
  // Tudo o que muda os caminhos sem ser o dedo (desfazer, dica) refaz a conta aqui.
  useEffect(() => contar(situacao(fase, estado.caminhos), false), [fase, estado.caminhos, contar]);

  const riscar = useCallback(
    (caminhos: EstadoDoConnect['caminhos'], casa: number) => {
      setUltima(casa);
      setDica(null);
      enviar({ tipo: 'riscar', caminhos });
      // O traço pode acabar porque o app foi para trás: o relógio não fica correndo lá.
      if (document.visibilityState !== 'visible') enviar({ tipo: 'pausar' });
    },
    [enviar],
  );
  const ferramenta = (tipo: 'desfazer' | 'refazer' | 'recomecar') => {
    setSelecao(null);
    setDica(null);
    som.toque();
    enviar({ tipo });
  };
  const apagar = () => {
    if (!selecao) return;
    enviar({ tipo: 'apagar', cor: selecao.cor });
    setSelecao(null);
    setDica(null);
    som.toque();
  };

  const mostrarDica = (d: Dica, degrau: Degrau) => {
    enviar({ tipo: 'dica', chave: d.chave, degrau });
    setDica({ dica: d, degrau });
  };
  const pedirDica = () => {
    let d: Dica | null = null;
    try {
      d = darDica(estado.n, solucaoDe(estado), estado.caminhos);
    } catch (erro) {
      console.error('A dica falhou:', erro); // só com um save adulterado; a partida segue
    }
    if (!d) return;
    d = { ...d, chave: chaveDaDica(estado, d.chave) };
    setSelecao(null);
    mostrarDica(d, Math.max(1, degrauVisto(estado, d.chave)) as Degrau);
  };
  const aceitarDica = (d: Dica) => {
    som.toque();
    riscar(
      estado.caminhos.map((c, k) => (k === d.cor ? d.caminho : c)),
      d.caminho[d.caminho.length - 1] ?? d.trecho[0],
    );
  };

  /* --- Piso pronto --- */
  const pares = fase.pares.length;
  useEffect(() => {
    if (!festa) return;
    setSelecao(null);
    setDica(null);
    som.pronto(pares);
    const relogio = setTimeout(() => setFestaAcabou(true), FESTA_MS);
    return () => clearTimeout(relogio);
  }, [festa, pares]);
  const pularFesta = useCallback(() => setFestaAcabou(true), []);

  /* --- "Voltar" do celular --- */
  const aoVoltar = useRef<() => void>(() => undefined);
  useEffect(() => {
    aoVoltar.current = () => {
      if (pronto || pausada) sair();
      else if (dica) setDica(null);
      else setPausada(true);
    };
  });
  useEffect(() => {
    definirVoltar(() => aoVoltar.current());
    return () => definirVoltar(null);
  }, [definirVoltar]);

  // Em tela baixa o cartão do fim passa da borda: rola até os botões.
  useEffect(() => {
    if (pronto && !festa) raiz.current?.querySelector('.cn-fim')?.scrollIntoView({ block: 'nearest', behavior: p.reduzido ? 'auto' : 'smooth' });
  }, [pronto, festa, p.reduzido]);
  // A folha da dica também, a cada degrau.
  useEffect(() => {
    if (dica) raiz.current?.querySelector('.cn-dica')?.scrollIntoView({ block: 'nearest', behavior: p.reduzido ? 'auto' : 'smooth' });
  }, [dica, p.reduzido]);

  // Um botão que some leva o foco junto: ele vai para o principal do que apareceu ou, se algo
  // fechou, para o botão que abriu.
  const raiz = useRef<HTMLDivElement>(null);
  const cartao = pronto && !festa;
  const quemAbriu = useRef<string | null>(null);
  useEffect(() => {
    const aberto = pausada ? '.cn-veu .cn-principal' : cartao || dica ? '.cn-embaixo .cn-principal' : null;
    const alvo = aberto ?? quemAbriu.current;
    quemAbriu.current = pausada ? '.cn-barra [aria-label="Pausa"]' : dica ? '.cn-ferramentas .cn-pedir-dica' : null;
    if (alvo && focoPerdido(document.activeElement)) raiz.current?.querySelector<HTMLElement>(alvo)?.focus({ preventScroll: true });
  }, [pausada, cartao, dica]);

  const titulo = estado.data ? (estado.data === p.hoje ? 'Desafio do dia' : `Desafio de ${diaEMes(estado.data)}`) : null;
  const casas = estado.n * estado.n;

  return (
    <div className="cn-tela cn-partida" ref={raiz}>
      <div className="cn-jogo" inert={pausada}>
        <header className="cn-barra">
          <h1 className="cn-titulo-da-partida">
            {titulo && <span>{titulo} · </span>}
            {pronto && !titulo && `${estado.n}×${estado.n} · `}
            <NomeDoNivel nivel={estado.nivel} />
          </h1>
          {p.preferencias.mostrarTempo && !pronto && <Relogio estado={estado} />}
          {!pronto && (
            <button type="button" className="cn-botao-icone" aria-label="Pausa" onClick={() => setPausada(true)}>
              <Icone nome="pausa" />
            </button>
          )}
        </header>
        <div className="cn-lugar-do-piso">
          <Tabuleiro
            fase={fase}
            caminhos={estado.caminhos}
            bloquear={p.preferencias.bloquear}
            ativo={!pronto && !pausada && !coberta}
            pronto={pronto}
            festa={festa}
            reduzido={p.reduzido}
            ultima={ultima}
            dica={dica && marcas(dica.dica, dica.degrau)}
            selecao={selecao}
            aoSelecionar={setSelecao}
            aoRiscar={riscar}
            aoContar={contar}
            aoTocarPronto={pularFesta}
          />
        </div>
        <div className="cn-embaixo">
          {cartao ? (
            <Fim {...p} estado={estado} />
          ) : (
            <>
              <p className="cn-recado" aria-live={conta.sobrou && !riscando ? 'polite' : 'off'}>
                {recadoDaPartida(conta.cheias, casas, conta.sobrou && !riscando)}
                {selecao && !riscando && estado.caminhos[selecao.cor].length > 0 && (
                  <button type="button" className="cn-botao cn-pequeno" onClick={apagar} aria-label={`Apagar o caminho ${nomeDaCor(selecao.cor)}`}>
                    Apagar este caminho
                  </button>
                )}
              </p>
              {dica ? (
                <FolhaDaDica {...dica} mostrar={mostrarDica} aceitar={aceitarDica} fechar={() => setDica(null)} />
              ) : (
                <div className="cn-ferramentas" inert={pronto}>
                  <button type="button" disabled={!estado.desfazer.length} onClick={() => ferramenta('desfazer')}>
                    <Icone nome="desfazer" />
                    Desfazer
                  </button>
                  <button type="button" disabled={!estado.refazer.length} onClick={() => ferramenta('refazer')}>
                    <Icone nome="refazer" />
                    Refazer
                  </button>
                  <button type="button" disabled={estado.caminhos.every((c) => !c.length)} onClick={() => ferramenta('recomecar')}>
                    <Icone nome="recomecar" />
                    Recomeçar
                  </button>
                  <button type="button" className="cn-pedir-dica" onClick={pedirDica}>
                    <Icone nome="dica" />
                    Dica
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {pausada && (
        <div className="cn-veu cn-veu-da-pausa">
          <div className="cn-folha" role="dialog" aria-modal="true" aria-label="Pausa">
            <h2>Pausa</h2>
            <p className="cn-nota">
              {rotuloDaFase(estado.n, estado.nivel)} · {recadoDaPartida(conta.cheias, casas, false)}
            </p>
            <button type="button" className="cn-botao cn-principal cn-grande" onClick={() => setPausada(false)}>
              Continuar
            </button>
            <button
              type="button"
              className="cn-botao"
              onClick={() => {
                if (estado.caminhos.some((c) => c.length)) ferramenta('recomecar');
                setPausada(false);
              }}
            >
              Recomeçar
            </button>
            <button type="button" className="cn-botao" onClick={p.config}>
              Config
            </button>
            <button type="button" className="cn-botao" onClick={p.comoJogar}>
              Como jogar
            </button>
            <button type="button" className="cn-botao" onClick={sair}>
              Sair e guardar a partida
            </button>
          </div>
        </div>
      )}
      <p className="cn-deitado">Vire o celular em pé para jogar.</p>
    </div>
  );
}

/** O que cada degrau mostra no tabuleiro. */
function marcas(d: Dica, degrau: Degrau) {
  return {
    tipo: d.tipo,
    cor: d.cor,
    olhar: degrau < 3 ? d.olhar : [],
    apoio: degrau >= 2 ? d.apoio : [],
    bloqueios: degrau >= 2 ? d.bloqueios : [],
    trecho: degrau === 3 ? d.trecho : [],
  };
}

interface PropsDaDica {
  dica: Dica;
  degrau: Degrau;
  mostrar: (d: Dica, degrau: Degrau) => void;
  aceitar: (d: Dica) => void;
  fechar: () => void;
}

function FolhaDaDica({ dica, degrau, mostrar, aceitar, fechar }: PropsDaDica) {
  return (
    <section className="cn-folha cn-dica" aria-label="Dica">
      <h2>Dica {degrau} de 3</h2>
      <div aria-live="polite">
        <p>{degrau === 1 ? dica.onde : dica.porque}</p>
        {degrau === 3 && (
          <p>
            <b>{dica.conclusao}</b>
          </p>
        )}
      </div>
      <div className="cn-dois">
        <button type="button" className="cn-botao" onClick={fechar}>
          Fechar
        </button>
        {degrau < 3 ? (
          <button type="button" className="cn-botao cn-principal" onClick={() => mostrar(dica, (degrau + 1) as Degrau)}>
            {degrau === 1 ? 'Por quê?' : dica.tipo === 'erro' ? 'O que fazer' : 'Mostrar o trecho'}
          </button>
        ) : (
          <button type="button" className="cn-botao cn-principal" onClick={() => aceitar(dica)}>
            {dica.tipo === 'erro' ? 'Tirar' : 'Riscar'}
          </button>
        )}
      </div>
    </section>
  );
}

function Relogio({ estado }: { estado: EstadoDoConnect }) {
  const [agora, setAgora] = useState(Date.now);
  const correndo = estado.tempo.desde !== null;
  useEffect(() => {
    if (!correndo) return;
    const r = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(r);
  }, [correndo]);
  return (
    <span className="cn-relogio" role="timer" aria-live="off">
      {formatarTempo(tempoDe(estado, Math.max(agora, estado.tempo.desde ?? 0)))}
    </span>
  );
}

function Fim({ estado, estatisticas, proxima, livre, quintal, sair }: Props & { estado: EstadoDoConnect }) {
  const melhor = daFase(estatisticas, estado.n, estado.nivel).melhor;
  return (
    <section className="cn-folha cn-fim" aria-labelledby="cn-fim-titulo">
      <h2 id="cn-fim-titulo" role="status">
        Piso pronto!
      </h2>
      <dl className="cn-resumo">
        <Linha rotulo="Tempo">{formatarTempo(estado.fim!.tempo)}</Linha>
        <Linha rotulo="Dicas">{textoDasDicas(estado.dicas)}</Linha>
        {bateuRecorde(estatisticas, estado) ? (
          <Linha rotulo={`Seu melhor no ${rotuloDaFase(estado.n, estado.nivel)}`}>é este!</Linha>
        ) : (
          melhor !== null && <Linha rotulo={`Seu melhor no ${rotuloDaFase(estado.n, estado.nivel)}`}>{formatarTempo(melhor)}</Linha>
        )}
      </dl>
      <button type="button" className="cn-botao cn-principal cn-grande" onClick={estado.data ? quintal : proxima}>
        {estado.data ? 'Ver no meu quintal' : 'Próxima fase'}
      </button>
      <div className="cn-dois">
        <button type="button" className="cn-botao" onClick={livre}>
          {estado.data ? 'Jogo livre' : 'Mudar tamanho ou nível'}
        </button>
        <button type="button" className="cn-botao" onClick={sair}>
          Início
        </button>
      </div>
    </section>
  );
}
