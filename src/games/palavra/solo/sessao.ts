/**
 * O modo um celular sem tela: liga a partida, o save e as estatísticas. A tela pede uma partida,
 * assina e envia palpites; guardar e contar acontecem aqui, uma vez por jogada aceita.
 *
 * O dia é perguntado a cada pedido, nunca guardado: o app pode ficar aberto até depois da meia-noite.
 * O que está guardado também se relê a cada pedido: o app instalado e uma aba do navegador dividem o
 * mesmo armazenamento, e um não pode apagar o que o outro jogou nem repetir o dia.
 */
import { criarPartidaLocal, type PartidaLocal } from '../../../core/partida-local';
import type { SaveDoJogo } from '../../../core/saves';
import { somarDias } from '../motor/dia';
import { abrirDicionario } from '../palavras/dicionario';
import { apagarNumeros, gravarEstatisticas, jaContou, lerEstatisticas, registrarFim, resultadoDoDia, SEM_ESTATISTICAS, type Estatisticas } from './estatisticas';
import { novaDoDia, novaLivre, regrasDoSolo, type Partida } from './regras';
import { aindaVale, filtrarSave, guardarPartida, lerSave, resumoDoSave, semExigente, type SaveDoPalavra } from './save';

/** O cartão "Palavra do dia" da entrada (design, tela [1]). */
export type SituacaoDoDia =
  | { tipo: 'feito' | 'noMeio'; partida: Partida }
  /** `hoje`: a data da que vai começar. `ontem`: a que ficou pela metade e ainda dá para terminar. */
  | { tipo: 'novo'; hoje: string; ontem: Partida | null };

export interface Solo {
  /** O save tinha algo estragado, que foi descartado. Só até a pessoa abrir outra partida. */
  readonly descartou: boolean;
  readonly estatisticas: Estatisticas;
  situacaoDoDia(): SituacaoDoDia;
  /** A partida livre no meio, ou null. */
  livreNoMeio(): Partida | null;
  /** A que o "Continuar partida" do catálogo abre, ou null. */
  ativa(): PartidaLocal<Partida> | null;
  /** A de hoje: continua, começa, ou, se já terminou, reabre só para ver. */
  jogarDia(exigente: boolean): PartidaLocal<Partida>;
  /** A de ontem, pela metade, ou null se não há. */
  terminarOntem(): PartidaLocal<Partida> | null;
  /** Continua a livre no meio ou sorteia outra. */
  jogarLivre(exigente: boolean): PartidaLocal<Partida>;
  /**
   * Ao voltar para esta aba: outra pode ter jogado, ou o dia virou. A do dia aberta sem nenhum palpite
   * ainda não tinha começado, e a que não é de hoje nem de ontem já não se continua: vale a de hoje.
   * Devolve o que vai no lugar da `partida` da tela, ou null se a da tela continua valendo.
   */
  reabrir(partida: Partida, exigente: boolean): PartidaLocal<Partida> | null;
  /** Vale para o que está guardado: a partida que já está na tela precisa ser pedida de novo. */
  desligarExigente(): void;
  apagarNumeros(): void;
}

export interface OpcoesDoSolo {
  /** O `kit.save` do jogo. */
  save: SaveDoJogo;
  /** A data do celular agora, 'AAAA-MM-DD'. */
  hoje: () => string;
  /** Relógio e sorteio (substituíveis nos testes). */
  agora?: () => number;
  aleatorio?: () => number;
}

export function abrirSolo({ save: guardado, hoje, agora = Date.now, aleatorio = Math.random }: OpcoesDoSolo): Solo {
  // A lista já fica aberta: no primeiro TENTAR, só isso passaria de 50 ms num celular lento.
  abrirDicionario();

  let save: SaveDoPalavra | null = null;
  let estatisticas = SEM_ESTATISTICAS;
  // Não coube no aparelho (armazenamento cheio): até fechar o app, vale o que está aqui.
  let saveSoAqui = false;
  let numerosSoAqui = false;

  const gravarSave = (novo: SaveDoPalavra | null) => {
    save = novo;
    if (novo) guardado.gravar(novo, resumoDoSave(novo));
    else guardado.apagar();
    // O `kit.save` não diz se coube: só relendo.
    saveSoAqui = JSON.stringify(guardado.ler()?.dados ?? null) !== JSON.stringify(novo);
  };

  const gravarNumeros = (novas: Estatisticas) => {
    if (novas === estatisticas) return;
    estatisticas = novas;
    numerosSoAqui = !gravarEstatisticas(novas);
  };

  /** A que já contou não continua: outra aba acabou antes, ou o app fechou entre o resultado e o save. */
  const semAsContadas = (s: SaveDoPalavra | null) => s && filtrarSave(s, (partida) => !jaContou(estatisticas, partida));

  /** Traz o que está guardado agora. Devolve se o save tinha algo estragado. */
  const reler = (): boolean => {
    if (!numerosSoAqui) estatisticas = lerEstatisticas();
    if (saveSoAqui) return false;
    const lido = lerSave(guardado.ler()?.dados, hoje());
    save = semAsContadas(lido.save);
    if (lido.mudou || save !== lido.save) gravarSave(save);
    return lido.descartou;
  };
  let descartou = reler();

  const abrir = (partida: Partida) =>
    criarPartidaLocal(regrasDoSolo, {
      retomar: partida,
      agora,
      aleatorio,
      aoMudar(nova) {
        reler();
        // Primeiro o resultado, depois o save: se o app fechar no meio, o dia não volta a abrir.
        gravarNumeros(registrarFim(estatisticas, nova));
        gravarSave(semAsContadas(guardarPartida(save, nova)));
      },
    });

  const sortear = (exigente: boolean) => novaLivre({ jogadas: estatisticas.jogadas, exigente, agora: agora(), aleatorio });

  const situacaoDoDia = (): SituacaoDoDia => {
    reler();
    const data = hoje();
    const feita = resultadoDoDia(estatisticas, data);
    if (feita) return { tipo: 'feito', partida: feita };
    if (save?.dia?.data === data) return { tipo: 'noMeio', partida: save.dia };
    return { tipo: 'novo', hoje: data, ontem: save?.dia?.data === somarDias(data, -1) ? save.dia : null };
  };

  /** A de hoje: a que está no meio, uma nova ou a que já acabou. */
  const partidaDeHoje = (exigente: boolean): Partida => {
    const situacao = situacaoDoDia();
    return situacao.tipo === 'novo' ? novaDoDia(situacao.hoje, exigente) : situacao.partida;
  };

  return {
    get descartou() {
      return descartou;
    },
    get estatisticas() {
      return estatisticas;
    },
    situacaoDoDia,
    livreNoMeio() {
      reler();
      return save?.livre ?? null;
    },
    ativa() {
      reler();
      return save ? abrir(save[save.ativa]!) : null;
    },
    jogarDia(exigente) {
      descartou = false;
      return abrir(partidaDeHoje(exigente));
    },
    terminarOntem() {
      const situacao = situacaoDoDia();
      return situacao.tipo === 'novo' && situacao.ontem ? abrir(situacao.ontem) : null;
    },
    jogarLivre(exigente) {
      descartou = false;
      reler();
      return abrir(save?.livre ?? sortear(exigente));
    },
    reabrir(partida, exigente) {
      reler();
      const { id, data, palpites, fim } = partida;
      if (fim) return null;
      const agoraVale =
        data === undefined
          ? // A livre que acabou em outra aba não tem o que mostrar: vem a próxima.
            (save?.livre ?? (jaContou(estatisticas, partida) ? sortear(exigente) : null))
          : (resultadoDoDia(estatisticas, data) ?? save?.dia ?? (palpites.length && aindaVale(data, hoje()) ? null : partidaDeHoje(exigente)));
      if (!agoraVale || (agoraVale.id === id && agoraVale.palpites.length <= palpites.length)) return null;
      return abrir(agoraVale);
    },
    desligarExigente() {
      reler();
      if (save) gravarSave(semExigente(save));
    },
    apagarNumeros() {
      reler();
      gravarNumeros(apagarNumeros(estatisticas));
    },
  };
}
