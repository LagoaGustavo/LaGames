/**
 * Connect (docs/fase-7-connect.md): liga as telas, o save, as preferências, as estatísticas e a
 * fábrica de fases.
 *
 * - A fábrica nasce ao abrir o jogo, já repondo a reserva, e é encerrada ao sair.
 * - O save guarda a partida livre e a de um desafio; cada jogada é salva. Ao reabrir, o relógio que
 *   corria para no instante do último save.
 * - "Voltar" do celular: uma captura só para todas as telas menos a abertura. Config e Como jogar
 *   abertos da pausa ficam por cima da partida, que continua montada.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Kit } from '../../core/jogo';
import { comReact } from '../../core/react';
import { Confirmacao, type Pergunta } from './componentes/Comuns';
import { CHAVE_DAS_ESTATISTICAS, gravarEstatisticas, lerEstatisticas, registrarFim, type DoDia } from './estatisticas';
import { criarFabrica, type Fabrica } from './fabrica';
import { focoPerdido } from './foco';
import { registrarFontes } from './fontes';
import { dataLocal } from './motor/desafio';
import type { Tamanho } from './motor/geometria';
import type { Nivel } from './motor/niveis';
import { gravarPreferencias, lerPreferencias, movimentoReduzido, temaEfetivo, type Preferencias } from './preferencias';
import {
  guardarPartida,
  lerSave,
  novaPartida,
  pausarAoAbrir,
  resumoDoSave,
  tirarPartida,
  type EstadoDoConnect,
  type SaveDoConnect,
} from './regras';
import { som } from './som';
import { Abertura } from './telas/Abertura';
import { ComoJogar } from './telas/ComoJogar';
import { Config } from './telas/Config';
import { Estatisticas } from './telas/Estatisticas';
import { JogoLivre } from './telas/JogoLivre';
import { Partida } from './telas/Partida';
import { PisoDoDia } from './telas/PisoDoDia';
import { Preparando } from './telas/Preparando';
import { Quintal } from './telas/Quintal';
import { diaEMes } from './textos';
import './tabuleiro.css';
import './connect.css';

/** O que preparar: uma fase livre ou o desafio de um dia. */
type Pedido = { n: Tamanho; nivel: Nivel } | { data: string };
/** De onde a partida ou o desafio foi aberto: é para lá que ele volta. */
type Origem = 'abertura' | 'livre' | 'quintal';

type Tela =
  | { tipo: 'abertura' | 'livre' | 'quintal' | 'config' | 'estatisticas' }
  | { tipo: 'comoJogar'; depois: Pedido | null }
  | { tipo: 'preparando'; pedido: Pedido; erro: boolean }
  | { tipo: 'partida'; estado: EstadoDoConnect }
  | { tipo: 'pisoDoDia'; dia: DoDia; de: Origem };

type Camada = 'config' | 'comoJogar' | null;

const CHAO_CLARO = '#eae5db';
const hojeAgora = () => dataLocal(new Date());

function lerSaveAoAbrir(kit: Kit): { save: SaveDoConnect | null; descartou: boolean } {
  const lido = kit.save?.ler() ?? null;
  const { save, descartou } = lerSave(lido?.dados ?? null);
  if (lido && !save) kit.save?.apagar();
  return { save: save && lido ? pausarAoAbrir(save, lido.salvoEm) : null, descartou };
}

/** Acompanha uma preferência do sistema (tema escuro, movimento reduzido). */
function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = matchMedia(consulta);
      m.addEventListener('change', avisar);
      return () => m.removeEventListener('change', avisar);
    },
    () => matchMedia(consulta).matches,
  );
}

/** A data de hoje, conferida ao voltar para o app e a cada minuto: o dia pode virar com o jogo aberto. */
function useHoje(): string {
  return useSyncExternalStore((avisar) => {
    const relogio = setInterval(avisar, 60_000);
    document.addEventListener('visibilitychange', avisar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', avisar);
    };
  }, hojeAgora);
}

function Connect({ kit }: { kit: Kit }) {
  const [preferencias, setPreferencias] = useState(lerPreferencias);
  const prefsRef = useRef(preferencias);
  const mudarPreferencias = useCallback((p: Preferencias) => {
    prefsRef.current = p;
    gravarPreferencias(p);
    setPreferencias(p);
  }, []);

  const [fabrica, setFabrica] = useState<Fabrica | null>(null);
  useEffect(() => {
    const nova = criarFabrica();
    setFabrica(nova);
    nova.repor(prefsRef.current.ultimoTamanho, prefsRef.current.ultimoNivel);
    return () => nova.encerrar();
  }, []);
  useEffect(() => registrarFontes(), []);

  /* --- Tema, barra de status, movimento, som --- */
  const tema = temaEfetivo(preferencias, useMidia('(prefers-color-scheme: dark)'));
  const reduzido = movimentoReduzido(preferencias, useMidia('(prefers-reduced-motion: reduce)'));
  useEffect(() => {
    if (tema === 'claro') return kit.corDaBarra(CHAO_CLARO);
  }, [tema, kit]);
  useEffect(() => {
    som.ligar(preferencias.som);
    som.ligarVibracao(preferencias.vibracao);
  }, [preferencias.som, preferencias.vibracao]);
  useEffect(() => {
    // Os navegadores só liberam o áudio num toque.
    const destravar = () => som.destravar();
    const eventos = ['pointerdown', 'pointerup', 'keydown'] as const;
    for (const e of eventos) window.addEventListener(e, destravar, true);
    return () => {
      for (const e of eventos) window.removeEventListener(e, destravar, true);
      som.desligar();
    };
  }, []);

  /* --- Save e estatísticas --- */
  const [aoAbrir] = useState(() => lerSaveAoAbrir(kit));
  const [descartou, setDescartou] = useState(aoAbrir.descartou);
  const saveRef = useRef(aoAbrir.save);
  // O que as telas mostram: atualizado ao trocar de tela (a partida não redesenha o jogo).
  const [save, setSave] = useState(aoAbrir.save);
  const [estatisticas, setEstatisticas] = useState(lerEstatisticas);
  const estRef = useRef(estatisticas);
  /** O que está guardado é o mais novo? (Não, se o aparelho recusou a última gravação.) */
  const guardou = useRef(true);

  const gravarSave = useCallback(
    (novo: SaveDoConnect | null) => {
      saveRef.current = novo;
      if (novo) kit.save?.gravar(novo, resumoDoSave(novo));
      else kit.save?.apagar();
    },
    [kit],
  );
  const salvar = useCallback(
    (e: EstadoDoConnect) => {
      if (!e.fim) return gravarSave(guardarPartida(saveRef.current, e, Date.now()));
      // Parte do que está guardado: outra aba (ou o app instalado) pode ter terminado um piso.
      const antes = guardou.current ? lerEstatisticas() : estRef.current;
      const novas = registrarFim(antes, e);
      if (novas !== antes) guardou.current = gravarEstatisticas(novas);
      estRef.current = novas;
      setEstatisticas(novas);
      gravarSave(saveRef.current && tirarPartida(saveRef.current, e.origem));
    },
    [gravarSave],
  );

  /* --- Telas --- */
  const [tela, setTelaCrua] = useState<Tela>({ tipo: 'abertura' });
  const [camada, setCamada] = useState<Camada>(null);
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  const hoje = useHoje();
  const [mes, setMes] = useState(() => hoje.slice(0, 7));
  const pedidoAtual = useRef(0);
  /** De onde se começou a jogar: Cancelar e "voltar" do preparo voltam para lá. */
  const origem = useRef<Origem>('abertura');

  const setTela = useCallback((t: Tela) => {
    pedidoAtual.current++; // uma fase que ainda estava sendo feita não abre mais
    setDescartou(false);
    setPergunta(null);
    setCamada(null);
    setSave(saveRef.current);
    setTelaCrua(t);
  }, []);
  const abertura = useCallback(() => setTela({ tipo: 'abertura' }), [setTela]);

  // O Connect aberto também em outra aba: o que ela guardou vale; daqui fica só a partida em jogo.
  useEffect(() => {
    const aoGuardarFora = (ev: StorageEvent) => {
      if (ev.key === CHAVE_DAS_ESTATISTICAS) {
        estRef.current = lerEstatisticas();
        setEstatisticas(estRef.current);
      } else if (ev.key?.startsWith('lagames:save:connect')) {
        const deFora = lerSaveAoAbrir(kit).save;
        const minha = tela.tipo === 'partida' ? saveRef.current?.[tela.estado.origem] : undefined;
        saveRef.current = minha ? guardarPartida(deFora, minha, Date.now()) : deFora;
        setSave(saveRef.current);
      }
    };
    window.addEventListener('storage', aoGuardarFora);
    return () => window.removeEventListener('storage', aoGuardarFora);
  }, [tela, kit]);

  const preparar = useCallback(
    (pedido: Pedido) => {
      if (!fabrica) return;
      setTela({ tipo: 'preparando', pedido, erro: false });
      const meu = pedidoAtual.current;
      const promessa = 'data' in pedido ? fabrica.pedirDoDia(pedido.data) : fabrica.pedir(pedido.n, pedido.nivel);
      promessa
        .then((pronta) => {
          if (meu !== pedidoAtual.current) return;
          const estado = novaPartida(pronta, 'data' in pedido ? 'diario' : 'livre', Date.now());
          salvar(estado);
          setTela({ tipo: 'partida', estado });
        })
        .catch(() => {
          if (meu === pedidoAtual.current) setTela({ tipo: 'preparando', pedido, erro: true });
        });
    },
    [fabrica, salvar, setTela],
  );
  const comecar = useCallback(
    (pedido: Pedido) => {
      if (!('data' in pedido)) mudarPreferencias({ ...prefsRef.current, ultimoTamanho: pedido.n, ultimoNivel: pedido.nivel });
      if (prefsRef.current.veterano) preparar(pedido);
      else setTela({ tipo: 'comoJogar', depois: pedido });
    },
    [preparar, setTela, mudarPreferencias],
  );
  // A cópia do save, não a que a tela mostrava: ao sair da partida o relógio dela foi parado depois.
  const continuar = (e: EstadoDoConnect) => setTela({ tipo: 'partida', estado: saveRef.current?.[e.origem] ?? e });

  const jogarLivre = (n: Tamanho, nivel: Nivel) => {
    origem.current = 'livre';
    if (!saveRef.current?.livre) return comecar({ n, nivel });
    setPergunta({ texto: 'Trocar a partida guardada por uma nova?', sim: 'Trocar', confirmar: () => comecar({ n, nivel }) });
  };
  const abrirDia = (data: string, de: Origem) => {
    origem.current = de;
    const feito = estRef.current.dias[data];
    if (feito) return setTela({ tipo: 'pisoDoDia', dia: feito, de });
    const guardada = saveRef.current?.diario;
    if (guardada?.data === data) return continuar(guardada);
    if (!guardada) return comecar({ data });
    setPergunta({
      texto: `O desafio de ${diaEMes(guardada.data!)} está pela metade. Trocar pelo de ${data === hoje ? 'hoje' : diaEMes(data)}?`,
      sim: 'Trocar',
      confirmar: () => comecar({ data }),
    });
  };

  const terminarAula = (depois: Pedido | null) => {
    if (!prefsRef.current.veterano) mudarPreferencias({ ...prefsRef.current, veterano: true });
    if (camada) setCamada(null);
    else if (depois) preparar(depois);
    else abertura();
  };
  const voltarDoPreparo = () => setTela({ tipo: origem.current });

  /* --- "Voltar" do celular --- */
  const voltarDaPartida = useRef<(() => void) | null>(null);
  const definirVoltar = useCallback((f: (() => void) | null) => {
    voltarDaPartida.current = f;
  }, []);
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => {
      if (pergunta) return setPergunta(null);
      if (camada) return setCamada(null);
      if (tela.tipo === 'partida') return (voltarDaPartida.current ?? abertura)();
      if (tela.tipo === 'comoJogar') return terminarAula(tela.depois);
      if (tela.tipo === 'preparando') return voltarDoPreparo();
      if (tela.tipo === 'pisoDoDia') return setTela({ tipo: tela.de });
      abertura();
    };
  });
  // Uma captura só para todas as telas: ligar e desligar a cada troca mexeria duas vezes no histórico.
  const foraDaAbertura = tela.tipo !== 'abertura' || pergunta !== null;
  useEffect(() => {
    if (foraDaAbertura) return kit.aoVoltar(() => aoVoltar.current());
  }, [foraDaAbertura, kit]);

  // Trocou de tela: o foco que se perdeu vai para o botão principal, ou o primeiro.
  const raiz = useRef<HTMLDivElement>(null);
  const primeiraTela = useRef(tela);
  useEffect(() => {
    if (tela === primeiraTela.current || !focoPerdido(document.activeElement)) return;
    const visivel = (el: HTMLElement) => !el.closest('[hidden], [inert]');
    const candidatos = [...(raiz.current?.querySelectorAll<HTMLElement>('.cn-principal:not([disabled]), button:not([disabled])') ?? [])].filter(visivel);
    (candidatos.find((el) => el.classList.contains('cn-principal')) ?? candidatos[0])?.focus({ preventScroll: true });
  }, [tela, camada, pergunta]);

  const config = <Config preferencias={preferencias} reduzido={reduzido} mudar={mudarPreferencias} voltar={() => (camada ? setCamada(null) : abertura())} />;

  let conteudo: ReactNode = null;
  switch (tela.tipo) {
    case 'abertura':
      conteudo = (
        <Abertura
          save={save}
          estatisticas={estatisticas}
          hoje={hoje}
          descartou={descartou}
          pronta={fabrica !== null}
          continuar={continuar}
          desafio={() => abrirDia(hoje, 'abertura')}
          livre={() => setTela({ tipo: 'livre' })}
          quintal={() => {
            setMes(hoje.slice(0, 7)); // o mês pode ter virado com o jogo aberto
            setTela({ tipo: 'quintal' });
          }}
          verEstatisticas={() => setTela({ tipo: 'estatisticas' })}
          config={() => setTela({ tipo: 'config' })}
          comoJogar={() => setTela({ tipo: 'comoJogar', depois: null })}
          sair={kit.sair}
        />
      );
      break;
    case 'livre':
      conteudo = (
        <JogoLivre
          tamanho={preferencias.ultimoTamanho}
          nivel={preferencias.ultimoNivel}
          guardada={save?.livre ?? null}
          pronta={fabrica !== null}
          continuar={() => saveRef.current?.livre && continuar(saveRef.current.livre)}
          jogar={jogarLivre}
          voltar={abertura}
        />
      );
      break;
    case 'quintal':
      conteudo = (
        <Quintal
          estatisticas={estatisticas}
          hoje={hoje}
          mes={mes}
          andamento={save?.diario?.data ?? null}
          mudarMes={setMes}
          abrir={(data) => abrirDia(data, 'quintal')}
          voltar={abertura}
        />
      );
      break;
    case 'config':
      conteudo = config;
      break;
    case 'estatisticas':
      conteudo = <Estatisticas dados={estatisticas} tamanho={preferencias.ultimoTamanho} voltar={abertura} />;
      break;
    case 'comoJogar':
      conteudo = <ComoJogar primeira={tela.depois !== null} terminar={() => terminarAula(tela.depois)} />;
      break;
    case 'preparando':
      conteudo = <Preparando erro={tela.erro} cancelar={voltarDoPreparo} tentar={() => preparar(tela.pedido)} />;
      break;
    case 'pisoDoDia':
      conteudo = <PisoDoDia dia={tela.dia} voltar={() => setTela({ tipo: tela.de })} />;
      break;
    case 'partida': {
      const { estado } = tela;
      conteudo = (
        <div hidden={camada !== null}>
          <Partida
            key={estado.id}
            inicio={estado}
            hoje={hoje}
            preferencias={preferencias}
            estatisticas={estatisticas}
            reduzido={reduzido}
            coberta={camada !== null}
            salvar={salvar}
            definirVoltar={definirVoltar}
            proxima={() => {
              origem.current = 'livre';
              comecar({ n: estado.n, nivel: estado.nivel });
            }}
            livre={() => setTela({ tipo: 'livre' })}
            quintal={() => {
              setMes((estado.data ?? hoje).slice(0, 7));
              setTela({ tipo: 'quintal' });
            }}
            sair={abertura}
            config={() => setCamada('config')}
            comoJogar={() => setCamada('comoJogar')}
          />
        </div>
      );
    }
  }

  return (
    <div ref={raiz} className="cn" data-tema={tema} data-movimento={reduzido ? 'reduzido' : undefined}>
      {conteudo}
      {camada === 'config' && config}
      {camada === 'comoJogar' && <ComoJogar primeira={false} terminar={() => setCamada(null)} />}
      {pergunta && <Confirmacao pergunta={pergunta} cancelar={() => setPergunta(null)} />}
    </div>
  );
}

export default comReact(Connect);
