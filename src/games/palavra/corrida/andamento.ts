/**
 * O andamento da corrida na tela (design 5.3 e 7): a palavra da vez, a que está saindo, o que está
 * escrito, o palpite à espera do servidor, a contagem da largada e o placar. Sem DOM e sem React: a tela
 * assina e desenha. Quem confere é a sala; aqui se decide o que mostrar enquanto isso.
 *
 * - **Assim que a resposta chega, as teclas escrevem na palavra seguinte.** A que acabou vira uma grade
 *   que sai por cima, no seu tempo, sem segurar ninguém.
 * - O que se escreve entre o TENTAR e a resposta só fica se a palavra continuar.
 * - O contador e a fita mudam quando a barra chega neles, não antes.
 * - Sem internet, a corrida não para e as letras ficam. Nada é reenviado sozinho (envio.ts).
 * - No fim, o teclado se cala e o recado diz por quê; quem completou a meta ainda vê a última barra voar.
 *   Quem troca esta tela pelo placar é a Corrida.
 */
import type { Sala } from '../../../core/jogo';
import { acertoNaCorrida, lanceFalado } from '../anuncios';
import { LETRAS, TENTATIVAS, type Lance } from '../motor/dicas';
import { chave } from '../palavras/leitor';
import { EM_BRANCO, letrasDe, teclar, tocarCasa, type Rascunho } from '../rascunho';
import { roteiroDoFechamento, roteiroDoPalpite, VIBRA, type SomNoRoteiro } from '../roteiro';
import type { NomeDoSom } from '../som';
import type { Tecla } from '../teclaFisica';
import { acabouAgora, ESSA_FICOU, faltamLetras, faltaUma, INTERNET_VOLTOU, JA_TENTOU, naLargada, nomeCurto, PALPITE_PASSADO, PULOU, SEM_INTERNET, SEM_RESPOSTA, VALENDO } from '../textos';
import { criarCronometro, segundosAte, type Cronometro } from './cronometro';
import { desfechoDo, type Envio, type Sinais } from './envio';
import type { AcaoDaCorrida, Fim, LanceVisivel, LinhaDoPlacar, MinhaCorrida, VisaoDaCorrida } from './tipos';

/** O recado toma o lugar da fita por este tempo (design 7.4). */
export const RECADO_NA_CORRIDA_MS = 1500;
/** Quanto o "Certeza?" espera o segundo toque. */
export const CERTEZA_MS = 2000;
/** Sem resposta, o jogo confere a conexão; e, se nem assim vier nada, devolve as letras. */
export const CONFERIR_MS = 3000;
export const DESISTIR_MS = 8000;

/** Um palpite com a grafia que o servidor mandou. */
export interface LanceNaTela extends Lance {
  grafia: string;
}

export interface GradeNaTela {
  palavra: number;
  lances: readonly LanceNaTela[];
  /** Quantas casas de cada palpite já mostraram a dica (0 a 5). */
  mostradas: readonly number[];
  /**
   * vez: a que se escreve. nova: também, mas ainda escondida por baixo da que sai. As outras são da
   * palavra que acabou: revela (o último palpite), barra (o acerto salta), voa (vai para o contador)
   * ou some (a que ficou e a pulada).
   */
  passo: 'nova' | 'vez' | 'revela' | 'barra' | 'voa' | 'some';
}

export interface AndamentoDaCorrida {
  conectado: boolean;
  /** As que estão saindo e, por último, a da vez. */
  grades: readonly GradeNaTela[];
  rascunho: Rascunho;
  /** O palpite que o servidor ainda não respondeu. */
  enviado: string | null;
  /** certeza: falta o segundo toque. indo: pediu, e a palavra nova está a caminho. */
  pulo: null | 'certeza' | 'indo';
  /** `n` muda a cada recado: o mesmo texto de novo é outro recado. */
  recado: { texto: string; n: number } | null;
  /** O que o leitor de tela fala agora: só o que é meu, os recados, a largada e o fim. */
  falado: { texto: string; n: number } | null;
  /** A cada palpite recusado, o trilho vai e volta. */
  recusas: number;
  /** Os meus acertos no contador: soma quando a barra chega. */
  meus: number;
  placar: readonly LinhaDoPlacar[];
  /** Segundos até a largada; 0: valendo. */
  largada: number;
  /** A corrida acabou: o que dizer até o placar chegar. null: ainda vale. */
  acabou: string | null;
}

export interface ControleDaCorrida {
  readonly atual: AndamentoDaCorrida;
  assinar(aoMudar: () => void): () => void;
  /** Uma tecla, da tela ou do teclado físico. */
  tecla(tecla: Tecla): void;
  /** Tocar numa casa da linha da vez: escolhe a letra para corrigir. */
  casa(casa: number): void;
  /** Começa a acompanhar a sala e a contagem. Devolve a função que para tudo. */
  ligar(): () => void;
}

export interface OpcoesDaCorrida {
  /** A sala, com a corrida andando e eu nela. */
  sala: Pick<Sala<VisaoDaCorrida>, 'atual' | 'assinar' | 'enviar' | 'conferirConexao'>;
  eu: string;
  /** Movimento reduzido agora. */
  reduzido: () => boolean;
  tocar: (nome: NomeDoSom, emMs?: number) => void;
  vibrar: (padrao: number | readonly number[]) => void;
}

const naTela = (lances: readonly LanceVisivel[]): LanceNaTela[] => lances.map((l) => ({ ...l, letras: chave(l.grafia) }));

/** As casas à vista de cada palpite: as que já estavam, e as do último, se é novo, do zero. */
function mostradasDe(lances: readonly unknown[], antes: readonly number[]): number[] {
  return lances.map((_, i) => antes[i] ?? (i === lances.length - 1 ? 0 : LETRAS));
}

export function criarAndamentoDaCorrida({ sala, eu, reduzido, tocar, vibrar }: OpcoesDaCorrida): ControleDaCorrida {
  const ouvintes = new Set<() => void>();
  const esperas = new Set<ReturnType<typeof setTimeout>>();
  let fimDoRecado: ReturnType<typeof setTimeout> | undefined;
  let fimDaCerteza: ReturnType<typeof setTimeout> | undefined;
  let semResposta: ReturnType<typeof setTimeout> | undefined;
  let contagem: Cronometro | undefined;

  const { numero, meta, comecaEm, placar, minha: minhaNoComeco } = sala.atual.visao!.corrida!;
  const agora = () => Date.now() + sala.atual.ajusteDoRelogio;
  const certasDe = (linhas: readonly LinhaDoPlacar[], id = eu) => linhas.find((l) => l.id === id)?.certas ?? 0;

  let envio: Envio | null = null;
  /** A conexão caiu, e a visão de antes da queda ainda é a última que tenho. */
  let caiu = sala.atual.status !== 'conectado';
  let vista = sala.atual.visao;
  let avisoVisto = sala.atual.aviso;
  let ultimoPlacar = placar;
  /** Barras a caminho do contador: enquanto voam, a fita espera. */
  let voando = 0;

  // Quem volta no meio encontra tudo pronto, sem animação.
  const daVezPronta = ({ palavra, lances }: MinhaCorrida): GradeNaTela => ({ palavra, lances: naTela(lances), mostradas: lances.map(() => LETRAS), passo: 'vez' });

  let atual: AndamentoDaCorrida = {
    conectado: !caiu,
    grades: [daVezPronta(minhaNoComeco!)],
    rascunho: EM_BRANCO,
    enviado: null,
    pulo: null,
    recado: null,
    falado: null,
    recusas: 0,
    meus: certasDe(placar),
    placar,
    largada: segundosAte(comecaEm, agora()),
    acabou: null,
  };

  const mudar = (novo: Partial<AndamentoDaCorrida>) => {
    atual = { ...atual, ...novo };
    for (const ouvinte of ouvintes) ouvinte();
  };
  const daVez = () => atual.grades.at(-1)!;
  /** Muda uma grade, se ela ainda está na tela. */
  const naGrade = (palavra: number, novo: (g: GradeNaTela) => Partial<GradeNaTela>) =>
    mudar({ grades: atual.grades.map((g) => (g.palavra === palavra ? { ...g, ...novo(g) } : g)) });

  /** Daqui a tanto; o que é para já acontece já, antes de a tela desenhar. */
  const depois = (ms: number, fazer: () => void) => {
    if (ms === 0) return fazer();
    const espera = setTimeout(() => {
      esperas.delete(espera);
      fazer();
    }, ms);
    esperas.add(espera);
  };

  /** O que se fala numa mesma mudança da sala sai junto: a tela só desenharia a última frase. */
  let juntas: string[] | null = null;
  const falar = (texto: string) => {
    juntas?.push(texto);
    mudar({ falado: { texto: juntas ? juntas.join(' ') : texto, n: (atual.falado?.n ?? 0) + 1 } });
  };
  /** Um recado no lugar da fita, sem falar. */
  const mostrar = (texto: string) => {
    clearTimeout(fimDoRecado);
    fimDoRecado = setTimeout(() => mudar({ recado: null }), RECADO_NA_CORRIDA_MS);
    mudar({ recado: { texto, n: (atual.recado?.n ?? 0) + 1 } });
  };
  const avisar = (texto: string) => {
    mostrar(texto);
    falar(texto);
  };
  const recusar = (mensagem: string) => {
    tocar('recusa');
    vibrar(VIBRA.recusa);
    mudar({ recusas: atual.recusas + 1 });
    avisar(mensagem);
  };

  /* ---------------------------------------------------------------- Mandar e esperar */

  const esperarResposta = () => {
    clearTimeout(semResposta);
    semResposta = setTimeout(() => {
      sala.conferirConexao();
      semResposta = setTimeout(() => {
        // Caiu mesmo: quem resolve é a primeira visão da volta.
        if (!atual.conectado) return;
        if (envio) return devolver(SEM_RESPOSTA);
        mudar({ pulo: null });
        avisar(SEM_RESPOSTA);
      }, DESISTIR_MS - CONFERIR_MS);
    }, CONFERIR_MS);
  };
  const chegou = () => {
    clearTimeout(semResposta);
    envio = null;
  };

  const tentar = () => {
    if (!podeTentar(atual)) return;
    const letras = letrasDe(atual.rascunho);
    if (letras.length < LETRAS) return avisar(faltamLetras(letras.length));
    const { palavra, lances } = daVez();
    if (lances.some((l) => l.letras === letras)) return recusar(JA_TENTOU);
    // A palavra que este celular não conhece vai assim mesmo: a lista daqui pode ser antiga.
    envio = { corrida: numero, palavra, tentativa: lances.length, letras };
    mudar({ enviado: letras, rascunho: EM_BRANCO, recado: null });
    esperarResposta();
    sala.enviar({ tipo: 'palpite', ...envio } satisfies AcaoDaCorrida);
  };

  const pular = () => {
    if (situacaoDoPular(atual) === 'apagado') return;
    clearTimeout(fimDaCerteza);
    if (atual.pulo === null) {
      fimDaCerteza = setTimeout(() => mudar({ pulo: null }), CERTEZA_MS);
      return mudar({ pulo: 'certeza' });
    }
    // Daqui em diante, o que se escreve já é da palavra seguinte.
    mudar({ pulo: 'indo', rascunho: EM_BRANCO, recado: null });
    esperarResposta();
    sala.enviar({ tipo: 'pular', corrida: numero, palavra: daVez().palavra } satisfies AcaoDaCorrida);
  };

  /** O palpite não valeu: as letras voltam para o trilho, no lugar do que se escreveu depois. */
  const devolver = (mensagem: string | null) => {
    const { letras } = envio!;
    chegou();
    mudar({ enviado: null, rascunho: { casas: [...letras], tocada: null } });
    if (mensagem !== null) recusar(mensagem);
  };

  /* ---------------------------------------------------------------- O que chega da sala */

  const tocarTudo = (sons: readonly SomNoRoteiro[]) => sons.forEach(({ nome, emMs }) => tocar(nome, emMs));

  /** As dicas do último palpite, casa a casa. */
  const revelar = (palavra: number, linha: number, casas: readonly number[]) =>
    casas.forEach((em, casa) => depois(em, () => naGrade(palavra, (g) => ({ mostradas: g.mostradas.map((n, i) => (i === linha ? casa + 1 : n)) }))));

  /** O palpite valeu, e a palavra continua. */
  const responder = ({ palavra, lances }: MinhaCorrida) => {
    const linha = lances.length - 1;
    const novos = naTela(lances);
    // Dado como perdido e contado mesmo assim: as letras que tinham voltado para o trilho saem dele.
    const repetido = letrasDe(atual.rascunho) === novos[linha].letras;
    mudar({ enviado: null, rascunho: repetido ? EM_BRANCO : atual.rascunho });
    naGrade(palavra, (g) => ({ lances: novos, mostradas: mostradasDe(novos, g.mostradas) }));
    falar(lanceFalado(linha + 1, novos[linha]));
    const roteiro = roteiroDoPalpite(novos[linha].dicas, null, reduzido());
    tocarTudo(roteiro.sons);
    revelar(palavra, linha, roteiro.casas);
  };

  /** A palavra acabou: a grade dela sai por cima, e a da próxima já recebe as letras. */
  const fechar = (minha: MinhaCorrida) => {
    const velha = daVez();
    const nova = daVezPronta(minha);
    const { anterior } = minha;
    const rascunho = atual.pulo === 'indo' ? atual.rascunho : EM_BRANCO;
    if (anterior?.palavra !== velha.palavra) return mudar({ grades: [nova], enviado: null, pulo: null, rascunho });

    const lances = naTela(anterior.lances);
    const respondeu = lances.length > velha.lances.length;
    const roteiro = roteiroDoFechamento(respondeu ? lances.at(-1)!.dicas : [], anterior.como, reduzido());
    mudar({
      grades: [
        ...atual.grades.slice(0, -1),
        { palavra: velha.palavra, lances, mostradas: mostradasDe(lances, velha.mostradas), passo: 'revela' },
        { ...nova, passo: 'nova' },
      ],
      enviado: null,
      pulo: null,
      recado: null,
      rascunho,
    });
    if (anterior.como === 'certa') falar(acertoNaCorrida(lances.length, lances.at(-1)!, certasDe(ultimoPlacar), meta));
    else falar(anterior.como === 'pulada' ? PULOU : `${lanceFalado(lances.length, lances.at(-1)!)} ${ESSA_FICOU}`);
    tocarTudo(roteiro.sons);
    revelar(velha.palavra, lances.length - 1, roteiro.casas);

    const passar = (passo: GradeNaTela['passo']) => () => naGrade(velha.palavra, () => ({ passo }));
    if (anterior.como === 'certa') {
      voando++;
      depois(roteiro.festaEm!, () => {
        vibrar(VIBRA.acerto);
        passar('barra')();
      });
      if (roteiro.voaEm !== null) depois(roteiro.voaEm, passar('voa'));
      depois(roteiro.contaEm!, () => {
        voando--;
        contar();
      });
    } else {
      depois(roteiro.entraEm, () => {
        passar('some')();
        mostrar(anterior.como === 'pulada' ? PULOU : ESSA_FICOU);
      });
    }
    // Com a meta completa não há outra: a grade seguinte fica escondida até o placar chegar. E, sem o voo,
    // a barra espera ali com ela.
    const completei = certasDe(ultimoPlacar) >= meta;
    if (!completei) depois(roteiro.entraEm, () => naGrade(nova.palavra, (g) => (g.passo === 'nova' ? { passo: 'vez' } : {})));
    if (!completei || roteiro.voaEm !== null) depois(roteiro.saiEm, () => mudar({ grades: atual.grades.filter((g) => g.palavra !== velha.palavra) }));
  };

  const contar = () => {
    const antes = atual.placar;
    mudar({ meus: certasDe(ultimoPlacar) - voando, placar: voando ? antes : ultimoPlacar });
    // Alguém acabou de ficar a 1 da meta: um recado, uma vez. O meu já se lê no topo: se há outro, é dele.
    const quase = atual.placar.filter((l) => l.certas === meta - 1 && certasDe(antes, l.id) < l.certas);
    const quem = quase.find((l) => l.id !== eu) ?? quase[0];
    if (quem) avisar(faltaUma(nomeDe(quem.id)));
  };
  /** O nome curto de alguém; null: eu. */
  const nomeDe = (id: string) => (id === eu ? null : nomeCurto(sala.atual.jogadores.find((j) => j.id === id)!.nome));

  /** Acabou para todo mundo: o que eu tinha escrito, ou mandado e não valeu, fica no trilho, sem erro. */
  const terminar = ({ como }: Fim, [primeiro]: readonly LinhaDoPlacar[]) => {
    const rascunho = envio ? { casas: [...envio.letras], tocada: null } : atual.rascunho;
    chegou();
    const nome = nomeDe(primeiro.id);
    const acabou = acabouAgora(como, nome, meta);
    mudar({ acabou, enviado: null, pulo: null, recado: null, rascunho });
    falar(acabou);
    // Quem ganhou ouve a festa.
    if (como === 'meta' && nome === null) return;
    tocar('fim');
    vibrar(VIBRA.fim);
  };

  /** O que houve com o palpite, ou com o pulo, à espera. */
  const conferirEnvio = (minha: MinhaCorrida, sinais: Sinais, mensagem: string | null) => {
    if (envio) {
      const desfecho = desfechoDo(envio, minha, sinais);
      if (desfecho === 'devolvido') devolver(mensagem);
      else if (desfecho !== 'esperando') chegou();
    } else if (atual.pulo === 'indo' && (sinais.avisou || sinais.voltou || minha.palavra > daVez().palavra)) {
      chegou();
      if (minha.palavra === daVez().palavra) mudar({ pulo: null });
      if (mensagem !== null) avisar(mensagem);
    } else if (mensagem !== null) avisar(mensagem);
  };

  const aoMudarASala = () => {
    juntas = [];
    acompanhar();
    juntas = null;
  };
  const acompanhar = () => {
    const { status, visao, aviso } = sala.atual;
    const conectado = status === 'conectado';
    if (!conectado) caiu = true;
    if (conectado !== atual.conectado) {
      clearTimeout(fimDaCerteza);
      mudar({ conectado, pulo: atual.pulo === 'certeza' ? null : atual.pulo });
      if (atual.acabou === null) falar(conectado ? INTERNET_VOLTOU : SEM_INTERNET);
    }
    // O acerto do relógio pode ter mudado.
    contagem!.conferir();

    // Depois do fim nada mais muda aqui; e na corrida seguinte a tela já é outra.
    const corrida = visao?.corrida?.numero === numero ? visao.corrida : null;
    if (!corrida?.minha || atual.acabou !== null) return;
    const { minha } = corrida;
    if (visao !== vista) {
      vista = visao;
      ultimoPlacar = corrida.placar;
      conferirEnvio(minha, { avisou: false, voltou: caiu }, null);
      caiu = false;
      const g = daVez();
      if (minha.palavra > g.palavra) fechar(minha);
      else if (minha.lances.length > g.lances.length) responder(minha);
      contar();
      if (corrida.acabou) return terminar(corrida.acabou, corrida.placar);
    }
    if (aviso !== avisoVisto) {
      avisoVisto = aviso;
      // Repetido ou atrasado: nada se perdeu, e não há o que dizer.
      if (aviso) conferirEnvio(minha, { avisou: true, voltou: false }, aviso.mensagem === PALPITE_PASSADO ? null : aviso.mensagem);
    }
  };

  /* ---------------------------------------------------------------- A largada */

  const naContagem = (segundos: number, antes: number | null) => {
    const contando = atual.largada > 0;
    mudar({ largada: segundos });
    // "Preparar…" é falado uma vez só; depois, cada número e o "Valendo!".
    if (contando && (antes === null || segundos <= 3)) falar(segundos ? naLargada(segundos) : VALENDO);
    // Só toca o que se viu passar: quem volta do fundo não ouve tudo de uma vez.
    if (antes === segundos + 1 && segundos <= 3) tocar(segundos ? 'preparar' : 'largada');
  };

  return {
    get atual() {
      return atual;
    },
    assinar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    tecla(tecla) {
      if (atual.acabou !== null) return;
      if (tecla === 'pula') return pular();
      if (atual.pulo === 'certeza') {
        // Voltou a jogar: desistiu de pular.
        clearTimeout(fimDaCerteza);
        mudar({ pulo: null });
      }
      if (tecla === 'tenta') return tentar();
      // Depois da 6ª não há outra linha: ou acertou, ou a palavra ficou.
      if (envio?.tentativa === TENTATIVAS - 1) return;
      const { rascunho, som } = teclar(atual.rascunho, tecla);
      if (rascunho === atual.rascunho) return;
      if (som) tocar(som);
      mudar({ rascunho });
    },
    casa(casa) {
      const rascunho = tocarCasa(atual.rascunho, casa);
      if (atual.acabou === null && rascunho !== atual.rascunho) mudar({ rascunho });
    },
    ligar() {
      const soltar = sala.assinar(aoMudarASala);
      contagem = criarCronometro(comecaEm, agora, naContagem);
      aoMudarASala();
      return () => {
        soltar();
        contagem!.parar();
        esperas.forEach(clearTimeout);
        esperas.clear();
        for (const espera of [fimDoRecado, fimDaCerteza, semResposta]) clearTimeout(espera);
      };
    },
  };
}

/* ------------------------------------------------------------------ O que a tela pergunta */

/** Dá para mandar palpite agora: valendo, conectado e sem outro no caminho. */
export function podeTentar({ conectado, largada, acabou, enviado, pulo }: AndamentoDaCorrida): boolean {
  return conectado && !largada && acabou === null && enviado === null && pulo !== 'indo';
}

/** O Pular: apagado até o primeiro palpite da palavra. */
export function situacaoDoPular(a: AndamentoDaCorrida): 'apagado' | 'pronto' | 'certeza' {
  if (!podeTentar(a) || !a.grades.at(-1)!.lances.length) return 'apagado';
  return a.pulo === 'certeza' ? 'certeza' : 'pronto';
}

/** O que toma o lugar da fita; null: a fita. `forte`: a contagem e o fim. */
export function recadoDaCorrida({ acabou, conectado, largada, recado }: AndamentoDaCorrida): { texto: string; forte: boolean; n: number } | null {
  if (acabou !== null) return { texto: acabou, forte: true, n: 0 };
  if (!conectado) return { texto: SEM_INTERNET, forte: false, n: 0 };
  if (largada) return { texto: naLargada(largada), forte: true, n: 0 };
  return recado && { ...recado, forte: false };
}
