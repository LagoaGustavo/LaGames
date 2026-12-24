/**
 * A partida (design, seções 4 a 7): a mesa manda, e nada do que aparece em volta a tira do lugar.
 *
 * Cada jogada passa pelas regras (partida-local) e é salva. A conta de saída é cara: roda depois de o par começar a
 * andar. A folha Travou não é um acontecimento, é um estado: com a partida à vista e nenhum par livre, ela está lá.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { criarPartidaLocal } from '../../../core/partida-local';
import { usePartidaLocal } from '../../../core/react';
import { liberarTela, manterTelaAcesa } from '../../../core/telaAcesa';
import { BotaoLargo } from '../componentes/Comuns';
import { Folha } from '../componentes/Folha';
import { Icone } from '../componentes/Icone';
import { Mesa, type ControleDaMesa } from '../componentes/Mesa';
import { useTranca } from '../componentes/tranca';
import { useVoz } from '../componentes/voz';
import { DESENHOS } from '../desenhos';
import { focoPerdido } from '../foco';
import { pares, type Par } from '../motor/geometria';
import type { Preferencias } from '../preferencias';
import {
  carimbosDe,
  formatarTempo,
  mesaDe,
  paresQueFaltam,
  parDaDica,
  podeDesfazer,
  regrasDoMahjong,
  saidaDe,
  tempoDe,
  type AcaoDoMahjong,
  type EstadoDoMahjong,
} from '../regras';
import { som } from '../som';
import { falas, FOLHA_TRAVOU, medida, nomeDaPartida, parDe, RECADO_DO_RECOMECO, textoDaFaixa, textoDoDesfazer } from '../textos';

interface Props {
  inicio: EstadoDoMahjong;
  /** Outra aba jogou nela: a pessoa vê como ficou antes de continuar. */
  comecaPausada: boolean;
  hoje: string;
  preferencias: Preferencias;
  reduzido: boolean;
  /** A Config ou o Como jogar estão por cima (abertos da pausa). */
  coberta: boolean;
  salvar: (e: EstadoDoMahjong) => void;
  definirVoltar: (f: (() => void) | null) => void;
  /** O último par já saiu da tela. */
  acabou: (e: EstadoDoMahjong) => void;
  sair: () => void;
  config: () => void;
  comoJogar: () => void;
}

/** Do último par ao folheto (ms). */
const ATE_O_FOLHETO = { completo: 330, reduzido: 170 };

/** Devolve a função que desiste. */
function depoisDePintar(fazer: () => void): () => void {
  let relogio: ReturnType<typeof setTimeout>;
  const quadro = requestAnimationFrame(() => {
    relogio = setTimeout(fazer);
  });
  return () => {
    cancelAnimationFrame(quadro);
    clearTimeout(relogio);
  };
}

const jogadasDoTrecho = (e: EstadoDoMahjong) => e.trechos[e.trechos.length - 1].jogadas.length;

/** Quantas jogadas voltar para ter saída, e em que jogada a conta foi feita. */
const contar = (e: EstadoDoMahjong) => ({ voltar: saidaDe(e).voltar, jogadas: jogadasDoTrecho(e) });

export function Partida(p: Props) {
  const { inicio, reduzido, coberta, salvar, definirVoltar, acabou, sair } = p;
  const { avisar, destacar, mostrarTempo } = p.preferencias;
  const [partida] = useState(() => criarPartidaLocal(regrasDoMahjong, { retomar: inicio, aoMudar: salvar }));
  const { estado } = usePartidaLocal(partida);
  const enviar = useCallback((acao: AcaoDoMahjong) => partida.enviar(acao), [partida]);
  const agora = () => partida.atual.estado;

  // O relógio também muda o estado: a mesa só é refeita quando as peças mudam.
  const { trechos } = estado;
  const mesa = useMemo(() => mesaDe(estado), [trechos]);
  const faltam = paresQueFaltam(estado);
  const pronto = estado.fim !== null;

  const controle = useRef<ControleDaMesa>(null);
  const botaoDesfazer = useRef<HTMLButtonElement>(null);
  const { voz, falar } = useVoz();
  // Só o pé espera: é ali que cai o segundo toque de quem fechou uma folha, tocou em "Voltar N" ou começou a mesa.
  const { trancar, guarda } = useTranca(true);

  const [escolhida, setEscolhida] = useState(-1);
  const [dica, setDica] = useState<Readonly<Par> | null>(null);
  const [saindo, setSaindo] = useState(false);
  const [pausada, setPausada] = useState(p.comecaPausada);

  /* --- A folha do momento --- */
  const travou = useMemo(() => !pronto && !pares(mesa.formacao, mesa.resta, mesa.faces).length, [mesa, pronto]);
  const semPar = travou && !saindo;
  const folha = pausada ? 'pausa' : semPar ? 'travou' : null;

  /* --- O aviso de sem saída --- */
  const [conta, setConta] = useState(() => contar(inicio));
  /** Com o aviso desligado, pediu dica depois de a saída fechar: aí a faixa aparece. */
  const [insistiu, setInsistiu] = useState(false);
  // Quem continua depois de a saída fechar tem mais uma para voltar a cada jogada, sem refazer a conta.
  const voltar = conta.voltar && conta.voltar + jogadasDoTrecho(estado) - conta.jogadas;
  const avisa = voltar > 0 && !pronto && (avisar || insistiu) && !semPar;
  const faixa = avisa ? textoDaFaixa(voltar) : '';
  useEffect(() => {
    if (faixa) falar(faixa, true);
  }, [faixa, falar]);
  /** Um pulo só, para o olho ir até o Desfazer. Com menos movimento, ele esmaece e volta no lugar. */
  const chamarDesfazer = () => {
    const [parado, meio] = reduzido ? [{ opacity: 1 }, { opacity: 0.35 }] : [{ transform: 'none' }, { transform: 'scale(1.09)' }];
    botaoDesfazer.current?.animate([parado, { ...meio, offset: 0.35 }, parado], { duration: 340, easing: 'ease-out' });
  };

  const cancelarConta = useRef<() => void>(() => undefined);
  useEffect(() => () => cancelarConta.current(), []);
  /** Só depois de o par começar a andar na tela: a conta não pode atrasar o dedo. */
  const contarDepois = () => {
    if (conta.voltar) return;
    cancelarConta.current();
    cancelarConta.current = depoisDePintar(() => {
      const nova = contar(agora());
      setConta(nova);
      if (!nova.voltar || !avisar) return;
      som.semSaida();
      chamarDesfazer();
    });
  };
  /** A mesa mudou sem ser por um par: nada escolhido, nenhuma dica, e a conta na hora. */
  const mesaNova = () => {
    cancelarConta.current();
    setEscolhida(-1);
    setDica(null);
    setInsistiu(false);
    setConta(contar(agora()));
  };

  /* --- O tempo: corre só com a partida à vista --- */
  const parada = folha !== null || coberta || pronto;
  useEffect(() => {
    if (parada) return;
    // Já parada não manda de novo: gravaria por cima do que outra aba tenha jogado nela.
    const pausar = () => {
      if (partida.atual.estado.tempo.desde !== null) enviar({ tipo: 'pausar' });
    };
    const conferir = () => {
      if (document.visibilityState === 'visible') {
        enviar({ tipo: 'continuar' });
        void manterTelaAcesa();
      } else pausar();
    };
    const acordar = () => void manterTelaAcesa();
    conferir();
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('pointerdown', acordar, true);
    return () => {
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('pointerdown', acordar, true);
      pausar();
      liberarTela();
    };
  }, [parada, enviar, partida]);

  /* --- Jogadas --- */
  const escolher = (i: number) => {
    setEscolhida(i);
    if (i < 0) return;
    // A dica fica enquanto a pessoa toca nas duas peças dela.
    if (dica && !dica.includes(i)) setDica(null);
    som.escolher();
  };
  const tirar = (a: number, b: number) => {
    const antes = carimbosDe(estado).length;
    enviar({ tipo: 'tirar', a, b });
    if (carimbosDe(agora()).length === antes) return;
    setEscolhida(-1);
    setDica(null);
    setSaindo(true);
    som.par(antes, reduzido ? 0 : undefined);
    falar(falas.par(DESENHOS[mesa.faces[a]].nome, paresQueFaltam(agora())));
    if (!agora().fim) contarDepois();
  };
  const desfazer = (quantas: number) => {
    const tinhaFoco = document.activeElement === botaoDesfazer.current;
    // Desfazer um Recomeçar troca a mesa inteira.
    if (estado.recomeco) controle.current?.proxima('seca');
    enviar({ tipo: 'desfazer', quantas });
    mesaNova();
    som.escolher();
    falar(falas.desfez(quantas, paresQueFaltam(agora())));
    if (tinhaFoco && !podeDesfazer(agora())) controle.current?.focar();
  };
  const pedirDica = () => {
    // Com a dica na tela, só mostra de novo: não conta outra.
    const par = dica ?? parDaDica(estado, saidaDe(estado), escolhida);
    if (!par) {
      setConta(contar(estado));
      setInsistiu(true);
      if (faixa) falar(faixa);
      chamarDesfazer();
      return;
    }
    if (!dica) {
      enviar({ tipo: 'dica' });
      setDica(par);
      setEscolhida(-1);
    }
    falar(parDe(DESENHOS[mesa.faces[par[0]]].nome));
    setBalanco((n) => n + 1);
  };
  // As peças da dica sobem primeiro; o balanço parte de lá.
  const [balanco, setBalanco] = useState(0);
  const dicaDoBalanco = useRef(dica);
  useLayoutEffect(() => {
    dicaDoBalanco.current = dica;
  }, [dica]);
  useLayoutEffect(() => {
    if (balanco && dicaDoBalanco.current) controle.current?.balancar(dicaDoBalanco.current);
  }, [balanco]);

  const fecharPausa = () => {
    trancar();
    setPausada(false);
  };
  const recomecar = () => {
    enviar({ tipo: 'recomecar' });
    if (agora().trechos !== trechos) {
      controle.current?.proxima('seca');
      mesaNova();
    }
    if (agora().recomeco) falar(falas.recomecou);
    fecharPausa();
  };
  const rearranjar = () => {
    trancar();
    controle.current?.proxima('onda');
    enviar({ tipo: 'rearranjar', semente: crypto.getRandomValues(new Uint32Array(1))[0] });
    mesaNova();
    som.rearranjar();
    falar(falas.rearranjou);
  };

  /* --- Mesa limpa: nada mais responde até o folheto --- */
  useEffect(() => {
    if (!pronto) return;
    const relogio = setTimeout(() => acabou(estado), reduzido ? ATE_O_FOLHETO.reduzido : ATE_O_FOLHETO.completo);
    return () => clearTimeout(relogio);
  }, [pronto, estado, reduzido, acabou]);

  /* --- "Voltar" do celular --- */
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => {
      if (pronto) return;
      if (pausada) sair();
      else setPausada(true);
    };
  });
  useEffect(() => {
    definirVoltar(() => aoVoltar.current());
    return () => definirVoltar(null);
  }, [definirVoltar]);

  // A folha leva o foco ao abrir. Quando ela fecha, ou a Config sai da frente, ele volta para cá.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (coberta || pronto || !focoPerdido(document.activeElement)) return;
    if (folha) raiz.current?.querySelector<HTMLElement>('.mj-folha')?.focus({ preventScroll: true });
    else controle.current?.focar();
  }, [folha, coberta, pronto]);

  const atras = pronto || folha !== null;
  return (
    <div ref={raiz} className="mj-partida" data-folha={folha ?? undefined}>
      <header className="mj-topo" inert={pronto || folha === 'pausa'}>
        <button type="button" className="mj-so-icone" aria-label="Pausa" onClick={() => setPausada(true)}>
          <Icone nome="pausa" />
        </button>
        <Contador faltam={faltam} par={dica && DESENHOS[mesa.faces[dica[0]]].nome} recomecou={estado.recomeco !== null} />
        <span className="mj-tempo">{mostrarTempo && <Relogio estado={estado} />}</span>
        {faixa && (
          <p className="mj-faixa">
            <Icone nome="aviso" />
            <span>
              {faixa.split('. ')[0]}. <br />
              {faixa.split('. ')[1]}
            </span>
          </p>
        )}
      </header>
      <Mesa
        ref={controle}
        formacao={mesa.formacao}
        faces={mesa.faces}
        resta={mesa.resta}
        escolhida={escolhida}
        dica={dica}
        destacar={destacar}
        reduzido={reduzido}
        inerte={atras}
        aoEscolher={escolher}
        aoTirar={tirar}
        aoTocarPresa={(i) => {
          som.presa();
          falar(falas.presa(DESENHOS[mesa.faces[i]].nome));
        }}
        aoAssentar={() => setSaindo(false)}
      />
      <footer className="mj-pe" inert={atras} {...guarda}>
        <button
          ref={botaoDesfazer}
          type="button"
          className={`mj-bt${faixa ? ' mj-destaque' : ''}`}
          disabled={!podeDesfazer(estado)}
          onClick={() => {
            if (faixa) trancar();
            desfazer(faixa ? voltar : 1);
          }}
        >
          <Icone nome="desfazer" />
          <span>{textoDoDesfazer(avisa ? voltar : 0)}</span>
        </button>
        <button type="button" className="mj-bt" onClick={pedirDica}>
          <Icone nome="dica" />
          <span>Dica</span>
        </button>
      </footer>
      {folha === 'travou' && (
        <Folha key="travou" nome="travou" titulo={FOLHA_TRAVOU.titulo}>
          <div className="mj-acoes">
            {voltar > 0 && (
              <BotaoLargo
                titulo={FOLHA_TRAVOU.voltar(voltar)}
                principal
                aoTocar={() => {
                  trancar();
                  desfazer(voltar);
                }}
              />
            )}
            <BotaoLargo titulo={FOLHA_TRAVOU.rearranjar} aoTocar={rearranjar} />
          </div>
        </Folha>
      )}
      {folha === 'pausa' && (
        <Folha key="pausa" nome="pausa" titulo="Pausa" fechar={fecharPausa}>
          <p>
            {nomeDaPartida(estado.data, p.hoje)} · {medida(mesa.formacao.n / 2, estado.nivel)}
          </p>
          <BotaoLargo titulo="Continuar" principal aoTocar={fecharPausa} />
          <div className="mj-trinca">
            <button type="button" className="mj-bt" onClick={recomecar}>
              <Icone nome="repetir" />
              <span>Recomeçar</span>
            </button>
            <button type="button" className="mj-bt" onClick={p.config}>
              <Icone nome="ajuste" />
              <span>Config</span>
            </button>
            <button type="button" className="mj-bt" onClick={p.comoJogar}>
              <Icone nome="ajuda" />
              <span>Como jogar</span>
            </button>
          </div>
          <BotaoLargo titulo="Sair e guardar" aoTocar={sair} />
        </Folha>
      )}
      <p ref={voz} className="mj-so-leitor" role="status" aria-live="polite" />
    </div>
  );
}

/** Quantos pares faltam; no lugar disso, o par da dica ou o recado de quem recomeçou. */
function Contador({ faltam, par, recomecou }: { faltam: number; par: string | null; recomecou: boolean }) {
  if (par) {
    return (
      <p className="mj-conta mj-fala">
        <b>{parDe(par)}</b>
      </p>
    );
  }
  if (recomecou) return <p className="mj-conta mj-recado">{RECADO_DO_RECOMECO}</p>;
  return (
    <p className="mj-conta">
      <b>{faltam}</b> {faltam === 1 ? 'par' : 'pares'}
    </p>
  );
}

function Relogio({ estado }: { estado: EstadoDoMahjong }) {
  const [agora, setAgora] = useState(Date.now);
  const correndo = estado.tempo.desde !== null;
  useEffect(() => {
    if (!correndo) return;
    const r = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(r);
  }, [correndo]);
  return (
    <span role="timer" aria-live="off">
      {formatarTempo(tempoDe(estado, Math.max(agora, estado.tempo.desde ?? 0)))}
    </span>
  );
}
