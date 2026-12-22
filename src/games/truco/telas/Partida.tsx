/**
 * A partida ([5] a [7]), celular em pé: no alto, a lousa do placar (tocar abre o placar por
 * extenso), o chip do valor e o ⋮; embaixo, o tampo com a mesa ([6]: Mesa.tsx), a linha da vez, a
 * mão ([7]: Mao.tsx) e a barra do polegar (😀 à esquerda, a plaquinha de baixo no meio, TRUCO! à
 * direita). O tampo é também o palco do PA das manilhas (o fundo atrás da mão e o céu por cima).
 *
 * A jogada é otimista: a carta vai para a mesa assim que sai do dedo e volta para a mão se a sala
 * recusar (o aviso) ou não responder; quem manda é o estado. A linha da vez mostra, pela ordem: o
 * "Ainda não é sua vez." de quem subiu a carta fora da vez, a vaza em miniatura (mão aberta sem
 * espaço, [6]), "Bia levou." / "Melou!" e o fim de mão simples ([9], [10]), e a vez.
 *
 * O truco ([8], etapa 7): na minha vez, o TRUCO! (SEIS!, NOVE!, DOZE!) de toque firme no canto do
 * polegar, só quando o pedido pode existir; para a dupla desafiada, o painel ACEITO · CORRO ·
 * aumentar no lugar da barra (a mão sobe um pouco e continua segurável); os carimbos em todos os
 * celulares (CamadaDosCarimbos) e o chip do valor pulando quando muda. O grito não é otimista: o
 * anel cheio diz "gritando…" até a mesa mostrar o grito. Quem assiste vê "Você está assistindo" e o
 * botão da fila no lugar da mão (segurar para ver as mãos: etapa 9).
 *
 * A mão de onze ([11], etapa 8): para a dupla com 11, o painel JOGAR · CORRER (toque firme) no lugar
 * da barra, e o botão "Ver as de Bia" / "Ver as minhas" na mesa, que troca a mão que o leque
 * mostra (a de Bia com as manilhas paradas, sem PA); a primeira decisão vale pela dupla. A mão de
 * ferro ([12]): o leque abre de costas e a linha diz "Ninguém vê. Escolha uma."; sem truco nas
 * duas. Na lousa, o 11 de quem está na onze ganha o círculo de giz.
 *
 * Queda, retorno e quem assiste ([14], [15], etapa 9):
 * - **Mesa parada** (alguém sentado fora da sala há 15 s): a faixa a giz "Esperando Duda… O jogo
 *   continua quando voltar." no lugar da linha da vez, com "Alguém pode entrar com o código…" (sem
 *   ninguém assistindo) e "Bia pode encerrar a partida." (quem arrumava caiu). A mão segue
 *   segurável e nada joga.
 * - **Quem assiste**, no lugar da mão: segurar mostra as 4 mãos de face embaixo das plaquinhas
 *   (nunca na mão de ferro; nada se quem arruma desligou); "Sentar no lugar de Duda" (um por lugar
 *   de quem está fora; em destaque no celular do 1º de próximo, "Edu, a vez é sua"), com
 *   confirmação; "Edu está no seu lugar." · Pedir o lugar de volta, para quem voltou; o meu pedido
 *   esperando ou recusado (30 s); e a fila.
 * - **Quem está no lugar pedido**: o balão "Duda quer o lugar de volta." · Devolver / Continuar
 *   jogando, acima da mão, sem travar nada (o "voltar" do celular é o Continuar jogando).
 * - **Sem conexão** (só neste celular): a mão fecha e não abre, e nenhum botão de jogo funciona.
 *
 * Arremessos e carinhas ([16], etapa 10): tocar na plaquinha de quem está sentado abre a roda (tomate,
 * ovo, flor, chinelo, beijo; para quem assiste, também "Pedir o lugar"); o 😀 à esquerda da barra (ou
 * a minha plaquinha) abre a fileira de carinhas. Um arremesso a cada 3 s e uma carinha a cada 2 s,
 * com o anel enchendo. O que voa é da CamadaDeArremessos, por baixo das cartas e dos botões.
 *
 * Efeitos, sons e Config (etapa 11): o estilo das manilhas deste celular chega à mão, ao fundo do PA
 * e às cartas da mesa; a vibração do PA segue o Som; a carta que solto voa do dedo até o lugar dela
 * (Mesa.tsx) e, se a sala recusar ou não responder, volta para a mão com um "tuc"; os sons, as
 * vibrações e os efeitos dos eventos (dar as cartas, a vaza, a virada de quem correu, "Sua vez",
 * "Esperando…") são de EfeitosDaMesa; o giz dos tentos, da lousa.
 *
 * Etapa 12 ([18], 6):
 * - **"Mostrar a mão sem segurar"** (Config): a mão à vista (MaoSemSegurar.tsx: tocar levanta, tocar
 *   de novo, Jogar ou deslizar para cima joga, Coberta na 2ª e 3ª vazas); os gritos, as respostas e a
 *   decisão da onze com um toque e confirmação (a folha "Gritar TRUCO?" · TRUCO! / Cancelar, que se
 *   fecha sozinha se a mesa mudar); e quem assiste vê as mãos sem segurar.
 * - **Gritando:** do grito até a mesa mostrá-lo (ou a sala recusar, ou 6 s), a carta não sai (o leque
 *   recusa com "Esperando a resposta do truco."): a jogada iria com o `seq` de antes do grito e a sala
 *   a recusaria com "A mesa mudou.".
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { faixaDaPausa, meuPedidoDeLugar, pedidoParaMim, quemEstaNoMeuLugar, type FaixaDaPausa } from '../anuncios';
import { INTERVALO_DA_CARINHA_MS, INTERVALO_DO_ARREMESSO_MS, podeArremessarEm, type Emoji, type Objeto } from '../arremessos';
import {
  COR_DA_DUPLA,
  anuncioDaMesa,
  botaoDaFila,
  botoesPossiveis,
  chaveDaMao,
  chipDoValor,
  confirmacaoDeSentar,
  duplaDaEsquerda,
  ehMaoDeFerro,
  ehMinhaVez,
  fimDoAnuncio,
  gritoDoBotao,
  linhaDaVez,
  lugarDeBaixo,
  lugaresParaSentar,
  maoDoParceiro,
  maosDeQuemAssiste,
  minhaMao,
  motivoParaNaoJogar,
  nomeDe,
  nomeDoLugar,
  nomesCurtosDaDupla,
  nomesDaDupla,
  oQueQuemAssisteVe,
  onzeNaLousa,
  painelDaOnze,
  painelDaResposta,
  possoJogarCoberta,
  semConexao,
  vazaNaMesa,
  type CartaDaMinhaMao,
  type CartaNaMesa,
  type JogadaPendente,
  type LinhaDaVez,
  type PainelDaOnze,
  type PainelDaResposta,
} from '../consultas';
import { useFechaNoVoltar, useFocoDeVolta, useMidia, useTruco } from '../contexto';
import { NaipeDesenhado, useBalao } from '../componentes/Balao';
import { BotaoFirme } from '../componentes/BotaoFirme';
import { CamadaDeArremessos } from '../componentes/CamadaDeArremessos';
import { CamadaDosCarimbos } from '../componentes/Carimbo';
import { Forma } from '../componentes/Forma';
import { Lousa } from '../componentes/Lousa';
import { MAO_FECHADA, Mao, type PalcoDaMao, type ResumoDoGesto } from '../componentes/Mao';
import { MaoSemSegurar } from '../componentes/MaoSemSegurar';
import { CeuDoPA, FundoDoPA } from '../componentes/manilhas/CartaNaMao';
import { Mesa, PlaquinhaDoLugar } from '../componentes/Mesa';
import { Palavra } from '../componentes/Palavra';
import { BotaoDasCarinhas, FileiraDeCarinhas, RodaDeArremessos, useEspera } from '../componentes/RodaDeArremessos';
import { lerCarta, naipeVermelho } from '../cartas/pecas';
import { EfeitosDaMesa } from '../componentes/EfeitosDaMesa';
import { pularChip } from '../efeitos';
import type { Ponto } from '../gestoDaMao';
import type { Resposta } from '../motor/mao';
import { duplaDe, outraDupla, type Dupla } from '../motor/placar';
import { vibracaoLigada } from '../preferencias';
import { armazenamentoDoAparelho, criarPrimeiraVez } from '../primeiraVez';
import { gizDaLousa } from '../roteiro';
import { tocarSom } from '../som';
import {
  LETRAS_NA_TELA_PEQUENA,
  TEXTO_CANCELAR,
  TEXTO_CONTINUAR_JOGANDO,
  TEXTO_CORRER,
  TEXTO_ESPERANDO_O_TRUCO,
  TEXTO_FERRO_NINGUEM_VE,
  TEXTO_GRITANDO,
  TEXTO_JOGAR,
  TEXTO_NAO_VE_AS_MAOS,
  TEXTO_NINGUEM_VE,
  TEXTO_PEDIR_O_LUGAR_DE_VOLTA,
  TEXTO_SEGURE_PARA_VER_AS_MAOS,
  TEXTO_SENTAR,
  TEXTO_SUAS_CARTAS,
  TEXTO_SUA_VEZ,
  TEXTO_TOQUE_FIRME,
  TEXTO_VER_AS_MINHAS,
  TEXTO_VOCE_ESTA_ASSISTINDO,
  confirmacaoDaOnze,
  confirmacaoDaResposta,
  confirmacaoDoPedido,
  nomeCurto,
  nomeDaCarta,
  rotuloDoGrito,
  textoAVezEhSua,
  textoCartasDe,
  textoDoPlacar,
  textoSentarNoLugarDe,
  textoVale,
  textoValeNoBotao,
  textoValeSeAceito,
  textoVerAsDe,
  type ConfirmacaoDoGrito,
} from '../textos';

/** A forma da dupla e o espaço dela na linha do CORRO (px). */
const FORMA_NO_BOTAO = 18;
/** A jogada otimista desiste sozinha se a sala não responder neste tempo (a carta volta para a mão). */
const JOGADA_ESPERA_MS = 6_000;
/** "Ainda não é sua vez." fica este tanto na linha da vez. */
const RECADO_MS = 1_500;
/** Quem assiste segurando um botão da área de baixo (a fila, o "Sentar no lugar de…"): depois disto, mostra as mãos ([15]). */
const SEGURAR_NO_BOTAO_MS = 300;

interface JogadaEnviada extends JogadaPendente {
  /** `Date.now()` de quando saiu (para comparar com o `em` do aviso da sala). */
  em: number;
  /** Onde o dedo soltou a carta (px da página): o voo dela sai dali. */
  de: Ponto | null;
}

/** O que está aberto da zoeira ([16]): a roda em volta da plaquinha de alguém, ou a fileira de carinhas. */
type RodaAberta = { tipo: 'alvo'; lugar: number } | { tipo: 'carinhas' } | null;

/** Um grito com confirmação esperando o "sim" ("Mostrar a mão sem segurar"): vale enquanto a mesa não mudar. */
interface GritoAConfirmar {
  confirmacao: ConfirmacaoDoGrito;
  disparar: () => void;
  /** O `reinicio` dos botões quando a pergunta abriu: mudou, a pergunta fecha. */
  reinicio: string;
}

export function Partida() {
  const { visao, jogadores, abrirMenu, enviar, aviso, ajusteDoRelogio, telaPequena, status, codigo, enviarZoeira, preferencias } = useTruco();
  // O estilo das manilhas deste celular (a Config, [18]): a mão, o fundo do PA e as cartas da mesa.
  const estilo = preferencias.manilhas;
  // "Mostrar a mão sem segurar" (a Config, [18]): a mão à vista e os gritos com confirmação.
  const semSegurar = preferencias.maoSemSegurar;
  // Sem conexão: a mão não abre e nenhum botão de jogo funciona ([14]).
  const travada = semConexao(status);
  const reduzido = useMidia('(prefers-reduced-motion: reduce)');
  const esquerda = duplaDaEsquerda(visao.meuLugar);
  const valor = chipDoValor(visao);
  const ultimaVisao = useRef(visao);
  useLayoutEffect(() => {
    ultimaVisao.current = visao;
  });

  // O palco: o tampo (e o que a mão mede), o fundo do PA atrás da mão e o céu por cima de tudo.
  const tampo = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLDivElement>(null);
  const ceu = useRef<HTMLDivElement>(null);
  const mesa = useRef<HTMLDivElement>(null);
  const teto = useRef<HTMLDivElement>(null);
  const coberta = useRef<HTMLDivElement>(null);
  const [palco] = useState<PalcoDaMao>(() => ({ tampo, fundo, ceu, mesa, teto, coberta }));

  // A jogada otimista: vale enquanto a mesa não mudou, nenhuma recusa chegou depois dela e o tempo não passou.
  const [enviada, setEnviada] = useState<JogadaEnviada | null>(null);
  const pendente = enviada !== null && enviada.seq === visao.seq && !(aviso !== null && aviso.em >= enviada.em) ? enviada : null;
  useEffect(() => {
    if (!pendente) return;
    const t = setTimeout(() => setEnviada(null), Math.max(0, JOGADA_ESPERA_MS - (Date.now() - pendente.em)));
    return () => clearTimeout(t);
  }, [pendente]);
  const aoJogar = useCallback(
    (carta: CartaDaMinhaMao, cobertaSim: boolean, de: Ponto | null) => {
      const seq = ultimaVisao.current.seq;
      setEnviada({ indice: carta.indice, carta: carta.carta === 'virada' ? null : carta.carta, coberta: cobertaSim, seq, em: Date.now(), de });
      enviar({ tipo: 'jogar', indice: carta.indice, coberta: cobertaSim, seq });
    },
    [enviar],
  );
  // A sala recusou (ou não respondeu) e a carta voltou para a mão: o "tuc" (5.1). Aceita, o `seq` muda.
  const pendenteAntes = useRef(pendente);
  useEffect(() => {
    const antes = pendenteAntes.current;
    pendenteAntes.current = pendente;
    if (antes !== null && pendente === null && ultimaVisao.current.seq === antes.seq) tocarSom('recusado');
  }, [pendente]);

  // "Ainda não é sua vez." / "Esperando a resposta do truco." quando a carta sobe sem poder; "Toque
  // firme para gritar." quando um grito é solto antes de o anel encher.
  const [recado, setRecado] = useState<{ texto: string; em: number } | null>(null);
  const gritandoAgora = useRef(false);
  const aoRecusar = useCallback(() => {
    // Gritando, a carta espera a resposta do grito (a linha diz o mesmo que com o truco esperando).
    const texto = gritandoAgora.current ? TEXTO_ESPERANDO_O_TRUCO : motivoParaNaoJogar(ultimaVisao.current);
    if (texto) setRecado({ texto, em: Date.now() });
    tocarSom('recusado');
  }, []);
  const lembrarDoToqueFirme = useCallback(() => setRecado({ texto: TEXTO_TOQUE_FIRME, em: Date.now() }), []);
  useEffect(() => {
    if (!recado) return;
    const t = setTimeout(() => setRecado(null), RECADO_MS);
    return () => clearTimeout(t);
  }, [recado]);

  const [gesto, setGesto] = useState<ResumoDoGesto>(MAO_FECHADA);

  // As dicas de primeira vez do aparelho: "Segure para ver" (3 mãos) e a da Coberta (uma vez).
  const [primeiraVez] = useState(() => criarPrimeiraVez(armazenamentoDoAparelho()));
  const chave = chaveDaMao(visao);
  const sentado = visao.meuLugar !== null;
  const [segurePraVer, setSegurePraVer] = useState(() => primeiraVez.segurePraVer());
  useLayoutEffect(() => {
    if (chave !== null && sentado) setSegurePraVer(primeiraVez.contarMao(chave));
  }, [chave, sentado, primeiraVez]);
  // O grito que saiu deste celular e a mesa ainda não mostrou (como a jogada otimista): até ela mudar,
  // a sala recusar ou o tempo passar, a carta não sai (iria com o `seq` de antes do grito).
  const [gritou, setGritou] = useState<{ seq: number; em: number } | null>(null);
  const gritando = gritou !== null && gritou.seq === visao.seq && !(aviso !== null && aviso.em >= gritou.em) ? gritou : null;
  useEffect(() => {
    if (!gritando) return;
    const t = setTimeout(() => setGritou(null), Math.max(0, JOGADA_ESPERA_MS - (Date.now() - gritando.em)));
    return () => clearTimeout(t);
  }, [gritando]);
  useLayoutEffect(() => {
    gritandoAgora.current = gritando !== null;
  });
  const podeJogar = ehMinhaVez(visao) && pendente === null && gritando === null && !travada;
  const podeCobrir = possoJogarCoberta(visao) && pendente === null && gritando === null && !travada;
  const levandoComCoberta = gesto.levando !== null && podeCobrir;
  const [dicaDaCoberta, setDicaDaCoberta] = useState(false);
  useEffect(() => {
    if (levandoComCoberta) {
      if (!primeiraVez.jaViu('coberta')) setDicaDaCoberta(true);
    } else if (dicaDaCoberta) {
      primeiraVez.marcar('coberta');
      setDicaDaCoberta(false);
    }
  }, [levandoComCoberta, dicaDaCoberta, primeiraVez]);

  // O truco ([8]): o grito da escada na minha vez (sem carta minha esperando a sala) e o painel da
  // dupla desafiada. Os botões voltam ao começo quando a mesa muda ou a sala recusa.
  const botoes = botoesPossiveis(visao, jogadores, status);
  const grito = pendente === null ? gritoDoBotao(botoes) : null;
  const letras = telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined;
  const painel = painelDaResposta(visao, jogadores, letras);
  const reinicio = `${visao.seq}|${aviso?.em ?? 0}`;
  const gritar = useCallback(() => {
    const seq = ultimaVisao.current.seq;
    setGritou({ seq, em: Date.now() });
    enviar({ tipo: 'pedir', seq });
  }, [enviar]);
  // Os gritos com confirmação ("Mostrar a mão sem segurar"): o botão pede, a folha pergunta, o "sim"
  // dispara. A pergunta fecha sozinha quando a mesa muda (ou a sala recusa): ela já não valeria.
  const [aConfirmar, setAConfirmar] = useState<GritoAConfirmar | null>(null);
  if (aConfirmar !== null && aConfirmar.reinicio !== reinicio) setAConfirmar(null);
  const reinicioAgora = useRef(reinicio);
  useLayoutEffect(() => {
    reinicioAgora.current = reinicio;
  });
  const pedirConfirmacao = useCallback(
    (confirmacao: ConfirmacaoDoGrito) => (disparar: () => void) => setAConfirmar({ confirmacao, disparar, reinicio: reinicioAgora.current }),
    [],
  );
  const confirmarCom = (confirmacao: ConfirmacaoDoGrito) => (semSegurar ? pedirConfirmacao(confirmacao) : undefined);
  const fecharConfirmacao = useCallback(() => setAConfirmar(null), []);
  // A primeira resposta vale: depois de uma, os outros botões do painel não apertam (e apagam) até a
  // mesa mudar; o apertado fica aceso, com a barra cheia.
  const [respondeu, setRespondeu] = useState<{ resposta: Resposta; seq: number; em: number } | null>(null);
  const respondida = respondeu !== null && respondeu.seq === visao.seq && !(aviso !== null && aviso.em >= respondeu.em) ? respondeu.resposta : null;
  // Sem resposta da sala, a escolha não fica presa: os botões voltam junto com o apertado (BotaoFirme).
  useEffect(() => {
    if (respondida === null || respondeu === null) return;
    const t = setTimeout(() => setRespondeu(null), Math.max(0, JOGADA_ESPERA_MS - (Date.now() - respondeu.em)));
    return () => clearTimeout(t);
  }, [respondida, respondeu]);
  const responder = useCallback(
    (resposta: Resposta) => {
      const seq = ultimaVisao.current.seq;
      setRespondeu({ resposta, seq, em: Date.now() });
      enviar({ tipo: 'responder', resposta, seq });
    },
    [enviar],
  );
  // A decisão da mão de onze ([11]): como a resposta do truco, a primeira vale pela dupla; depois de
  // uma, o outro botão apaga até a mesa mudar (ou a sala recusar, ou o tempo de espera passar).
  const onze = painelDaOnze(visao, jogadores, letras);
  const [decidiu, setDecidiu] = useState<{ jogar: boolean; seq: number; em: number } | null>(null);
  const decidida = decidiu !== null && decidiu.seq === visao.seq && !(aviso !== null && aviso.em >= decidiu.em) ? decidiu.jogar : null;
  useEffect(() => {
    if (decidida === null || decidiu === null) return;
    const t = setTimeout(() => setDecidiu(null), Math.max(0, JOGADA_ESPERA_MS - (Date.now() - decidiu.em)));
    return () => clearTimeout(t);
  }, [decidida, decidiu]);
  const decidirOnze = useCallback(
    (jogar: boolean) => {
      const seq = ultimaVisao.current.seq;
      setDecidiu({ jogar, seq, em: Date.now() });
      enviar({ tipo: 'decidirOnze', jogar, seq });
    },
    [enviar],
  );
  // A mão do parceiro, só enquanto a dupla decide: o botão troca qual mão o leque mostra. Acabou a
  // decisão (ou a mão), volta a minha.
  const parceiro = maoDoParceiro(visao);
  const [verParceiro, setVerParceiro] = useState(false);
  if (verParceiro && parceiro === null) setVerParceiro(false);
  const mostrandoParceiro = verParceiro && parceiro !== null;
  const trocarMao = useCallback(() => setVerParceiro((ver) => !ver), []);

  // "Toque firme para gritar." na primeira vez do aparelho em que o TRUCO! aparece: fica enquanto
  // ele estiver ali e não volta mais.
  const [dicaDoGrito, setDicaDoGrito] = useState(false);
  const comGrito = grito !== null;
  useEffect(() => {
    if (comGrito) {
      if (!primeiraVez.jaViu('toqueFirme')) setDicaDoGrito(true);
    } else if (dicaDoGrito) {
      primeiraVez.marcar('toqueFirme');
      setDicaDoGrito(false);
    }
  }, [comGrito, dicaDoGrito, primeiraVez]);

  // A mesa pelo relógio da sala: a vaza que fechou fica um instante; depois, a próxima.
  const agora = Date.now() + ajusteDoRelogio;
  const naMesa = vazaNaMesa(visao, agora, pendente);
  const anuncio = anuncioDaMesa(visao, jogadores, agora, telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined);
  const ate = fimDoAnuncio(visao, agora);
  const [, redesenhar] = useState(0);
  useEffect(() => {
    if (ate === null) return;
    const t = setTimeout(() => redesenhar((n) => n + 1), Math.max(0, ate - (Date.now() + ajusteDoRelogio)) + 20);
    return () => clearTimeout(t);
  }, [ate, ajusteDoRelogio]);

  // A mesma lista enquanto as cartas forem as mesmas: a mão (memo) não redesenha a cada jogada dos outros.
  const cartasAgora = minhaMao(visao, pendente);
  const assinaturaDasCartas = cartasAgora.map((c) => `${c.indice}:${c.carta}`).join(',');
  const cartas = useMemo(() => cartasAgora, [assinaturaDasCartas]); // a assinatura diz quando as cartas mudam
  const assinaturaDoParceiro = parceiro?.cartas.map((c) => `${c.indice}:${c.carta}`).join(',') ?? '';
  const cartasDoParceiro = useMemo(() => parceiro?.cartas ?? [], [assinaturaDoParceiro]); // idem
  const nomeDoParceiro = parceiro === null ? '' : nomeCurto(nomeDoLugar(visao, jogadores, parceiro.lugar), letras);
  const miniatura = gesto.aberta && !gesto.cabe && naMesa.cartas.length > 0 ? naMesa.cartas : null;
  const rotuloDoParceiro = `${textoCartasDe(nomeDoParceiro)}: ${cartasDoParceiro.length} cartas.`;
  const ferro = ehMaoDeFerro(visao);

  // A mesa parada ([14]): a faixa a giz no lugar da linha da vez.
  const pausa = faixaDaPausa(visao, jogadores, codigo, letras);
  // Quem assiste segurando para ver as mãos ([15]): sentou, as mãos dos outros somem na hora.
  // Sentou (ou a visão das mãos desligou, a mão de ferro chegou, a conexão caiu): solta.
  const [segurando, setSegurando] = useState(false);
  if (segurando && (oQueQuemAssisteVe(visao) !== 'ver' || travada)) setSegurando(false);
  const maosAVista = segurando || (semSegurar && oQueQuemAssisteVe(visao) === 'ver') ? maosDeQuemAssiste(visao) : null;
  // A confirmação de sentar no lugar de quem caiu (fica na partida: a folha cobre a tela toda).
  const [sentando, setSentando] = useState<number | null>(null);
  if (sentando !== null && !lugaresParaSentar(visao, jogadores).lugares.some((l) => l.lugar === sentando)) setSentando(null);
  // Alguém pediu o meu lugar: o balão acima da barra do polegar, por cima das costas da mão (com a
  // mão aberta, a mesa parada ou um painel no lugar da barra, ele espera).
  const pedido = pedidoParaMim(visao, jogadores, letras);

  // Arremessos e carinhas ([16]): a roda de quem está sentado (fecha sozinha se a pessoa levantou) e
  // a fileira de carinhas; um arremesso a cada 3 s, uma carinha a cada 2 s.
  const [roda, setRoda] = useState<RodaAberta>(null);
  if (roda?.tipo === 'alvo' && !podeArremessarEm(visao, roda.lugar)) setRoda(null);
  // O painel da resposta ou a decisão da onze chegou: a roda e a fileira fecham, senão o fundo delas
  // (que pega o toque de fora) cobriria o ACEITO e o JOGAR, e o primeiro toque só fecharia a roda.
  const comPainel = painel !== null || onze !== null;
  const [painelAntes, setPainelAntes] = useState(comPainel);
  if (painelAntes !== comPainel) {
    setPainelAntes(comPainel);
    if (comPainel && roda !== null) setRoda(null);
  }
  const [ultimoArremesso, setUltimoArremesso] = useState<number | null>(null);
  const [ultimaCarinha, setUltimaCarinha] = useState<number | null>(null);
  const esperaDoArremesso = useEspera(ultimoArremesso, INTERVALO_DO_ARREMESSO_MS);
  const esperaDaCarinha = useEspera(ultimaCarinha, INTERVALO_DA_CARINHA_MS);
  const tocarNaPlaquinha = useCallback((lugar: number) => {
    const v = ultimaVisao.current;
    if (v.lugares[lugar]?.id === v.eu) setRoda({ tipo: 'carinhas' });
    else if (podeArremessarEm(v, lugar)) setRoda({ tipo: 'alvo', lugar });
  }, []);
  const fecharRoda = useCallback(() => setRoda(null), []);
  const alternarCarinhas = useCallback(() => setRoda((aberta) => (aberta?.tipo === 'carinhas' ? null : { tipo: 'carinhas' })), []);
  const jogarObjeto = useCallback(
    (lugar: number, objeto: Objeto) => {
      const alvo = ultimaVisao.current.lugares[lugar]?.id;
      if (alvo) enviarZoeira({ objeto, alvo });
      setUltimoArremesso(Date.now());
      setRoda(null);
    },
    [enviarZoeira],
  );
  const mandarCarinha = useCallback(
    (emoji: Emoji) => {
      enviarZoeira({ emoji });
      setUltimaCarinha(Date.now());
      setRoda(null);
    },
    [enviarZoeira],
  );

  return (
    <div className="tc-partida">
      <header className="tc-partida-topo">
        <LousaComBalao esquerda={esquerda} reduzido={reduzido} />
        {valor && <ChipDoValor texto={valor.texto} dupla={valor.dupla} reduzido={reduzido} />}
        <button type="button" className="tc-botao-menu" onClick={abrirMenu} aria-label="Menu da mesa">
          ⋮
        </button>
      </header>

      <div className={`tc-tampo tc-fundo-mesa${semSegurar ? ' tc-tampo--a-vista' : ''}`} ref={tampo}>
        <Mesa
          naMesa={naMesa}
          soltouEm={pendente?.de ?? null}
          rotuloDoSoltar={gesto.rotuloDoSoltar}
          reduzido={reduzido}
          levando={gesto.levando}
          coberta={podeCobrir}
          dicaDaCoberta={dicaDaCoberta}
          refs={{ mesa, teto, coberta }}
          maosAVista={maosAVista}
          aoTocarNaPlaquinha={tocarNaPlaquinha}
          plaquinhaAberta={roda?.tipo === 'alvo' ? roda.lugar : null}
        >
          {parceiro !== null && <BotaoDeTrocar mostrandoParceiro={mostrandoParceiro} nome={nomeDoParceiro} aoTrocar={trocarMao} />}
        </Mesa>
        <CamadaDeArremessos reduzido={reduzido} />
        <EfeitosDaMesa palco={tampo} reduzido={reduzido} />
        <LinhaDaVezNaTela
          recado={recado?.texto ?? null}
          miniatura={miniatura}
          anuncio={anuncio}
          ferroAberta={ferro && gesto.aberta}
          pausa={pausa}
          reduzido={reduzido}
        />
        <FundoDoPA estilo={estilo} ref={fundo} />
        {visao.meuLugar === null ? (
          <MaoDeQuemAssiste segurando={segurando} aoSegurar={setSegurando} aoSentar={setSentando} semSegurar={semSegurar} />
        ) : visao.mao === null || chave === null ? (
          <div className="tc-mao" />
        ) : semSegurar ? (
          <MaoSemSegurar
            cartas={mostrandoParceiro ? cartasDoParceiro : cartas}
            vira={visao.mao.vira}
            ferro={ferro}
            chave={chave}
            podeJogar={podeJogar}
            podeCobrir={podeCobrir}
            suaVez={podeJogar}
            estilo={estilo}
            reduzido={reduzido}
            aoMudar={setGesto}
            aoJogar={aoJogar}
            aoRecusar={aoRecusar}
            alheia={mostrandoParceiro}
            rotuloDaArea={mostrandoParceiro ? rotuloDoParceiro : undefined}
            travada={travada}
          />
        ) : (
          <Mao
            palco={palco}
            cartas={mostrandoParceiro ? cartasDoParceiro : cartas}
            vira={visao.mao.vira}
            ferro={ferro}
            chave={chave}
            podeJogar={podeJogar}
            podeCobrir={podeCobrir}
            suaVez={podeJogar}
            dica={segurePraVer && !travada}
            estilo={estilo}
            vibrar={vibracaoLigada(preferencias)}
            reduzido={reduzido}
            aoMudar={setGesto}
            aoJogar={aoJogar}
            aoRecusar={aoRecusar}
            alheia={mostrandoParceiro}
            rotulo={parceiro === null ? null : mostrandoParceiro ? textoCartasDe(nomeDoParceiro) : TEXTO_SUAS_CARTAS}
            rotuloDaArea={mostrandoParceiro ? `${rotuloDoParceiro} Segure para ver.` : undefined}
            travada={travada}
          />
        )}
        {painel ? (
          <PainelNaTela
            painel={painel}
            reinicio={reinicio}
            respondida={respondida}
            aoResponder={responder}
            aoCedo={lembrarDoToqueFirme}
            travada={travada}
            confirmar={semSegurar ? pedirConfirmacao : undefined}
          />
        ) : onze ? (
          <PainelDaOnzeNaTela
            painel={onze}
            reinicio={reinicio}
            decidida={decidida}
            aoDecidir={decidirOnze}
            aoCedo={lembrarDoToqueFirme}
            travada={travada}
            confirmar={semSegurar ? pedirConfirmacao : undefined}
          />
        ) : (
          <div className="tc-barra-do-polegar">
            <span className="tc-barra-lado">
              <BotaoDasCarinhas aberto={roda?.tipo === 'carinhas'} espera={esperaDaCarinha} aoTocar={alternarCarinhas} />
            </span>
            <PlaquinhaDoLugar
              lugar={lugarDeBaixo(visao.meuLugar)}
              className="tc-plaquinha--barra"
              aVista={maosAVista?.[lugarDeBaixo(visao.meuLugar)] ?? null}
              aoTocar={tocarNaPlaquinha}
              aberta={roda?.tipo === 'alvo' ? roda.lugar === lugarDeBaixo(visao.meuLugar) : roda?.tipo === 'carinhas' && visao.meuLugar !== null}
            />
            <span className="tc-barra-lado tc-barra-lado--grito">
              {grito !== null && botoes.fase === 'partida' && botoes.pedir !== null && (
                <BotaoFirme
                  forma="redondo"
                  className="tc-botao-grito"
                  rotulo={rotuloDoGrito(grito, botoes.pedir, semSegurar)}
                  aoDisparar={gritar}
                  aoCedo={lembrarDoToqueFirme}
                  reinicio={reinicio}
                  disparado={TEXTO_GRITANDO}
                  confirmar={confirmarCom(confirmacaoDoPedido(grito, botoes.pedir))}
                >
                  <Palavra texto={grito} rotulo={null} className="tc-botao-grito-palavra" />
                </BotaoFirme>
              )}
              {grito !== null && dicaDoGrito && !gesto.aberta && !semSegurar && (
                <span className="tc-dica-grito" role="status">
                  {TEXTO_TOQUE_FIRME}
                </span>
              )}
            </span>
          </div>
        )}
        {pedido && !gesto.aberta && pausa === null && !painel && !onze && <BalaoDoPedido texto={pedido.texto} dar={pedido.dar} travada={travada} />}
        {roda?.tipo === 'alvo' && (
          <RodaDeArremessos key={roda.lugar} lugar={roda.lugar} palco={tampo} espera={esperaDoArremesso} aoJogar={(objeto) => jogarObjeto(roda.lugar, objeto)} fechar={fecharRoda} />
        )}
        {roda?.tipo === 'carinhas' && <FileiraDeCarinhas espera={esperaDaCarinha} aoMandar={mandarCarinha} fechar={fecharRoda} />}
        <CeuDoPA ref={ceu} />
        <CamadaDosCarimbos palco={tampo} reduzido={reduzido} />
      </div>
      {sentando !== null && <ConfirmarSentar lugar={sentando} fechar={() => setSentando(null)} />}
      {aConfirmar !== null && <ConfirmarGrito confirmacao={aConfirmar.confirmacao} confirmar={aConfirmar.disparar} fechar={fecharConfirmacao} />}
    </div>
  );
}

/**
 * A confirmação de um grito ("Mostrar a mão sem segurar", [18]): "Gritar TRUCO?" · "Vale 3 se
 * aceitarem." · TRUCO! / Cancelar. O foco vai para o Cancelar (o botão seguro, como nas outras
 * confirmações); o "voltar" do celular e Esc cancelam (4.20); a tecla segurada não confirma sozinha.
 * Sem conexão, o grito apaga (a folha fica, para quando a sala voltar).
 */
function ConfirmarGrito({ confirmacao, confirmar, fechar }: { confirmacao: ConfirmacaoDoGrito; confirmar: () => void; fechar: () => void }) {
  const { status } = useTruco();
  useFechaNoVoltar(true, fechar);
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const seguro = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    seguro.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="tc-folha-fundo" ref={fundo} onClick={fechar}>
      <div
        className="tc-folha"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="tc-confirma-grito"
        aria-describedby="tc-confirma-grito-linha"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.repeat && e.preventDefault()}
      >
        <p className="tc-folha-pergunta">
          <span id="tc-confirma-grito">{confirmacao.pergunta}</span>
          <span id="tc-confirma-grito-linha" className="tc-folha-linha">
            {confirmacao.linha}
          </span>
        </p>
        <div className="tc-folha-botoes">
          <button
            type="button"
            className="tc-botao tc-botao--principal"
            disabled={semConexao(status)}
            onClick={() => {
              confirmar();
              fechar();
            }}
          >
            {confirmacao.botao}
          </button>
          <button ref={seguro} type="button" className="tc-botao" onClick={fechar}>
            {TEXTO_CANCELAR}
          </button>
        </div>
      </div>
    </div>
  );
}

/** A lousa no alto; tocar abre o placar por extenso ("Ana e Bia: 7 tentos"). Os tentos novos chegam a giz (5.2). */
function LousaComBalao({ esquerda, reduzido }: { esquerda: Dupla; reduzido: boolean }) {
  const { visao, jogadores, telaPequena, ajusteDoRelogio } = useTruco();
  const giz = gizDaLousa(visao);
  const balao = useBalao<HTMLDivElement>();
  const direita = outraDupla(esquerda);
  const nomes = (dupla: Dupla) => nomesDaDupla(visao, jogadores, dupla);
  const placarPorExtenso = `Placar: ${nomes(esquerda)} ${visao.placar[esquerda]}, ${nomes(direita)} ${visao.placar[direita]}`;
  return (
    <div className={`tc-lousa-com-balao${telaPequena ? ' tc-lousa-com-balao--pequena' : ''}`} ref={balao.ref}>
      <button type="button" className="tc-lousa-botao" onClick={balao.alternar} aria-expanded={balao.aberto} aria-label={`${placarPorExtenso}. Toque para ver por extenso.`}>
        <Lousa
          placar={visao.placar}
          esquerda={esquerda}
          nomes={[nomesCurtosDaDupla(visao, jogadores, 0), nomesCurtosDaDupla(visao, jogadores, 1)]}
          rotulo={placarPorExtenso}
          pequena={telaPequena}
          onze={onzeNaLousa(visao)}
          giz={giz && { ...giz, esperaMs: giz.ponto - (Date.now() + ajusteDoRelogio) }}
          reduzido={reduzido}
        />
      </button>
      {balao.aberto && (
        <span className="tc-balao tc-balao--lousa" role="status">
          {[esquerda, direita].map((dupla) => (
            <span key={dupla} className={`tc-balao-linha tc-dupla-${COR_DA_DUPLA[dupla]}`}>
              <Forma dupla={COR_DA_DUPLA[dupla]} />
              {textoDoPlacar(nomes(dupla), visao.placar[dupla])}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/**
 * A linha entre a mesa e a mão: o recado de quem subiu a carta sem poder; a vaza em miniatura
 * (mão aberta sem espaço); o anúncio da vaza e do fim da mão; ou a vez ("Sua vez" em destaque,
 * "Vez de Duda" com o nome na cor da dupla).
 */
function LinhaDaVezNaTela({
  recado,
  miniatura,
  anuncio,
  ferroAberta,
  pausa,
  reduzido,
}: {
  recado: string | null;
  miniatura: readonly CartaNaMesa[] | null;
  anuncio: string[] | null;
  /** A mão de ferro aberta: as cartas não viram ([12]). */
  ferroAberta: boolean;
  /** A mesa parada ([14]): a faixa a giz. */
  pausa: FaixaDaPausa | null;
  reduzido: boolean;
}) {
  const { visao, jogadores, telaPequena } = useTruco();
  let classe = 'tc-linha-da-vez';
  let conteudo: ReactNode = null;
  if (recado) {
    classe += ' tc-linha-da-vez--recado';
    conteudo = <span>{recado}</span>;
  } else if (miniatura) {
    return <VazaEmMiniatura cartas={miniatura} />;
  } else if (ferroAberta) {
    classe += ' tc-linha-da-vez--ferro';
    conteudo = <span>{TEXTO_NINGUEM_VE}</span>;
  } else if (pausa) {
    classe += ' tc-linha-da-vez--pausa';
    conteudo = <FaixaDaPausaNaMesa pausa={pausa} reduzido={reduzido} />;
  } else if (anuncio) {
    classe += ' tc-linha-da-vez--anuncio';
    conteudo = (
      <span>
        {anuncio.map((linha, i) => (
          <span key={i} className="tc-anuncio-linha">
            {linha}
          </span>
        ))}
      </span>
    );
  } else {
    const linha = linhaDaVez(visao);
    if (linha?.tipo === 'sua') classe += ' tc-linha-da-vez--sua';
    conteudo = linha && (
      <span>
        {partesDaLinha(linha, (lugar) => nomeDoLugar(visao, jogadores, lugar), (lugar) => nomeCurto(nomeDoLugar(visao, jogadores, lugar), telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined))}
      </span>
    );
  }
  return (
    // Atômica: na troca de vez só o nome muda no DOM, e o leitor de tela leria só "Caio", não "Vez de Caio".
    <div className={classe} aria-live="polite" aria-atomic="true">
      {conteudo}
    </div>
  );
}

/**
 * A faixa a giz da mesa parada ([14]): "Esperando Duda…" (os nomes na cor da dupla; as reticências
 * andam, 1 passo por segundo, paradas no movimento reduzido), "O jogo continua quando voltar." e as
 * linhas a mais. Cresce para cima, por cima da beira da mesa, como o anúncio da vaza.
 */
function FaixaDaPausaNaMesa({ pausa, reduzido }: { pausa: FaixaDaPausa; reduzido: boolean }) {
  return (
    <span className="tc-faixa-pausa">
      <span className="tc-faixa-pausa-titulo">
        Esperando{' '}
        {pausa.lugares.map((lugar, i) => (
          <span key={lugar}>
            {i > 0 && (i === pausa.lugares.length - 1 ? ' e ' : ', ')}
            <b className={`tc-dupla-${COR_DA_DUPLA[duplaDe(lugar)]}`}>{pausa.nomes[i]}</b>
          </span>
        ))}
        {pausa.reticencias && (
          <span className={`tc-reticencias${reduzido ? ' tc-reticencias--paradas' : ''}`} aria-hidden="true">
            <i>.</i>
            <i>.</i>
            <i>.</i>
          </span>
        )}
      </span>
      <span className="tc-faixa-pausa-linha">{pausa.continua}</span>
      {pausa.extras.map((linha) => (
        <span key={linha} className="tc-faixa-pausa-linha tc-faixa-pausa-linha--extra">
          {linha}
        </span>
      ))}
    </span>
  );
}

/**
 * O balão de quem está no lugar pedido ([14]): "Duda quer o lugar de volta." · Devolver /
 * Continuar jogando, logo acima da barra do polegar, por cima das costas da mão (que não dizem
 * nada): a vira, os marcadores e as cartas da mesa ficam à vista. Nada trava enquanto ele está
 * aberto: fora dos dois botões, o dedo passa para a mão (segurar abre a mão e o balão espera). O
 * "voltar" do celular é o Continuar jogando (o botão seguro, 4.20), mas só com nada mais aberto (o
 * pedido chega sozinho: com o menu aberto, o "voltar" fecha o menu). Sem conexão, os dois apagam.
 */
function BalaoDoPedido({ texto, dar, travada }: { texto: string; dar: string; travada: boolean }) {
  const { enviar } = useTruco();
  const manter = useCallback(() => enviar({ tipo: 'manterLugar' }), [enviar]);
  useFechaNoVoltar(!travada, manter, true);
  return (
    <span className="tc-balao-do-pedido" role="group" aria-label={texto}>
      <span className="tc-balao-do-pedido-texto" role="status">
        {texto}
      </span>
      <span className="tc-balao-do-pedido-botoes">
        <button type="button" className="tc-botao tc-botao--pequeno tc-botao--principal" disabled={travada} onClick={() => enviar({ tipo: 'cederLugar' })}>
          {dar}
        </button>
        <button type="button" className="tc-botao tc-botao--pequeno" disabled={travada} onClick={manter}>
          {TEXTO_CONTINUAR_JOGANDO}
        </button>
      </span>
    </span>
  );
}

/** As cartas da vaza em miniatura na linha da vez ([6]): a forma da dupla e o índice de cada uma. */
function VazaEmMiniatura({ cartas }: { cartas: readonly CartaNaMesa[] }) {
  const rotulo = cartas.map((c) => (c.coberta || c.carta === null ? 'coberta' : nomeDaCarta(c.carta).toLowerCase())).join(', ');
  return (
    <div className="tc-linha-da-vez tc-linha-da-vez--miniatura" role="img" aria-label={`Na mesa: ${rotulo}`}>
      {cartas.map((c) => {
        const lida = c.coberta || c.carta === null ? null : lerCarta(c.carta);
        return (
          <span key={c.lugar} className={`tc-mini tc-dupla-${COR_DA_DUPLA[c.dupla]}${c.ganhando ? ' tc-mini--ganhando' : ''}`}>
            <Forma dupla={COR_DA_DUPLA[c.dupla]} />
            {lida ? (
              <span className={`tc-mini-carta${naipeVermelho(lida.naipe) ? ' tc-mini-carta--vermelha' : ''}`}>
                {lida.posto}
                <NaipeDesenhado naipe={lida.naipe} />
              </span>
            ) : (
              <span className="tc-mini-carta tc-mini-carta--coberta" />
            )}
          </span>
        );
      })}
    </div>
  );
}

/**
 * A linha com os nomes pintados na cor da dupla. Com dois nomes, os curtos ("Esperando Caio ou
 * Duda…", "Caio e Duda estão decidindo…", "Esperando Caio e Duda…"): com os inteiros, o que importa
 * no fim da linha ("estão decidindo…") sumia nas reticências com nomes longos.
 */
function partesDaLinha(linha: LinhaDaVez, nome: (lugar: number) => string, curto: (lugar: number) => string) {
  const pintado = (lugar: number, texto = nome(lugar)) => (
    <b key={lugar} className={`tc-dupla-${COR_DA_DUPLA[duplaDe(lugar)]}`}>
      {texto}
    </b>
  );
  const juntos = (lugares: number[], separador: string, texto: (lugar: number) => string = nome) =>
    lugares.flatMap((lugar, i) => (i === 0 ? [pintado(lugar, texto(lugar))] : [<span key={`s${lugar}`}>{separador}</span>, pintado(lugar, texto(lugar))]));
  switch (linha.tipo) {
    case 'sua':
      return TEXTO_SUA_VEZ;
    case 'vez':
      return <>Vez de {pintado(linha.lugar)}</>;
    case 'resposta':
      // As reticências do fim não dobram quando o último nome curto já termina nelas ("Duduzin…").
      return (
        <>
          Esperando {juntos(linha.lugares, ' ou ', curto)}
          {curto(linha.lugares.at(-1)!).endsWith('…') ? '' : '…'}
        </>
      );
    case 'decidindo':
      return <>{juntos([linha.dupla, linha.dupla + 2], ' e ', curto)} estão decidindo…</>;
    case 'esperando':
      return (
        <>
          Esperando {juntos(linha.lugares, ' e ', linha.lugares.length > 1 ? curto : nome)}
          {(linha.lugares.length > 1 ? curto : nome)(linha.lugares.at(-1)!).endsWith('…') ? '' : '…'}
        </>
      );
  }
}

/**
 * Quem assiste, no lugar da mão ([15]): "Você está assistindo" e, por cima da área toda, o toque de
 * segurar para ver as 4 mãos (só com a visão ligada e fora da mão de ferro; soltar esconde; nos
 * botões da área, segurar um instante também vale, e o toque curto continua sendo o clique). Com a
 * mesa parada, "Sentar no lugar de Duda" (em destaque para o 1º de próximo: "Edu, a vez é sua");
 * para quem voltou e achou alguém no lugar, "Edu está no seu lugar." · Pedir o lugar de volta ([14]);
 * o meu pedido esperando ou recusado; e a fila. Com "Mostrar a mão sem segurar" (`semSegurar`), as
 * mãos ficam à vista sem segurar (a partida as passa à mesa) e não há área de segurar.
 */
function MaoDeQuemAssiste({
  segurando,
  aoSegurar,
  aoSentar,
  semSegurar,
}: {
  segurando: boolean;
  aoSegurar: (sim: boolean) => void;
  aoSentar: (lugar: number) => void;
  semSegurar: boolean;
}) {
  const { visao, jogadores, enviar, status, ajusteDoRelogio, telaPequena } = useTruco();
  const letras = telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined;
  const travada = semConexao(status);
  const ve = oQueQuemAssisteVe(visao);
  const sentar = lugaresParaSentar(visao, jogadores, letras);
  const ocupado = quemEstaNoMeuLugar(visao, jogadores, letras);
  const agora = Date.now() + ajusteDoRelogio;
  const meu = meuPedidoDeLugar(visao, jogadores, agora, letras);
  // Recusado: o botão volta sozinho depois dos 30 s.
  const [, redesenhar] = useState(0);
  const ate = meu?.tipo === 'recusado' ? meu.ate : null;
  useEffect(() => {
    if (ate === null) return;
    const t = setTimeout(() => redesenhar((n) => n + 1), Math.max(0, ate - (Date.now() + ajusteDoRelogio)) + 20);
    return () => clearTimeout(t);
  }, [ate, ajusteDoRelogio]);
  const fila = sentar.lugares.length > 0 ? null : botaoDaFila(visao);
  const meuNome = nomeCurto(nomeDe(visao.eu, jogadores), letras);

  // Segurar para ver: o dedo (ou Espaço/Enter) na área toda; soltar, perder o dedo ou sair da tela esconde.
  const podeSegurar = ve === 'ver' && !travada && !semSegurar;
  const dedo = useRef<number | null>(null);
  useEffect(() => {
    if (!segurando) {
      dedo.current = null;
      return;
    }
    const soltar = () => {
      dedo.current = null;
      aoSegurar(false);
    };
    window.addEventListener('blur', soltar);
    return () => window.removeEventListener('blur', soltar);
  }, [segurando, aoSegurar]);
  const apertar = (ev: PointerEvent<HTMLDivElement>) => {
    if (!podeSegurar || dedo.current !== null || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.preventDefault();
    dedo.current = ev.pointerId;
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      // sem captura, o pointerup vem mesmo assim
    }
    aoSegurar(true);
  };
  const soltar = (ev: PointerEvent<HTMLDivElement>) => {
    if (ev.pointerId !== dedo.current) return;
    dedo.current = null;
    aoSegurar(false);
  };
  // O dedo que começa num botão da área (a fila, o "Sentar no lugar de…", que em 320 px ocupam a
  // largura toda, bem onde o dedo segura): um toque curto é o clique do botão; segurando, mostra as
  // mãos como o resto da área, e o clique que o navegador manda ao soltar não vale.
  const noBotao = useRef<{ id: number; parar: () => void } | null>(null);
  const engolirCliqueAte = useRef(-Infinity);
  useEffect(() => () => noBotao.current?.parar(), []);
  const apertarNoBotao = (ev: PointerEvent<HTMLDivElement>) => {
    if (!podeSegurar || dedo.current !== null || noBotao.current !== null || !ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    if (!(ev.target instanceof Element) || ev.target.closest('button') === null) return;
    const id = ev.pointerId;
    const tempo = setTimeout(() => {
      dedo.current = id;
      aoSegurar(true);
    }, SEGURAR_NO_BOTAO_MS);
    // O dedo pode soltar fora da área (o mouse): quem ouve é a janela.
    const aoSoltar = (fim: globalThis.PointerEvent) => {
      if (fim.pointerId !== id) return;
      parar();
      if (dedo.current !== id) return;
      dedo.current = null;
      engolirCliqueAte.current = performance.now() + CLIQUE_DEPOIS_DO_DEDO_MS;
      aoSegurar(false);
    };
    const parar = () => {
      clearTimeout(tempo);
      window.removeEventListener('pointerup', aoSoltar, true);
      window.removeEventListener('pointercancel', aoSoltar, true);
      noBotao.current = null;
    };
    window.addEventListener('pointerup', aoSoltar, true);
    window.addEventListener('pointercancel', aoSoltar, true);
    noBotao.current = { id, parar };
  };
  const engolirClique = (ev: MouseEvent<HTMLDivElement>) => {
    if (performance.now() >= engolirCliqueAte.current) return;
    engolirCliqueAte.current = -Infinity;
    ev.preventDefault();
    ev.stopPropagation();
  };
  const teclaDesce = (ev: KeyboardEvent<HTMLDivElement>) => {
    if ((ev.key !== ' ' && ev.key !== 'Enter') || ev.repeat || !podeSegurar) return;
    ev.preventDefault();
    aoSegurar(true);
  };
  const teclaSobe = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === ' ' || ev.key === 'Enter') aoSegurar(false);
  };

  const pedirDeVolta = ocupado !== null && (meu === null || meu.lugar !== ocupado.lugar || meu.tipo === 'recusado');
  return (
    <div
      className={`tc-mao tc-mao--assistindo${segurando ? ' tc-mao--segurando' : ''}`}
      onPointerDown={apertarNoBotao}
      onClickCapture={engolirClique}
      onContextMenu={(ev) => podeSegurar && ev.preventDefault()}
    >
      {podeSegurar && (
        <div
          className="tc-assistindo-toque"
          role="button"
          tabIndex={0}
          aria-label={TEXTO_SEGURE_PARA_VER_AS_MAOS}
          aria-pressed={segurando}
          onPointerDown={apertar}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onLostPointerCapture={soltar}
          onContextMenu={(ev) => ev.preventDefault()}
          onKeyDown={teclaDesce}
          onKeyUp={teclaSobe}
          onBlur={() => aoSegurar(false)}
        />
      )}
      <p className={`tc-assistindo-titulo${sentar.destaque ? ' tc-assistindo-titulo--vez' : ''}`}>
        {sentar.destaque ? textoAVezEhSua(meuNome) : TEXTO_VOCE_ESTA_ASSISTINDO}
      </p>
      {/* A dica de segurar só quando nada mais precisa do espaço (em 320 × 600 a área é curta). */}
      {ve !== null && sentar.lugares.length === 0 && ocupado === null && !(semSegurar && ve === 'ver') && (
        <p className="tc-assistindo-segurar">{ve === 'ver' ? TEXTO_SEGURE_PARA_VER_AS_MAOS : ve === 'ferro' ? TEXTO_FERRO_NINGUEM_VE : TEXTO_NAO_VE_AS_MAOS}</p>
      )}
      {sentar.lugares.length > 0 && (
        <span className="tc-assistindo-botoes">
          {sentar.lugares.map((l) => (
            <button
              key={l.lugar}
              type="button"
              className={`tc-botao tc-botao--pequeno${sentar.destaque ? ' tc-botao--principal' : ''}`}
              disabled={travada}
              onClick={() => aoSentar(l.lugar)}
            >
              {textoSentarNoLugarDe(l.nome)}
            </button>
          ))}
        </span>
      )}
      {ocupado && <p className="tc-assistindo-linha">{ocupado.texto}</p>}
      {pedirDeVolta && (
        <button type="button" className="tc-botao tc-botao--pequeno" disabled={travada || meu?.tipo === 'recusado'} onClick={() => enviar({ tipo: 'pedirLugar', lugar: ocupado.lugar })}>
          {TEXTO_PEDIR_O_LUGAR_DE_VOLTA}
        </button>
      )}
      {meu && (
        <p className="tc-assistindo-linha" role="status">
          {meu.texto}
        </p>
      )}
      {fila && !ocupado && (
        <button
          type="button"
          className="tc-botao tc-botao--pequeno"
          disabled={travada}
          onClick={() => enviar({ tipo: visao.fila.includes(visao.eu) ? 'sairDaFila' : 'entrarNaFila' })}
        >
          {fila}
        </button>
      )}
    </div>
  );
}

/**
 * "Sentar no lugar de Duda?" ([14]): a folha com a pergunta e Sentar / Cancelar; o "voltar" do
 * celular e Esc cancelam (4.20). Dois ao mesmo tempo: o primeiro vale, o outro lê "Edu já sentou.".
 */
function ConfirmarSentar({ lugar, fechar }: { lugar: number; fechar: () => void }) {
  const { visao, jogadores, enviar, telaPequena, status } = useTruco();
  useFechaNoVoltar(true, fechar);
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const seguro = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    seguro.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="tc-folha-fundo" ref={fundo} onClick={fechar}>
      <div className="tc-folha" role="alertdialog" aria-modal="true" aria-labelledby="tc-confirma-sentar" onClick={(e) => e.stopPropagation()}>
        <p id="tc-confirma-sentar" className="tc-folha-pergunta">
          {confirmacaoDeSentar(visao, jogadores, lugar, telaPequena ? LETRAS_NA_TELA_PEQUENA : undefined)}
        </p>
        <div className="tc-folha-botoes">
          {/* Sem conexão, o Sentar apaga (a ação não chegaria); a folha fica, para quando a sala voltar. */}
          <button
            type="button"
            className="tc-botao tc-botao--principal"
            disabled={semConexao(status)}
            onClick={() => {
              enviar({ tipo: 'sentar', lugar });
              fechar();
            }}
          >
            {TEXTO_SENTAR}
          </button>
          <button ref={seguro} type="button" className="tc-botao" onClick={fechar}>
            {TEXTO_CANCELAR}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * O chip do valor ([6]): "Vale 1" apagado; com truco aceito, na cor de quem pediu por último, com um
 * pulo ao mudar. "Mão de onze · vale 3" vai em duas linhas: numa só, a lousa ao lado ficaria espremida
 * em 360 px (os nomes e os riscos sumiriam).
 */
function ChipDoValor({ texto, dupla, reduzido }: { texto: string; dupla: Dupla | null; reduzido: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const partes = texto.split(' · ');
  const antes = useRef(texto);
  useLayoutEffect(() => {
    if (antes.current === texto) return;
    antes.current = texto;
    const pulo = pularChip(el.current, reduzido);
    return () => pulo?.cancel();
  }, [texto, reduzido]);
  return (
    <span
      className={`tc-chip-valor${dupla !== null ? ` tc-chip-valor--valendo tc-dupla-${COR_DA_DUPLA[dupla]}` : ''}${partes.length > 1 ? ' tc-chip-valor--duas' : ''}`}
      ref={el}
      aria-live="polite"
    >
      {partes.length > 1 ? partes.map((parte, i) => <span key={i}>{parte}</span>) : texto}
    </span>
  );
}

/**
 * O painel da dupla desafiada ([8]), no lugar da barra do polegar: ACEITO · CORRO · aumentar, nessa
 * ordem para todos, os três de toque firme. O CORRO diz quem leva e quanto ("● Ana·Bia +1"); sem
 * espaço para os nomes em 2 linhas, fica "● +1" (a forma e a cor dizem a dupla; o leitor de tela
 * lê os nomes). Sem o aumentar, ficam dois botões, mais largos.
 */
function PainelNaTela({
  painel,
  reinicio,
  respondida,
  aoResponder,
  aoCedo,
  travada,
  confirmar,
}: {
  painel: PainelDaResposta;
  reinicio: string;
  /** A resposta que este celular já mandou (até a mesa mudar ou a sala recusar): os outros botões apagam. */
  respondida: Resposta | null;
  aoResponder: (resposta: Resposta) => void;
  aoCedo: () => void;
  /** Sem conexão: nenhum botão aperta. */
  travada: boolean;
  /** "Mostrar a mão sem segurar": cada botão pede a confirmação (um toque e o "sim"), sem anel. */
  confirmar?: (confirmacao: ConfirmacaoDoGrito) => (disparar: () => void) => void;
}) {
  const { aceito, corro, aumentar } = painel;
  const apagado = (resposta: Resposta) => travada || (respondida !== null && respondida !== resposta);
  return (
    <div className={`tc-painel-resposta${aumentar ? '' : ' tc-painel-resposta--dois'}`} role="group" aria-label="Responder ao truco">
      <BotaoFirme
        forma="largo"
        className="tc-resposta tc-resposta--aceito"
        rotulo={`ACEITO: ${textoValeNoBotao(aceito)}`}
        aoDisparar={() => aoResponder('aceito')}
        aoCedo={aoCedo}
        reinicio={reinicio}
        desligado={apagado('aceito')}
        confirmar={confirmar?.(confirmacaoDaResposta('aceito', textoVale(aceito)))}
      >
        <span className="tc-resposta-palavra">ACEITO</span>
        <span className="tc-resposta-linha">{textoValeNoBotao(aceito)}</span>
      </BotaoFirme>
      <BotaoFirme
        forma="largo"
        className="tc-resposta tc-resposta--corro"
        rotulo={`CORRO: ${corro.falado}`}
        aoDisparar={() => aoResponder('corro')}
        aoCedo={aoCedo}
        reinicio={reinicio}
        desligado={apagado('corro')}
        confirmar={confirmar?.(confirmacaoDaResposta('corro', corro.falado))}
      >
        <span className="tc-resposta-palavra">CORRO</span>
        <LinhaDoCorro dupla={corro.dupla} nomes={corro.nomes} tentos={corro.tentos} />
      </BotaoFirme>
      {aumentar && (
        <BotaoFirme
          forma="largo"
          className="tc-resposta tc-resposta--aumentar"
          rotulo={`${aumentar.grito} ${textoValeSeAceito(aumentar.valor)}`}
          aoDisparar={() => aoResponder('aumentar')}
          aoCedo={aoCedo}
          reinicio={reinicio}
          desligado={apagado('aumentar')}
          confirmar={confirmar?.(confirmacaoDoPedido(aumentar.grito, aumentar.valor))}
        >
          <span className="tc-resposta-palavra">{aumentar.grito}</span>
          <span className="tc-resposta-linha">{textoValeSeAceito(aumentar.valor)}</span>
        </BotaoFirme>
      )}
    </div>
  );
}

/** Depois de trocar pelo dedo, o clique que o navegador ainda manda não troca de novo (ms). */
const CLIQUE_DEPOIS_DO_DEDO_MS = 700;

/**
 * "Ver as de Bia ⇄" / "Ver as minhas ⇄" ([11]): troca qual mão o leque mostra. Vale com o outro
 * dedo segurando a mão: um segundo dedo não vira "clique" em todo navegador, então o toque troca ao
 * soltar o dedo (`pointerup`); o mouse e o teclado trocam pelo clique.
 */
function BotaoDeTrocar({ mostrandoParceiro, nome, aoTrocar }: { mostrandoParceiro: boolean; nome: string; aoTrocar: () => void }) {
  const dedo = useRef<number | null>(null);
  const trocouPeloDedo = useRef(-Infinity);
  return (
    <button
      type="button"
      className="tc-botao tc-botao--pequeno tc-mesa-troca"
      aria-pressed={mostrandoParceiro}
      onPointerDown={(ev) => {
        if (ev.pointerType !== 'mouse') dedo.current = ev.pointerId;
      }}
      onPointerUp={(ev) => {
        if (ev.pointerId !== dedo.current) return;
        dedo.current = null;
        trocouPeloDedo.current = performance.now();
        aoTrocar();
      }}
      onPointerCancel={() => {
        dedo.current = null;
      }}
      onClick={() => {
        if (performance.now() - trocouPeloDedo.current < CLIQUE_DEPOIS_DO_DEDO_MS) return;
        aoTrocar();
      }}
    >
      {mostrandoParceiro ? TEXTO_VER_AS_MINHAS : textoVerAsDe(nome)}
      <span aria-hidden="true"> ⇄</span>
    </button>
  );
}

/**
 * A decisão da mão de onze ([11]), no lugar da barra do polegar, para a dupla com 11: JOGAR · "vale
 * 3" e CORRER · "● Caio·Duda +1", os dois de toque firme. Depois de uma escolha, a outra apaga até a
 * mesa mudar.
 */
function PainelDaOnzeNaTela({
  painel,
  reinicio,
  decidida,
  aoDecidir,
  aoCedo,
  travada,
  confirmar,
}: {
  painel: PainelDaOnze;
  reinicio: string;
  /** O que este celular já mandou (até a mesa mudar ou a sala recusar). */
  decidida: boolean | null;
  aoDecidir: (jogar: boolean) => void;
  aoCedo: () => void;
  /** Sem conexão: nenhum botão aperta. */
  travada: boolean;
  /** "Mostrar a mão sem segurar": cada botão pede a confirmação, sem anel. */
  confirmar?: (confirmacao: ConfirmacaoDoGrito) => (disparar: () => void) => void;
}) {
  const { jogar, correr } = painel;
  return (
    <div className="tc-painel-resposta tc-painel-resposta--dois tc-painel-onze" role="group" aria-label="Mão de onze: jogar ou correr">
      <BotaoFirme
        forma="largo"
        className="tc-resposta tc-resposta--jogar"
        rotulo={`${TEXTO_JOGAR}: ${textoValeNoBotao(jogar)}`}
        aoDisparar={() => aoDecidir(true)}
        aoCedo={aoCedo}
        reinicio={reinicio}
        desligado={travada || decidida === false}
        confirmar={confirmar?.(confirmacaoDaOnze(true, textoVale(jogar)))}
      >
        <span className="tc-resposta-palavra">{TEXTO_JOGAR}</span>
        <span className="tc-resposta-linha">{textoValeNoBotao(jogar)}</span>
      </BotaoFirme>
      <BotaoFirme
        forma="largo"
        className="tc-resposta tc-resposta--corro"
        rotulo={`${TEXTO_CORRER}: ${correr.falado}`}
        aoDisparar={() => aoDecidir(false)}
        aoCedo={aoCedo}
        reinicio={reinicio}
        desligado={travada || decidida === true}
        confirmar={confirmar?.(confirmacaoDaOnze(false, correr.falado))}
      >
        <span className="tc-resposta-palavra">{TEXTO_CORRER}</span>
        <LinhaDoCorro dupla={correr.dupla} nomes={correr.nomes} tentos={correr.tentos} />
      </BotaoFirme>
    </div>
  );
}

/** "● Ana·Bia +1": os nomes curtos só se couberem numa linha (o "+1" pode descer para a 2ª); senão, "● +1". */
function LinhaDoCorro({ dupla, nomes, tentos }: { dupla: Dupla; nomes: string; tentos: number }) {
  const linha = useRef<HTMLSpanElement>(null);
  const medida = useRef<HTMLSpanElement>(null);
  const [cabe, setCabe] = useState(true);
  const [, redesenhar] = useState(0);
  useEffect(() => {
    const aoMudar = () => redesenhar((n) => n + 1);
    window.addEventListener('resize', aoMudar);
    return () => window.removeEventListener('resize', aoMudar);
  }, []);
  // A medida dos nomes fica sempre na página (invisível): dá para conferir de novo ao girar a tela.
  useLayoutEffect(() => {
    const l = linha.current;
    const m = medida.current;
    if (!l || !m) return;
    const agora = m.offsetWidth + FORMA_NO_BOTAO <= l.clientWidth;
    if (agora !== cabe) setCabe(agora);
  });
  return (
    <span className={`tc-resposta-linha tc-dupla-${COR_DA_DUPLA[dupla]}`} ref={linha}>
      <span className="tc-resposta-nomes">
        <Forma dupla={COR_DA_DUPLA[dupla]} />
        {cabe && nomes}
      </span>{' '}
      <span className="tc-resposta-tentos">+{tentos}</span>
      <span className="tc-resposta-medida" ref={medida} aria-hidden="true">
        {nomes}
      </span>
    </span>
  );
}
