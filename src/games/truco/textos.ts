/**
 * As frases do Truco (só o vocabulário do jogo, decisão 19 do estudo). Cresce a cada etapa: o nome
 * curto das plaquinhas, o nome das cartas para o leitor de tela e as linhas da mesa de arrumar e
 * da mesa (etapa 5). Quem escolhe a frase de cada momento é consultas.ts.
 */
import type { Emoji, Objeto } from './arremessos';
import { APELIDO_DA_MANILHA, lerCarta, type Naipe, type Posto } from './cartas/pecas';
import type { EstiloDasManilhas } from './manilhas/roteiro';
import type { EstiloDeMesa, ModoDoSom } from './preferencias';

/* ------------------------------------------------------------------ Mesa de arrumar ([2]) */

/** "Falta 1 pessoa na mesa." / "Faltam 2 pessoas na mesa." */
export function textoFaltaGente(vazios: number): string {
  return vazios === 1 ? 'Falta 1 pessoa na mesa.' : `Faltam ${vazios} pessoas na mesa.`;
}

/** Sentado fora há menos da tolerância (a mesa ainda espera). */
export function textoEsperando(nome: string): string {
  return `Esperando ${nome}…`;
}

/**
 * Sentado fora da sala de verdade (passou da tolerância). Sem "ela"/"ele": o app não sabe o
 * gênero de quem está na mesa ("Caio está fora da sala. Espere ela voltar" ficaria errado).
 */
export function textoForaDaSala(nome: string): string {
  return `${nome} está fora da sala. Espere a pessoa voltar ou tire do lugar.`;
}

export function textoSoVoce(codigo: string): string {
  return `Só você aqui. Passe o código ${codigo} para a turma.`;
}

/** O que quem não arruma a mesa lê no lugar do Começar. */
export function textoQuemComeca(anfitriao: string): string {
  return `${anfitriao} começa a partida quando a mesa estiver pronta.`;
}

/** O lugar vago, no celular do 1º de próximo presente (em destaque). */
export function textoSenteAqui(nome: string): string {
  return `${nome}, sente aqui`;
}

/** O lugar vago, nos outros celulares, quando há alguém de próximo. */
export function textoVezDeSentar(nome: string): string {
  return `Vez de ${nome} sentar`;
}

/** O botão da fila de quem assiste: entrar, ou a posição e sair. */
export function textoDoBotaoDaFila(posicao: number | null): string {
  return posicao === null ? 'Ficar de próximo' : `Você é o ${posicao}º de próximo · Sair da fila`;
}

/** "Ana e Bia" (os nomes de uma dupla, na ordem dos lugares); "Ana, Bia e Caio" com mais. */
export function textoDaDupla(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes.join('');
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/* ------------------------------------------------------------------ A mesa ([6]) */

export const TEXTO_SUA_VEZ = 'Sua vez';

export function textoVezDe(nome: string): string {
  return `Vez de ${nome}`;
}

/** Com um pedido aberto, para quem pediu, o parceiro e quem assiste ([8]). */
export function textoEsperandoResposta(nomes: readonly string[]): string {
  return `Esperando ${nomes.join(' ou ')}…`;
}

/** Na mão de onze, para a outra dupla e quem assiste ([11]). */
export function textoDecidindo(dupla: string): string {
  return `${dupla} estão decidindo…`;
}

/** O chip do valor da mão ([6]). */
export function textoDoValor(valor: number, especial: null | 'onze' | 'ferro'): string {
  if (especial === 'ferro') return 'Mão de ferro';
  if (especial === 'onze') return `Mão de onze · vale ${valor}`;
  return `Vale ${valor}`;
}

/** O balão do selo "N assistindo" ([6]). */
export function textoQuemAssiste(nomes: readonly string[], veemAsMaos: boolean): string {
  const ve = veemAsMaos ? 'Quem assiste vê as mãos de todos.' : 'Quem assiste não vê as mãos.';
  return `Assistindo: ${nomes.join(', ')}. ${ve}`;
}

/** O selo "N assistindo" ([6]). */
export function textoDoSelo(quantos: number): string {
  return `${quantos} assistindo`;
}

/** O selo para o leitor de tela (design 6): "1 pessoa assistindo: Edu" / "2 pessoas assistindo: Edu e Fabi". */
export function faladoDoSelo(nomes: readonly string[]): string {
  const quantos = nomes.length === 1 ? '1 pessoa' : `${nomes.length} pessoas`;
  return `${quantos} assistindo: ${textoDaDupla(nomes)}`;
}

/* ------------------------------------------------------------------ Nomes e cartas */

/** Quantas letras o nome curto mostra (design [6]); em 320 px, `LETRAS_NA_TELA_PEQUENA`. */
export const LETRAS_DO_NOME_CURTO = 8;
export const LETRAS_NA_TELA_PEQUENA = 6;

/**
 * O nome das plaquinhas, da lousa e dos botões (design [6]): a primeira palavra, com no máximo
 * `maximo` letras contando as reticências. "Maria Eduarda" → "Maria"; "Maximiliano" → "Maximil…".
 */
export function nomeCurto(nome: string, maximo = LETRAS_DO_NOME_CURTO): string {
  const primeira = nome.trim().split(/\s+/)[0] ?? '';
  const letras = Array.from(primeira);
  if (letras.length <= maximo) return primeira;
  return letras.slice(0, Math.max(1, maximo - 1)).join('') + '…';
}

/** A letra do avatar (a primeira do nome, em maiúscula; conta letras, não unidades de UTF-16). */
export function inicialDoNome(nome: string): string {
  const primeira = Array.from(nome.trim())[0] ?? '?';
  return primeira.toLocaleUpperCase('pt-BR');
}

const NOME_DO_POSTO: Readonly<Record<Posto, string>> = {
  A: 'Ás',
  '2': 'Dois',
  '3': 'Três',
  '4': 'Quatro',
  '5': 'Cinco',
  '6': 'Seis',
  '7': 'Sete',
  Q: 'Dama',
  J: 'Valete',
  K: 'Rei',
};

const NOME_DO_NAIPE: Readonly<Record<Naipe, string>> = { o: 'ouros', e: 'espadas', c: 'copas', p: 'paus' };

/** Apelido da manilha como se fala ("zap", "pica-fumo"), para o leitor de tela. */
function apelidoFalado(naipe: Naipe): string {
  return APELIDO_DA_MANILHA[naipe].toLowerCase();
}

/**
 * "Sete de copas"; manilha: "Rei de paus, manilha, zap" (design 6: a carta primeiro, depois o que
 * ela é); `'virada'`: "Carta virada".
 */
export function nomeDaCarta(carta: string, manilha = false): string {
  const lida = lerCarta(carta);
  if (!lida) return 'Carta virada';
  const nome = `${NOME_DO_POSTO[lida.posto]} de ${NOME_DO_NAIPE[lida.naipe]}`;
  return manilha ? `${nome}, manilha, ${apelidoFalado(lida.naipe)}` : nome;
}

/* ------------------------------------------------------------------ A mão ([7]) */

/** A dica nas costas da mão, nas primeiras mãos do aparelho (primeiraVez.ts). */
export const TEXTO_SEGURE_PARA_VER = 'Segure para ver';

/** A mesa acende com a carta levada. */
export const TEXTO_SOLTE_PARA_JOGAR = 'Solte para jogar';

/** A área de jogar de costas (2ª e 3ª vazas). */
export const TEXTO_COBERTA = 'Coberta';

/** Na primeira vez do aparelho em que a área "Coberta" aparece. */
export const TEXTO_DICA_DA_COBERTA = 'Solte em Coberta para jogar de costas. Ela não ganha a vaza.';

/** Subiu uma carta fora da vez. */
export const TEXTO_NAO_EH_SUA_VEZ = 'Ainda não é sua vez.';

/** Subiu uma carta com o truco esperando resposta. */
export const TEXTO_ESPERANDO_O_TRUCO = 'Esperando a resposta do truco.';

/** "Sua mão: 3 cartas. Segure para ver." (o rótulo da área da mão). */
export function textoDaMao(quantas: number): string {
  return `Sua mão: ${quantas === 1 ? '1 carta' : `${quantas} cartas`}. Segure para ver.`;
}

/* ------------------------------------------------------------------ Mostrar a mão sem segurar ([18], 6) */

/** "Sua mão: 3 cartas." (a mão à vista, sem segurar). */
export function textoDaMaoAVista(quantas: number): string {
  return `Sua mão: ${quantas === 1 ? '1 carta' : `${quantas} cartas`}.`;
}

/** As ações da carta levantada (ao lado dela). */
export const TEXTO_JOGAR_A_CARTA = 'Jogar';
export const TEXTO_JOGAR_COBERTA = 'Coberta';

/** Na mão de ferro, de costas: "Carta 2 de 3, virada". */
export function textoDaCartaVirada(posicao: number, total: number): string {
  return `Carta ${posicao} de ${total}, virada`;
}

/** As ações da carta levantada, para o leitor de tela: "Jogar rei de paus" / "Jogar coberta: rei de paus". */
export function faladoDeJogar(nome: string, coberta: boolean): string {
  const minusculo = nome[0]!.toLowerCase() + nome.slice(1);
  return coberta ? `Jogar coberta: ${minusculo}` : `Jogar ${minusculo}`;
}

/* ------------------------------------------------------------------ Vazas e fim de mão ([9] e [10]) */

/** "Bia levou." / "Ana e Bia levaram." (parceiros empatados no topo: a vaza é da dupla). */
export function textoLevou(nomes: readonly string[]): string {
  return nomes.length > 1 ? `${textoDaDupla(nomes)} levaram.` : `${nomes[0] ?? ''} levou.`;
}

export const TEXTO_MELOU = 'Melou!';

/** Empatou a 1ª vaza. */
export const TEXTO_MELOU_A_PRIMEIRA = 'Quem ganhar a próxima leva a mão.';

/** Empataram a 1ª e a 2ª. */
export const TEXTO_MELOU_DE_NOVO = 'Melou de novo! A 3ª decide.';

/** Empatou a 2ª, e a 1ª tinha dono. */
export function textoLevamPelaPrimeira(dupla: string): string {
  return `${dupla} levam a mão: ganharam a 1ª.`;
}

/** Empatou a 3ª, com uma vaza para cada lado. */
export function textoLevaQuemGanhouAPrimeira(dupla: string): string {
  return `Leva quem ganhou a 1ª: ${dupla}.`;
}

export const TEXTO_MELOU_NAS_TRES = 'Melou nas três!';

export const TEXTO_NINGUEM_MARCA = 'Ninguém marca.';

/** A mão decidida nas vazas. */
export function textoLevaramAMao(dupla: string): string {
  return `${dupla} levaram a mão.`;
}

/** "Caio e Duda correram." */
export function textoCorreram(dupla: string): string {
  return `${dupla} correram.`;
}

/** "Ana e Bia +1." */
export function textoTentos(dupla: string, tentos: number): string {
  return `${dupla} +${tentos}.`;
}

/** O título do balão de uma vaza já jogada ("1ª vaza: Bia levou." / "2ª vaza: melou."). */
export function textoDaVazaJogada(indice: number, resultado: string | null): string {
  return `${indice + 1}ª vaza: ${resultado ?? 'melou.'}`;
}

/* ------------------------------------------------------------------ Balões da vira e da lousa ([6]) */

/** "Vira J. Manilhas: os K." (a ordem das manilhas vem logo depois, com os naipes desenhados). */
export function textoDaVira(posto: Posto, manilha: Posto): string {
  return `Vira ${posto}. Manilhas: os ${manilha}.`;
}

/** As manilhas da mais forte à mais fraca, com o naipe de cada uma (o balão da vira). */
export const ORDEM_DAS_MANILHAS: readonly { naipe: Naipe; nome: string }[] = [
  { naipe: 'p', nome: 'Zap' },
  { naipe: 'c', nome: 'Copas' },
  { naipe: 'e', nome: 'Espadilha' },
  { naipe: 'o', nome: 'Pica-fumo' },
];

/** "Ana e Bia: 7 tentos" (o placar por extenso, no balão da lousa). */
export function textoDoPlacar(dupla: string, tentos: number): string {
  return `${dupla}: ${tentos === 1 ? '1 tento' : `${tentos} tentos`}`;
}

/* ------------------------------------------------------------------ Truco: pedir e responder ([8]) */

/** Os gritos da escada, pelo valor que a mão passa a ter se aceitarem. */
export type GritoDoPedido = 'TRUCO!' | 'SEIS!' | 'NOVE!' | 'DOZE!';

const GRITOS: Readonly<Record<number, GritoDoPedido>> = { 3: 'TRUCO!', 6: 'SEIS!', 9: 'NOVE!', 12: 'DOZE!' };

/** O grito de cada degrau: 3 → TRUCO!, 6 → SEIS!, 9 → NOVE!, 12 → DOZE!. */
export function gritoDoValor(valor: number): GritoDoPedido {
  const grito = GRITOS[valor];
  if (!grito) throw new Error(`Valor sem grito: ${valor}.`);
  return grito;
}

/** O grito como se fala ("truco", "seis"), para o leitor de tela. */
function gritoFalado(valor: number): string {
  return gritoDoValor(valor).slice(0, -1).toLowerCase();
}

/** Na primeira vez do aparelho em que o TRUCO! aparece, e depois de um toque curto demais. */
export const TEXTO_TOQUE_FIRME = 'Toque firme para gritar.';

/** O anel cheio de quem gritou, até a mesa mostrar o grito. */
export const TEXTO_GRITANDO = 'gritando…';

/** A faixa embaixo do carimbo: "Ana pediu", "Duda aceitou", "Duda correu". */
export function textoPediu(nome: string): string {
  return `${nome} pediu`;
}

export function textoAceitou(nome: string): string {
  return `${nome} aceitou`;
}

export function textoCorreu(nome: string): string {
  return `${nome} correu`;
}

/** "Vale 3": embaixo do ACEITO!. */
export function textoVale(valor: number): string {
  return `Vale ${valor}`;
}

/** "Ana e Bia levam 1": embaixo do CORREU e, para o leitor de tela, no botão CORRO. */
export function textoLevam(dupla: string, tentos: number): string {
  return `${dupla} levam ${tentos}`;
}

/** A faixa do pedido no alto da mesa, até a resposta: "TRUCO! · Ana · vale 3 se aceitarem". */
export function textoValeSeAceitarem(valor: number): string {
  return `vale ${valor} se aceitarem`;
}

/** As linhas pequenas dos botões da resposta: ACEITO "vale 3", aumentar "vale 6 se aceito". */
export function textoValeNoBotao(valor: number): string {
  return `vale ${valor}`;
}

export function textoValeSeAceito(valor: number): string {
  return `vale ${valor} se aceito`;
}

/** O carimbo pequeno da 1ª mão da partida ([5]). */
export function textoEhOMao(nome: string): string {
  return `${nome} é o mão`;
}

/** O que o leitor de tela fala com o carimbo (a região aria-live): "Ana pediu truco.". */
export function faladoDoPedido(nome: string, valor: number): string {
  return `${nome} pediu ${gritoFalado(valor)}.`;
}

export function faladoDoAceito(nome: string, valor: number): string {
  return `${nome} aceitou. Vale ${valor}.`;
}

export function faladoDoCorro(nome: string, dupla: string, tentos: number): string {
  return `${nome} correu. ${dupla} levam ${tentos}.`;
}

/* ------------------------------------------------------------------ Mão de onze e de ferro ([11], [12]) */
/*
 * Sem artigo antes do nome ("as de Bia", não "as da Bia"): o app não sabe se é Bia ou Caio, e "as
 * da Caio" ficaria errado (a mesma regra do "Espere a pessoa voltar", etapa 5).
 */

/** A faixa do carimbo MÃO DE ONZE, para a mesa: "Ana e Bia decidem". */
export function textoDecidem(dupla: string): string {
  return `${dupla} decidem`;
}

/** A mesma faixa, no celular de quem decide. */
export const TEXTO_VOCES_DECIDEM = 'Vocês decidem';

/** A faixa do carimbo MÃO DE FERRO. */
export const TEXTO_QUEM_LEVAR = 'Quem levar, leva o jogo';

/** O botão de trocar de mão na decisão da onze: "Ver as de Bia" / "Ver as minhas". */
export function textoVerAsDe(nome: string): string {
  return `Ver as de ${nome}`;
}

export const TEXTO_VER_AS_MINHAS = 'Ver as minhas';

/** O rótulo acima do leque na decisão da onze: de quem são as cartas à vista. */
export const TEXTO_SUAS_CARTAS = 'Suas cartas';

export function textoCartasDe(nome: string): string {
  return `Cartas de ${nome}`;
}

/** Os botões da decisão: JOGAR · "vale 3" e CORRER · "● Caio·Duda +1". */
export const TEXTO_JOGAR = 'JOGAR';
export const TEXTO_CORRER = 'CORRER';

/** Subiu uma carta antes de a dupla decidir a mão de onze. */
export const TEXTO_DECIDAM_ANTES = 'Primeiro, jogar ou correr.';

/** "Ana e Bia jogam · vale 3": o aviso de quem decidiu jogar (a mesa toda). */
export function textoJogam(dupla: string, valor: number): string {
  return `${dupla} jogam · vale ${valor}`;
}

/** "Bia escolheu jogar.": o aviso no celular do parceiro de quem decidiu. */
export function textoEscolheu(nome: string, jogar: boolean): string {
  return `${nome} escolheu ${jogar ? 'jogar' : 'correr'}.`;
}

/** Mão de ferro, com a mão aberta: as cartas não viram. */
export const TEXTO_NINGUEM_VE = 'Ninguém vê. Escolha uma.';

/** Mão de ferro melada nas três: dá de novo, ainda em ferro. */
export const TEXTO_MELOU_TUDO = 'Melou tudo! Dando de novo.';

export function faladoDaOnze(dupla: string | null): string {
  return `Mão de onze. ${dupla === null ? 'Vocês decidem' : textoDecidem(dupla)}: jogar valendo 3 ou correr.`;
}

export const FALADO_DO_FERRO = 'Mão de ferro. Ninguém vê as cartas. Quem levar, leva o jogo.';

/* ------------------------------------------------------------------ Fim de mão ([10]) */

/** O carimbo do fim da mão: "Ana e Bia levaram!" (com o "+3" grande, na cor da dupla). */
export function textoLevaramExclamacao(dupla: string): string {
  return `${dupla} levaram!`;
}

export function faladoDoFimDaMao(dupla: string, tentos: number): string {
  return `${dupla} levaram a mão: ${tentos === 1 ? '1 tento' : `${tentos} tentos`}.`;
}

/* ------------------------------------------------------------------ Fim da partida e revanche ([13]) */

/** "Ana e Bia venceram!" */
export function textoVenceram(dupla: string): string {
  return `${dupla} venceram!`;
}

/** O placar final, a vencedora primeiro: "12 a 7". */
export function textoPlacarFinal(vencedora: number, outra: number): string {
  return `${vencedora} a ${outra}`;
}

/** O resumo da partida ([13]): "14 mãos · 3 trucos aceitos" (só curiosidade). */
export function textoResumoDaPartida(maos: number, trucos: number): string {
  const maosTexto = maos === 1 ? '1 mão' : `${maos} mãos`;
  const trucosTexto = trucos === 0 ? 'nenhum truco aceito' : trucos === 1 ? '1 truco aceito' : `${trucos} trucos aceitos`;
  return `${maosTexto} · ${trucosTexto}`;
}

/** Para quem não arruma a mesa, no lugar da Revanche. */
export function textoDecideARevanche(anfitriao: string): string {
  return `${anfitriao} decide a revanche.`;
}

/** Sentado fora da sala no fim da partida: quem arruma troca em Mudar a mesa ([13]). */
export function textoForaDaSalaNoFim(nome: string): string {
  return `${nome} está fora da sala. Espere a pessoa voltar ou use Mudar a mesa.`;
}

/** "Dar meu lugar": a confirmação curta, como o Levantar da mesa de arrumar. */
export const TEXTO_DAR_MEU_LUGAR = 'Dar meu lugar';
export const TEXTO_CONFIRMA_DAR_O_LUGAR = 'Dar o seu lugar e assistir? Quem está de próximo entra na revanche.';

/** O carimbo pequeno de quem senta: a fila na revanche e o lugar de quem caiu ([13], [14]). */
export function textoEntrouNoLugar(quem: string, saiu: string | null): string {
  return saiu === null ? `${quem} sentou` : `${quem} entrou no lugar de ${saiu}`;
}

/* ------------------------------------------------------------------ Queda e retorno ([14]) */

/** A faixa da mesa parada: "Esperando Duda" (as reticências andam, na tela) e a linha de baixo. */
export function textoEsperandoNaFaixa(nomes: string): string {
  return `Esperando ${nomes}`;
}

export function textoOJogoContinua(quantos: number): string {
  return quantos > 1 ? 'O jogo continua quando voltarem.' : 'O jogo continua quando voltar.';
}

/** Sem ninguém assistindo: quem pode resolver é alguém de fora. */
export function textoAlguemPodeSentar(codigo: string): string {
  return `Alguém pode entrar com o código ${codigo} e sentar no lugar.`;
}

/** Quem arruma a mesa caiu e o papel passou ([14], [19]). */
export function textoPodeEncerrar(nome: string | null): string {
  return nome === null ? 'Agora você pode encerrar a partida.' : `${nome} pode encerrar a partida.`;
}

export function textoAgoraArruma(nome: string | null): string {
  return nome === null ? 'Agora você arruma a mesa.' : `${nome} agora arruma a mesa.`;
}

/** O botão de quem assiste, um por lugar de quem está fora. */
export function textoSentarNoLugarDe(nome: string): string {
  return `Sentar no lugar de ${nome}`;
}

/** Em destaque, no celular do 1º de próximo presente. */
export function textoAVezEhSua(nome: string): string {
  return `${nome}, a vez é sua`;
}

/**
 * A confirmação de sentar no lugar de quem caiu. Sem "dela"/"dele" (o app não sabe o gênero, a
 * mesma regra do "Espere a pessoa voltar").
 */
export function textoConfirmaSentar(dono: string, parceiro: string): string {
  return `Sentar no lugar de ${dono}? Você fica com as cartas de ${dono} e joga com ${parceiro}. Se ${dono} voltar, pode pedir o lugar.`;
}

export const TEXTO_SENTAR = 'Sentar';
export const TEXTO_CANCELAR = 'Cancelar';

/** Quem voltou e encontrou alguém no lugar. */
export function textoEstaNoSeuLugar(nome: string): string {
  return `${nome} está no seu lugar.`;
}

export const TEXTO_PEDIR_O_LUGAR_DE_VOLTA = 'Pedir o lugar de volta';
/** Na roda da plaquinha de quem está sentado, para quem assiste ([16]). */
export const TEXTO_PEDIR_O_LUGAR = 'Pedir o lugar';

/** Quem pediu, esperando a resposta de quem está no lugar. */
export function textoEsperandoResponder(nome: string): string {
  return `Esperando ${nome} responder…`;
}

/** Depois de "Continuar jogando": o botão fica apagado por 30 s. */
export function textoVaiContinuar(nome: string): string {
  return `${nome} vai continuar. Você pode pedir de novo.`;
}

/** O balão acima da mão de quem está no lugar. */
export function textoQuerOLugar(nome: string, deVolta: boolean): string {
  return deVolta ? `${nome} quer o lugar de volta.` : `${nome} quer o lugar.`;
}

/** Devolver a quem sentava ali; dar o lugar a outra pessoa ("Duda B"). */
export function textoDarOLugar(deVolta: boolean): string {
  return deVolta ? 'Devolver' : 'Dar o lugar';
}

/** O carimbo de quem volta para o lugar (aprovado na 9.1). */
export function textoVoltou(nome: string): string {
  return `Olha quem voltou: ${nome}!`;
}

/** O aviso de quem passa a assistir com a partida andando ([6]). */
export function textoEstaAssistindo(nome: string): string {
  return `${nome} está assistindo`;
}

/** O aviso em todos quando quem arruma liga ou desliga "Quem assiste vê as mãos" ([2]). */
export function textoVisaoDasMaos(nome: string, ver: boolean): string {
  return `${nome} ${ver ? 'ligou' : 'desligou'} a visão das mãos para quem assiste.`;
}

/* ------------------------------------------------------------------ Quem assiste ([15]) */

export const TEXTO_VOCE_ESTA_ASSISTINDO = 'Você está assistindo';
export const TEXTO_SEGURE_PARA_VER_AS_MAOS = 'Segure para ver as mãos';
export const TEXTO_NAO_VE_AS_MAOS = 'Quem assiste não vê as mãos.';
export const TEXTO_FERRO_NINGUEM_VE = 'Mão de ferro: ninguém vê as cartas.';
/** A marca na carta coberta de face, para quem assiste segurando. */
export const TEXTO_MARCA_COBERTA = 'coberta';

/* ------------------------------------------------------------------ Sem conexão ([14], 4.20) */

export const TEXTO_SEM_CONEXAO = 'Sem conexão. Tentando voltar…';

/* ------------------------------------------------------------------ Menu da mesa ([17]) */

export const TEXTO_QUEM_ASSISTE_VE = 'Quem assiste vê as mãos';
export const TEXTO_ENCERRAR_PARTIDA = 'Encerrar partida';
/** A confirmação do Encerrar ([14]): o botão seguro diz o que a mesa está fazendo. */
export const TEXTO_CONFIRMA_ENCERRAR = 'Encerrar a partida? O placar se perde e todos voltam para arrumar a mesa.';
export const TEXTO_ENCERRAR = 'Encerrar';
export const TEXTO_CONTINUAR_JOGANDO = 'Continuar jogando';
export const TEXTO_CONTINUAR_ESPERANDO = 'Continuar esperando';
export const TEXTO_REGRAS_DESTA_MESA = 'Regras desta mesa';
export const TEXTO_COMO_JOGAR = 'Como jogar';

/* ------------------------------------------------------------------ Sair da sala ([19]) */

export const TEXTO_SAIR_DA_SALA = 'Sair da sala';
/** No lobby e no fim, sentado: sair libera o lugar. */
export const TEXTO_CONFIRMA_SAIR_DA_SALA = 'Sair da sala?';
/** Na partida, sentado: as cartas são do lugar, e a mesa para até a pessoa voltar ([14]). */
export const TEXTO_CONFIRMA_SAIR_DA_MESA = 'Sair da mesa? O jogo para até você voltar ou alguém sentar no seu lugar.';
export const TEXTO_SAIR = 'Sair';
export const TEXTO_FICAR = 'Ficar';

/** O aviso em todos quando quem arruma encerra a partida (a mesa volta para a mesa de arrumar). */
export function textoEncerrou(nome: string): string {
  return `${nome} encerrou a partida.`;
}

/* ------------------------------------------------------------------ Arremessos e carinhas ([16]) */

/** O que cada objeto da roda faz, para o leitor de tela (os arremessos em si não são lidos: são enfeite, 6). */
export function textoJogarEm(objeto: Objeto, nome: string): string {
  switch (objeto) {
    case 'tomate':
      return `Jogar um tomate em ${nome}`;
    case 'ovo':
      return `Jogar um ovo em ${nome}`;
    case 'flor':
      return `Jogar uma flor para ${nome}`;
    case 'chinelo':
      return `Jogar o chinelo em ${nome}`;
    case 'beijo':
      return `Mandar um beijo para ${nome}`;
  }
}

/** A roda em volta da plaquinha de alguém. */
export function textoRodaDe(nome: string): string {
  return `Jogar em ${nome}`;
}

export const NOME_DA_CARINHA: Readonly<Record<Emoji, string>> = {
  rindo: 'Rindo',
  susto: 'Susto',
  fogo: 'Fogo',
  olhos: 'Olhos',
  palmas: 'Palmas',
  chorando: 'Chorando',
};

/** O 😀 da barra do polegar e a fileira que ele abre. */
export const TEXTO_CARINHAS = 'Carinhas para a mesa';
/** Na espera entre um e outro (o anel enchendo): tocar não faz nada. */
export const TEXTO_ESPERE_UM_POUCO = 'espere um pouco';
/** O fim do rótulo das plaquinhas que se pode tocar. */
export const TEXTO_TOQUE_PARA_JOGAR = 'toque para jogar algo';
export const TEXTO_TOQUE_PARA_CARINHA = 'toque para mandar uma carinha';

/* ------------------------------------------------------------------ Config ([18]) e o som da roda ([16]) */

export const TEXTO_CONFIG = 'Config';
export const TEXTO_FECHAR = 'Fechar';

export const NOME_DA_MESA: Readonly<Record<EstiloDeMesa, string>> = { feltro: 'Feltro verde', madeira: 'Madeira' };
export const NOME_DO_SOM: Readonly<Record<ModoDoSom, string>> = { ligado: 'Ligado', semArremessos: 'Sem arremessos', desligado: 'Desligado' };
export const NOME_DAS_MANILHAS: Readonly<Record<EstiloDasManilhas, string>> = { 'naipe-vivo': 'Naipe vivo', 'carta-rara': 'Carta rara' };

export const TEXTO_APOIO_DA_MESA = 'Só no seu celular.';
export const TEXTO_APOIO_DO_SOM = 'Desligado também tira a vibração.';
export const TEXTO_APOIO_DAS_MANILHAS = 'Como a manilha aparece quando você abre a mão. Só no seu celular.';
export const TEXTO_ACESSIBILIDADE = 'Acessibilidade';
export const TEXTO_MAO_SEM_SEGURAR = 'Mostrar a mão sem segurar';
export const TEXTO_APOIO_DA_MAO_SEM_SEGURAR =
  'Mão à vista sem segurar e gritos com um toque e confirmação. Para quem não consegue segurar e arrastar ou usa leitor de tela. O vizinho vai poder ver suas cartas, e o leitor de tela as lê em voz alta: use fone de ouvido.';

/** O ícone de som da roda dos arremessos: o mesmo "Sem arremessos" da Config. */
export function textoSomDosArremessos(ligado: boolean): string {
  return ligado ? 'Som dos arremessos: ligado. Toque para silenciar.' : 'Som dos arremessos: desligado. Toque para ligar.';
}

/* ------------------------------------------------------------------ Gritos com confirmação ([18], 6) */
/*
 * Com "Mostrar a mão sem segurar", os gritos, as respostas e a decisão da mão de onze saem com um
 * toque e uma confirmação (o leitor de tela ativa com um clique e nunca encheria o anel de 0,15 s).
 */

/**
 * O rótulo do TRUCO! (SEIS!, NOVE!, DOZE!) para o leitor de tela: "TRUCO! Toque firme para gritar: vale 3
 * se aceitarem."; com a confirmação, sem anel: "TRUCO! Toque para gritar (pede confirmação): vale 3 se
 * aceitarem." (quem usa a opção é justamente quem não segura o anel).
 */
export function rotuloDoGrito(grito: GritoDoPedido, valor: number, comConfirmacao: boolean): string {
  const como = comConfirmacao ? 'Toque para gritar (pede confirmação)' : 'Toque firme para gritar';
  return `${grito} ${como}: ${textoValeSeAceitarem(valor)}.`;
}

/** O que a confirmação pergunta, a linha de baixo e o botão que confirma. */
export interface ConfirmacaoDoGrito {
  pergunta: string;
  linha: string;
  botao: string;
}

/** "Gritar TRUCO?" · "Vale 3 se aceitarem." · TRUCO! (o SEIS!, o NOVE! e o DOZE! também). */
export function confirmacaoDoPedido(grito: GritoDoPedido, valor: number): ConfirmacaoDoGrito {
  return { pergunta: `Gritar ${grito.slice(0, -1)}?`, linha: `Vale ${valor} se aceitarem.`, botao: grito };
}

/** A resposta ao truco: ACEITO ("Vale 3."), CORRO ("Ana e Bia levam 1.") e o aumentar (como o pedido). */
export function confirmacaoDaResposta(resposta: 'aceito' | 'corro', linha: string): ConfirmacaoDoGrito {
  return resposta === 'aceito' ? { pergunta: 'Aceitar?', linha: `${linha}.`, botao: 'ACEITO' } : { pergunta: 'Correr?', linha: `${linha}.`, botao: 'CORRO' };
}

/** A decisão da mão de onze: JOGAR ("Vale 3.") ou CORRER ("Caio e Duda levam 1."). */
export function confirmacaoDaOnze(jogar: boolean, linha: string): ConfirmacaoDoGrito {
  return jogar ? { pergunta: 'Jogar esta mão?', linha: `${linha}.`, botao: TEXTO_JOGAR } : { pergunta: 'Correr desta mão?', linha: `${linha}.`, botao: TEXTO_CORRER };
}

/* ------------------------------------------------------------------ Como jogar ([4]) */

export const TEXTO_PROXIMO = 'Próximo';
export const TEXTO_PULAR = 'Pular';
export const TEXTO_ENTENDI = 'Entendi';

/** Um cartão do Como jogar: o título e as 2 linhas embaixo do desenho. */
export interface CartaoDoComoJogar {
  titulo: string;
  texto: string;
}

/**
 * Os 4 cartões ([4]). Com "Mostrar a mão sem segurar" ligado, o 3º e o 4º contam o jeito da opção
 * (tocar levanta, tocar de novo joga; o grito com confirmação).
 */
export function cartoesDoComoJogar(semSegurar: boolean): CartaoDoComoJogar[] {
  return [
    { titulo: 'Ganhe 2 de 3.', texto: 'Cada um joga uma carta. A mais forte leva a vaza. Quem levar 2 vazas leva a mão. A partida vai a 12.' },
    { titulo: 'A vira manda.', texto: 'A carta virada diz quais são as manilhas, as mais fortes. Muda toda mão.' },
    semSegurar
      ? { titulo: 'Toque para levantar, toque de novo para jogar.', texto: 'Sua mão fica à vista. Toque numa carta para levantar; toque de novo (ou em Jogar) para jogar.' }
      : { titulo: 'Segure para ver, suba para jogar.', texto: 'Sua mão fica escondida. Segure para ver; sem soltar, suba a carta até a mesa.' },
    semSegurar
      ? { titulo: 'Grite TRUCO!', texto: 'Toque no TRUCO e confirme para a mão valer 3. Os outros aceitam, correm ou pedem seis.' }
      : { titulo: 'Grite TRUCO!', texto: 'Toque firme no TRUCO para a mão valer 3. Os outros aceitam, correm ou pedem seis.' },
  ];
}

/** Embaixo do último cartão (a web não sabe se há leitor de tela ligado, design 6). */
export const TEXTO_COMO_JOGAR_LEITOR = 'Usa leitor de tela ou não consegue segurar a tela? Ligue “Mostrar a mão sem segurar” na Config.';

/** "Cartão 2 de 4" (os pontinhos de página, para o leitor de tela). */
export function textoDoCartao(numero: number, total: number): string {
  return `Cartão ${numero} de ${total}`;
}
