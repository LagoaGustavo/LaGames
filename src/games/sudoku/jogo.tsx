/**
 * Sudoku (docs/fase-4-sudoku.md): liga as telas, o save, as preferências, as estatísticas e a
 * fábrica de puzzles.
 *
 * - A fábrica nasce ao abrir o jogo, já repondo a reserva, e é encerrada ao sair (design 7.6).
 * - O save guarda a partida livre e a do dia (regras.ts); cada jogada é salva, com a linha do
 *   catálogo. Ao reabrir, o relógio que corria para no instante do último save.
 * - No fim da partida (no instante da última jogada), as estatísticas são gravadas; o
 *   registro é idempotente pelo id.
 * - "Voltar" do celular: uma captura só para todas as telas menos a abertura (design 10).
 *   Config e Como jogar abertos da pausa ficam por cima da partida (que continua montada).
 * - Identidade (design 2 e 5): tema (claro, escuro ou o do celular) e a cor da barra de status
 *   no claro (kit.corDaBarra); movimento reduzido (sistema ou Config); som e vibração conforme a
 *   Config; todo toque destrava o som; ao sair, o áudio fecha.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Kit } from '../../core/jogo';
import { comReact } from '../../core/react';
import { Confirmacao, type PedidoDeConfirmacao } from './componentes/Confirmacao';
import { focoPerdido } from './foco';
import { formatarTempo, nomeDoNivel, resumoDoSave } from './consultas';
import { estatisticasVazias, gravarEstatisticas, herdarAjudasDoDia, lerEstatisticas, registrarFim, registroDoDia, type DoDia } from './estatisticas';
import { criarFabrica, type Fabrica, type PuzzlePronto } from './fabrica';
import { registrarFontes } from './fontes';
import { dataLocal } from './motor/diario';
import type { Nivel } from './motor/tecnicas';
import { comAviso, gravarPreferencias, lerPreferencias, movimentoReduzido, temaEfetivo, type AvisoDePrimeiraVez, type Preferencias } from './preferencias';
import {
  TELA_PADRAO,
  dataDoDiario,
  guardarPartida,
  lerSave,
  novaPartida,
  pausarAoAbrir,
  tempoDe,
  tirarPartida,
  type EspacoSalvo,
  type Origem,
  type SaveDoSudoku,
} from './regras';
import { definirSom, definirVibracao, desligarSom, destravarSom } from './som';
import { Abertura } from './telas/Abertura';
import { Bancada } from './telas/Bancada';
import { ComoJogar } from './telas/ComoJogar';
import { Config } from './telas/Config';
import { DiaFeito } from './telas/DiaFeito';
import { EscolhaDoNivel } from './telas/EscolhaDoNivel';
import { Estatisticas } from './telas/Estatisticas';
import { Partida } from './telas/Partida';
import { Preparando } from './telas/Preparando';
import { oDiarioDe } from './textos';
import './sudoku.css';

/** O que preparar: um nível livre ou o puzzle do dia. */
type Pedido = Nivel | 'dia';

type Tela =
  | { tipo: 'abertura' }
  | { tipo: 'nivel' }
  | { tipo: 'config' }
  | { tipo: 'estatisticas' }
  | { tipo: 'comoJogar'; primeira: boolean }
  | { tipo: 'preparando'; pedido: Pedido; erro: boolean; vez: number }
  | { tipo: 'partida'; espaco: EspacoSalvo }
  | { tipo: 'diaFeito'; dia: DoDia }
  | { tipo: 'bancada' };

/** Por cima da partida, abertos da pausa. */
type Camada = 'config' | 'comoJogar' | null;

const hojeAgora = () => dataLocal(new Date());
function ontemDe(hoje: string): string {
  const [a, m, d] = hoje.split('-').map(Number);
  return dataLocal(new Date(a, m - 1, d - 1));
}

/** O save que existe ao abrir (validado; o estragado é descartado). */
function lerSaveAoAbrir(kit: Kit): { save: SaveDoSudoku | null; descartou: boolean } {
  const lido = kit.save?.ler() ?? null;
  const { save, descartou } = lerSave(lido?.dados ?? null);
  if (lido && !save) kit.save?.apagar();
  return { save: save && lido ? pausarAoAbrir(save, lido.salvoEm) : null, descartou };
}

/** A cor do papel no tema claro: a barra de status some na página (design 2.10). */
const PAPEL_CLARO = '#f3eee2';

/** Acompanha uma media query do sistema (tema, movimento reduzido). */
function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = typeof matchMedia === 'function' ? matchMedia(consulta) : null;
      m?.addEventListener?.('change', avisar);
      return () => m?.removeEventListener?.('change', avisar);
    },
    () => (typeof matchMedia === 'function' ? matchMedia(consulta).matches : false),
  );
}

const comBancada = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('bancada');

function Sudoku({ kit }: { kit: Kit }) {
  const [preferencias, setPreferencias] = useState(lerPreferencias);
  const prefsRef = useRef(preferencias);
  const mudarPreferencias = useCallback((p: Preferencias) => {
    prefsRef.current = p;
    gravarPreferencias(p);
    setPreferencias(p);
  }, []);
  const marcarAviso = useCallback(
    (aviso: AvisoDePrimeiraVez) => {
      const p = comAviso(prefsRef.current, aviso);
      if (p !== prefsRef.current) mudarPreferencias(p);
    },
    [mudarPreferencias],
  );

  const [fabrica, setFabrica] = useState<Fabrica | null>(null);
  useEffect(() => {
    const nova = criarFabrica();
    setFabrica(nova);
    // Ao abrir, a reserva começa a ser feita (um por nível e o do dia): [4] quase nunca aparece.
    nova.repor(prefsRef.current.ultimoNivel ?? 1);
    return () => nova.encerrar();
  }, []);
  useEffect(() => registrarFontes(), []);

  /* --- Identidade: tema, barra de status, movimento, som e vibração --- */
  const sistemaEscuro = useMidia('(prefers-color-scheme: dark)');
  const sistemaReduz = useMidia('(prefers-reduced-motion: reduce)');
  const temaDeVerdade = temaEfetivo(preferencias, sistemaEscuro);
  const reduzido = movimentoReduzido(preferencias, sistemaReduz);
  useEffect(() => {
    if (temaDeVerdade === 'claro') return kit.corDaBarra(PAPEL_CLARO);
  }, [temaDeVerdade, kit]);
  useEffect(() => {
    definirSom(preferencias.som);
    definirVibracao(preferencias.vibracao);
  }, [preferencias.som, preferencias.vibracao]);
  useEffect(() => {
    // Os navegadores só liberam áudio num gesto: todo toque destrava.
    const aoTocar = () => destravarSom();
    window.addEventListener('pointerup', aoTocar, true);
    window.addEventListener('keydown', aoTocar, true);
    return () => {
      window.removeEventListener('pointerup', aoTocar, true);
      window.removeEventListener('keydown', aoTocar, true);
      desligarSom(); // a música de outro app segue sem o Sudoku
    };
  }, []);

  const [{ save: inicial, descartou: descartouAoAbrir }] = useState(() => lerSaveAoAbrir(kit));
  const [descartou, setDescartou] = useState(descartouAoAbrir);
  const saveRef = useRef(inicial);
  // O que a abertura mostra (atualizado ao voltar para ela: a partida não redesenha o jogo).
  const [save, setSave] = useState(inicial);
  const [tela, setTelaCrua] = useState<Tela>({ tipo: 'abertura' });
  const [camada, setCamada] = useState<Camada>(null);
  const [confirmar, setConfirmar] = useState<PedidoDeConfirmacao | null>(null);
  const [estatisticas, setEstatisticas] = useState(lerEstatisticas);
  const estRef = useRef(estatisticas);

  const setTela = useCallback((t: Tela) => {
    setDescartou(false); // o aviso de save inválido some no primeiro toque
    setConfirmar(null);
    setTelaCrua(t);
  }, []);

  const gravarSave = useCallback(
    (novo: SaveDoSudoku | null) => {
      saveRef.current = novo;
      if (!kit.save) return;
      if (novo) kit.save.gravar(novo, resumoDoSave(novo, Date.now()));
      else kit.save.apagar();
    },
    [kit],
  );

  const salvar = useCallback(
    (espaco: EspacoSalvo) => {
      const { estado } = espaco;
      const atual = saveRef.current;
      // Acabou (resolvida ou desistida): conta nas estatísticas e sai do save.
      if (estado.fim) {
        const novo = registrarFim(estRef.current, estado);
        if (novo !== estRef.current) {
          estRef.current = novo;
          gravarEstatisticas(novo);
          setEstatisticas(novo);
        }
      }
      gravarSave(estado.fim ? atual && tirarPartida(atual, estado.origem) : guardarPartida(atual, espaco, Date.now()));
    },
    [gravarSave],
  );

  /* --- Gerar e começar --- */
  const pedidoAtual = useRef(0);
  const ultimoPedido = useRef<Pedido>(1);
  // Na primeira partida os cartões de "Como jogar" cobrem o preparo; o puzzle espera aqui.
  const nosCartoes = useRef(false);
  const [chegou, setChegou] = useState<{ puzzle: PuzzlePronto; pedido: Pedido } | 'erro' | null>(null);

  const abrirPartida = useCallback(
    (espaco: EspacoSalvo) => {
      setCamada(null);
      setTela({ tipo: 'partida', espaco });
    },
    [setTela],
  );

  const entrar = useCallback(
    (puzzle: PuzzlePronto, pedido: Pedido) => {
      const agora = Date.now();
      let espaco: EspacoSalvo;
      try {
        const estado =
          pedido === 'dia'
            ? herdarAjudasDoDia(estRef.current, novaPartida({ ...puzzle, origem: 'diario', data: puzzle.data ?? hojeAgora(), agora }))
            : novaPartida({ ...puzzle, origem: 'livre', agora });
        espaco = { estado, tela: TELA_PADRAO };
      } catch {
        setTela({ tipo: 'preparando', pedido, erro: true, vez: pedidoAtual.current });
        return;
      }
      if (pedido !== 'dia' && prefsRef.current.ultimoNivel !== pedido) mudarPreferencias({ ...prefsRef.current, ultimoNivel: pedido });
      salvar(espaco);
      abrirPartida(espaco);
    },
    [salvar, abrirPartida, setTela, mudarPreferencias],
  );

  const comecar = useCallback(
    (pedido: Pedido) => {
      if (!fabrica) return;
      const meu = ++pedidoAtual.current;
      ultimoPedido.current = pedido;
      const primeira = !prefsRef.current.veterano;
      nosCartoes.current = primeira;
      setChegou(null);
      setCamada(null);
      setTela(primeira ? { tipo: 'comoJogar', primeira: true } : { tipo: 'preparando', pedido, erro: false, vez: meu });
      const promessa = pedido === 'dia' ? fabrica.pedirDoDia(hojeAgora()) : fabrica.pedir(pedido);
      promessa.then(
        (puzzle) => {
          if (meu !== pedidoAtual.current) return;
          if (nosCartoes.current) setChegou({ puzzle, pedido });
          else entrar(puzzle, pedido);
        },
        () => {
          if (meu !== pedidoAtual.current) return;
          if (nosCartoes.current) setChegou('erro');
          else setTela({ tipo: 'preparando', pedido, erro: true, vez: meu });
        },
      );
    },
    [fabrica, entrar, setTela],
  );

  const voltarAoInicio = useCallback(() => {
    pedidoAtual.current++; // um puzzle que ainda estava sendo gerado não abre mais
    nosCartoes.current = false;
    setSave(saveRef.current);
    setCamada(null);
    setTela({ tipo: 'abertura' });
  }, [setTela]);

  const escolherNivel = useCallback(() => {
    pedidoAtual.current++;
    setSave(saveRef.current);
    setCamada(null);
    setTela({ tipo: 'nivel' });
  }, [setTela]);

  /** Tira uma partida do save (descartada pelo jogador ao começar outra). */
  const descartar = (origem: Origem) => gravarSave(saveRef.current && tirarPartida(saveRef.current, origem));

  // [3] Com uma partida normal salva, pede confirmação (a do dia nunca é descartada por aqui).
  const pedirNova = (nivel: Nivel) => {
    const livre = saveRef.current?.livre?.estado;
    if (!livre) return comecar(nivel);
    setConfirmar({
      texto: `Começar um ${nomeDoNivel(nivel)} novo? A partida ${nomeDoNivel(livre.nivel)} (${formatarTempo(tempoDe(livre, Date.now()))}) será descartada.`,
      destrutivo: 'Começar',
      seguro: 'Cancelar',
      confirmar: () => {
        descartar('livre');
        comecar(nivel);
      },
    });
  };

  // [17] Com o do dia anterior pela metade, pede confirmação.
  const jogarODia = () => {
    const diario = saveRef.current?.diario?.estado;
    const data = diario && dataDoDiario(diario);
    const hoje = hojeAgora();
    if (!data || data === hoje) return comecar('dia');
    setConfirmar({
      texto: `Começar o puzzle de hoje? ${oDiarioDe(data, ontemDe(hoje))}, pela metade, será descartado.`,
      destrutivo: 'Começar',
      seguro: 'Cancelar',
      confirmar: () => {
        descartar('diario');
        comecar('dia');
      },
    });
  };

  const pedirApagarEstatisticas = () =>
    setConfirmar({
      texto: 'Apagar todas as estatísticas? Não dá para desfazer.',
      destrutivo: 'Apagar',
      seguro: 'Cancelar',
      confirmar: () => {
        const vazias = estatisticasVazias();
        estRef.current = vazias;
        gravarEstatisticas(vazias);
        setEstatisticas(vazias);
        setConfirmar(null);
      },
    });

  /** Fim do "Como jogar": na primeira partida, vai para o puzzle (ou espera por ele). */
  const terminarCartoes = (primeira: boolean) => {
    if (!prefsRef.current.veterano) mudarPreferencias({ ...prefsRef.current, veterano: true });
    if (camada === 'comoJogar') return setCamada(null);
    if (!primeira) return voltarAoInicio();
    nosCartoes.current = false;
    if (chegou === 'erro') setTela({ tipo: 'preparando', pedido: ultimoPedido.current, erro: true, vez: pedidoAtual.current });
    else if (chegou) entrar(chegou.puzzle, chegou.pedido);
    else setTela({ tipo: 'preparando', pedido: ultimoPedido.current, erro: false, vez: pedidoAtual.current });
  };

  /** [4] Cancelar: o livre volta para [3]; o do dia, para [1] (a geração continua por baixo). */
  const cancelarPreparo = (pedido: Pedido) => (pedido === 'dia' ? voltarAoInicio() : escolherNivel());

  /* --- "Voltar" do celular (design 10) --- */
  const voltarDaPartida = useRef<(() => void) | null>(null);
  const definirVoltar = useCallback((f: (() => void) | null) => {
    voltarDaPartida.current = f;
  }, []);
  const aoVoltarRef = useRef<() => void>(() => undefined);
  const aoVoltar = () => {
    if (confirmar) return setConfirmar(null);
    if (camada) return terminarCartoesOuFechar();
    switch (tela.tipo) {
      case 'partida':
        return (voltarDaPartida.current ?? voltarAoInicio)();
      case 'comoJogar':
        return terminarCartoes(tela.primeira);
      case 'preparando':
        return cancelarPreparo(tela.pedido);
      default:
        return voltarAoInicio();
    }
  };
  const terminarCartoesOuFechar = () => (camada === 'comoJogar' ? terminarCartoes(false) : setCamada(null));
  useLayoutEffect(() => {
    aoVoltarRef.current = aoVoltar;
  });
  // Uma captura só para todas as telas: ligar e desligar a cada troca mexeria no histórico duas
  // vezes seguidas e o segundo "back" sairia do jogo. Na abertura o "voltar" sai do jogo.
  const foraDaAbertura = tela.tipo !== 'abertura';
  useEffect(() => {
    if (!foraDaAbertura) return;
    return kit.aoVoltar(() => aoVoltarRef.current());
  }, [foraDaAbertura, kit]);

  // Troca de tela: o que tinha o foco saiu da página. O foco vai para o botão principal da tela
  // nova, ou o primeiro (a partida e o Como jogar cuidam do seu): teclado e leitor de tela seguem.
  // Ao abrir o jogo, não: um anel de foco sem ninguém ter tocado em nada só atrapalharia.
  const raizRef = useRef<HTMLDivElement>(null);
  const telaInicial = useRef(tela);
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz || tela === telaInicial.current || !focoPerdido(document.activeElement)) return;
    const alvo = raiz.querySelector<HTMLElement>('.sd-botao-principal:not([disabled])') ?? raiz.querySelector<HTMLElement>('button:not([disabled]), a[href]');
    alvo?.focus({ preventScroll: true });
  }, [tela, camada]);

  if (tela.tipo === 'bancada') {
    return fabrica && <Bancada kit={{ ...kit, sair: voltarAoInicio }} fabrica={fabrica} />;
  }

  const hoje = hojeAgora();
  const partida = tela.tipo === 'partida' ? tela.espaco : null;
  const classes = `sd${preferencias.numerosMaiores ? ' sd-numeros-maiores' : ''}`;
  const tema = preferencias.tema === 'sistema' ? undefined : preferencias.tema;

  let conteudo: ReactNode = null;
  switch (tela.tipo) {
    case 'abertura':
      conteudo = (
        <Abertura
          save={save}
          estatisticas={estatisticas}
          hoje={hoje}
          ontem={ontemDe(hoje)}
          descartou={descartou}
          pronta={Boolean(fabrica)}
          continuar={abrirPartida}
          novoJogo={() => setTela({ tipo: 'nivel' })}
          jogarODia={jogarODia}
          verODia={() => {
            const dia = registroDoDia(estRef.current, hoje);
            if (dia) setTela({ tipo: 'diaFeito', dia });
          }}
          estatisticasAbrir={() => setTela({ tipo: 'estatisticas' })}
          config={() => setTela({ tipo: 'config' })}
          comoJogar={() => setTela({ tipo: 'comoJogar', primeira: false })}
          bancada={comBancada() ? () => setTela({ tipo: 'bancada' }) : null}
          sair={kit.sair}
        />
      );
      break;
    case 'nivel':
      conteudo = (
        <EscolhaDoNivel estatisticas={estatisticas} ultimoNivel={preferencias.ultimoNivel} pronta={Boolean(fabrica)} escolher={pedirNova} voltar={voltarAoInicio} />
      );
      break;
    case 'config':
      conteudo = <Config preferencias={preferencias} mudar={mudarPreferencias} daPausa={false} jaComErrosNaHora={false} voltar={voltarAoInicio} />;
      break;
    case 'estatisticas':
      conteudo = (
        <Estatisticas estatisticas={estatisticas} hoje={hoje} novoJogo={() => setTela({ tipo: 'nivel' })} apagar={pedirApagarEstatisticas} voltar={voltarAoInicio} />
      );
      break;
    case 'comoJogar':
      conteudo = <ComoJogar primeira={tela.primeira} pronto={chegou !== null} terminar={() => terminarCartoes(tela.primeira)} />;
      break;
    case 'preparando':
      conteudo = (
        <Preparando
          key={tela.vez}
          pedido={tela.pedido}
          erro={tela.erro}
          cancelar={() => cancelarPreparo(tela.pedido)}
          tentarDeNovo={() => comecar(tela.pedido)}
          outroNivel={escolherNivel}
        />
      );
      break;
    case 'diaFeito':
      conteudo = <DiaFeito dia={tela.dia} voltar={voltarAoInicio} />;
      break;
  }

  return (
    <div ref={raizRef} className={classes} data-tema={tema} data-movimento={reduzido ? 'reduzido' : undefined}>
      {partida && (
        // A partida continua montada por baixo da Config e do Como jogar abertos da pausa.
        <div className="sd-guarda" hidden={Boolean(camada)}>
          <Partida
            key={partida.estado.id}
            kit={kit}
            inicio={partida}
            preferencias={preferencias}
            salvar={salvar}
            definirVoltar={definirVoltar}
            novaPartida={comecar}
            escolherNivel={escolherNivel}
            voltarAoInicio={voltarAoInicio}
            estatisticas={estatisticas}
            configAberta={camada === 'config'}
            abrirConfig={() => setCamada('config')}
            abrirComoJogar={() => setCamada('comoJogar')}
            reduzido={reduzido}
            marcarAviso={marcarAviso}
            coberta={camada !== null}
          />
        </div>
      )}
      {partida && camada === 'config' && (
        <Config
          preferencias={preferencias}
          mudar={mudarPreferencias}
          daPausa
          jaComErrosNaHora={saveRef.current?.[partida.estado.origem]?.estado.ajudas.errosNaHora ?? false}
          voltar={() => setCamada(null)}
        />
      )}
      {partida && camada === 'comoJogar' && <ComoJogar primeira={false} pronto terminar={() => terminarCartoes(false)} />}
      {conteudo}
      {confirmar && !partida && (
        <div className="sd-rodape">
          <Confirmacao pedido={confirmar} cancelar={() => setConfirmar(null)} />
        </div>
      )}
    </div>
  );
}

export default comReact(Sudoku);
