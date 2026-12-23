/**
 * As frases do jogo (docs/jogos/palavra-design.md, seções 4 e 7). Ficam todas aqui: se o jogo mudar de
 * nome ou de tom, é um arquivo só. Puro: as regras também usam.
 */
import type { Fim } from './corrida/tipos';
import { LETRAS, TENTATIVAS } from './motor/dicas';
import type { Falta } from './motor/exigente';

/** Os recados de um palpite recusado (tabela da tela [2]). Nenhum gasta tentativa. */
export const NAO_CONHECO = 'Não conheço essa. Não gastou.';
export const JA_TENTOU = 'Você já tentou essa. Não gastou.';
/** Na corrida: chegou antes da largada, por causa do relógio do celular. */
export const AINDA_NAO = 'Ainda não começou.';
/** Na corrida: palpite repetido, de uma palavra que já passou ou de quando já acabou. A tela não mostra. */
export const PALPITE_PASSADO = 'Esse palpite já passou.';

/** "Falta 1 letra", "Faltam 2 letras". */
export function faltamLetras(escritas: number): string {
  const n = LETRAS - escritas;
  return n === 1 ? 'Falta 1 letra' : `Faltam ${n} letras`;
}

const POR_EXTENSO = ['', 'um', 'dois', 'três', 'quatro'];

/** Modo exigente: "Use o N na 3ª casa", "Falta usar o T", "Faltam dois R", "Falta mais um R". */
export function recadoDaFalta(falta: Falta): string {
  const letra = falta.letra.toUpperCase();
  if (falta.tipo === 'casa') return `Use o ${letra} na ${falta.casa + 1}ª casa`;
  if (falta.faltam > 1) return `Faltam ${POR_EXTENSO[falta.faltam]} ${letra}`;
  return falta.usou ? `Falta mais um ${letra}` : `Falta usar o ${letra}`;
}

/* ------------------------------------------------------------------ A entrada ([1]) */

export const NOME_DO_JOGO = 'Letras';
export const ACHE = `Ache a palavra de ${LETRAS} letras.`;
export const NAO_ABRIU = 'Não deu para abrir a partida salva. Comece outra.';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** '2026-12-22' → "22 de dezembro"; '2027-01-01' → "1º de janeiro". */
export function porExtenso(data: string): string {
  const [, mes, dia] = data.split('-').map(Number);
  return `${dia === 1 ? '1º' : dia} de ${MESES[mes - 1]}`;
}

export const terminarADe = (data: string): string => `Terminar a de ontem (${porExtenso(data)})`;

export const NOME_DA_PARTIDA = { dia: 'Palavra do dia', livre: 'Jogo livre' } as const;

/** "tentativa 3 de 6", pela quantidade de palpites já feitos. */
export function tentativaDaVez(palpites: number): string {
  return `tentativa ${palpites + 1} de ${TENTATIVAS}`;
}

/* ------------------------------------------------------------------ Na partida ([2] e [3]) */

export const ESCREVA = `Escreva uma palavra de ${LETRAS} letras`;
export const ULTIMA_TENTATIVA = 'Última tentativa';

/** O que cada dica quer dizer, na ordem dos números: 0, 1 e 2. */
export const NOME_DA_DICA = ['não está', 'em outro lugar', 'no lugar'] as const;

/* ------------------------------------------------------------------ O resultado ([4] e [5]) */

const TITULO_DO_ACERTO = ['De primeira!', 'Só precisou de duas!', 'Pegou rápido!', 'Mandou bem!', 'Chegou lá!', 'Na última chance!'];

export const tituloDoAcerto = (tentativas: number): string => TITULO_DO_ACERTO[tentativas - 1];

/**
 * De quando é a partida que acabou. ontem: a do dia terminada depois da meia-noite; a de hoje já existe.
 */
export type Quando = 'hoje' | 'ontem' | 'livre';

/** O que vem depois dela. */
export const O_QUE_VEM: Readonly<Record<Quando, string>> = {
  hoje: 'Amanhã tem outra.',
  ontem: 'A de hoje já está aqui.',
  livre: 'A próxima já está aqui.',
};

/** "3 de 6". O espaço duro não deixa quebrar no meio. */
const deSeis = (tentativas: number): string => `${tentativas}\u00a0de\u00a0${TENTATIVAS}`;

/** Na entrada, com o dia já feito: "Achou em 3 de 6. Amanhã tem outra." */
export const diaFeito = (tentativas: number | null): string => (tentativas === null ? '' : `Achou em ${deSeis(tentativas)}. `) + O_QUE_VEM.hoje;

/** "Você achou em 3 de 6. Amanhã tem outra." */
export function fraseDoAcerto(tentativas: number, quando: Quando): string {
  return `Você achou em ${deSeis(tentativas)}.${quando === 'livre' ? '' : ` ${O_QUE_VEM[quando]}`}`;
}

export const A_PALAVRA_ERA = 'A palavra era';

export const fraseDoNaoDeu = (quando: Quando): string => `Desta vez não deu. ${O_QUE_VEM[quando]}`;

/** O botão principal da folha: depois da de hoje, o jogo livre; depois da de ontem, a de hoje; depois da livre, outra. */
export const PROXIMA: Readonly<Record<Quando, string>> = { hoje: 'Jogar livre', ontem: 'Palavra de hoje', livre: 'Outra palavra' };

/* ------------------------------------------------------------------ As outras telas ([6] a [9]) */

export const LETRAS_REPETIDAS = 'Cada letra só acende quantas vezes ela existe. Se a palavra é BARCO e você tenta ARARA, só um A e um R acendem.';
export const ACENTOS = 'Escreva sem acento e sem cedilha. O jogo coloca depois: LAPIS vira LÁPIS.';
export const NA_CORRIDA = `Ganha quem acertar primeiro a quantidade combinada. Errou as ${TENTATIVAS} ou pulou: a palavra não conta, e entra outra. Pular libera depois do 1º palpite.`;

/** O texto da tela de créditos (ferramentas/palavra/CREDITOS.md), antes e depois do endereço dele. */
export const CREDITO_DAS_PALAVRAS = [
  'lista derivada do VERO 3.2, o verificador ortográfico do LibreOffice. Copyright © 2006–2013 Raimundo Santos Moura e colaboradores. Licenças LGPL 3 e MPL 2.0, sem garantia; a lista, o programa que a gerou e as licenças estão no repositório',
  '. O uso das palavras foi conferido com FrequencyWords, de Hermit Dave (CC BY-SA 4.0), feito das legendas do OpenSubtitles, e com o Wikidata (CC0).',
] as const;

export const SEM_NUMEROS = 'Sua primeira palavra aparece aqui.';
export const APAGAR_NUMEROS = 'Apagar os números deste celular? Não dá para desfazer.';
export const IGUAL_AO_CELULAR = 'Igual ao celular';
export const O_EXIGENTE = 'Obriga a usar as dicas já reveladas. Vale a partir da próxima palavra.';
export const SEGURE = 'Segure o texto para copiar.';

/* ------------------------------------------------------------------ A corrida: antes ([10] e [15]) */

const palavras = (n: number): string => (n === 1 ? '1 palavra' : `${n} palavras`);

export const QUANTAS = 'Quantas palavras acertar para ganhar';
export const OUTRA = 'Outra';
export const ganhaQuem = (meta: number): string => `Ganha quem acertar${meta === 1 ? '' : ` ${meta}`}\u00a0primeiro.`;
export const aRegra = (meta: number): string => `As mesmas palavras para todos. ${ganhaQuem(meta)}`;
export const NAO_FALE = 'Não fale a palavra em voz alta: outra pessoa ainda vai passar por ela.';

/** Por que o Começar está apagado; null: dá para começar. */
export function faltaGente(correm: number, soEuNaSala: boolean, codigo: string): string | null {
  if (correm >= 2) return null;
  return `${soEuNaSala ? 'Só você por enquanto.' : 'A corrida precisa de 2 pessoas.'} Passe o código ${codigo} para a turma.`;
}

export const comecarCom = (correm: number): string => `Começar com ${correm} pessoas`;

/** Com `progresso(…)` de quem está na frente logo embaixo. */
export const COMECOU_SEM_MIM = 'A corrida já começou. Quem está na frente tem';
export const COMO_E_ATRASADO = 'Você começa da primeira palavra.';

/* ------------------------------------------------------------------ A corrida: durante ([11] a [13]) */

/** "3 de 10": os acertos de alguém rumo à meta. */
export const progresso = (certas: number, meta: number): string => `${certas} de ${meta}`;

/** A contagem da largada: "Preparar…", 3, 2, 1. */
export const naLargada = (faltam: number): string => (faltam > 3 ? 'Preparar…' : String(faltam));
/** Só falado: na tela, o que diz isso é o teclado que acende. */
export const VALENDO = 'Valendo!';
export const INTERNET_VOLTOU = 'A internet voltou.';

export const ESSA_FICOU = 'Essa ficou. As respostas vêm no fim.';
export const PULOU = 'Pulou. A resposta aparece no fim.';
export const SEM_RESPOSTA = 'Sem resposta. Tente de novo.';
export const SEM_INTERNET = 'Sem internet. A corrida continua.';

/** O nome na fita: 6 letras, para caberem três pessoas em 320 px. */
export const nomeCurto = (nome: string): string => [...nome].slice(0, 6).join('').trim();

/** Falta uma palavra para alguém ganhar. `nome` null: para mim. */
export const faltaUma = (nome: string | null): string => (nome === null ? 'Falta 1 palavra para você.' : `Falta 1 palavra para ${nome}.`);

/** O instante em que a corrida acaba, ainda na grade. `nome`: quem completou a meta; null: fui eu. */
export function acabouAgora(como: Fim['como'], nome: string | null, meta: number): string {
  return como === 'meta' ? `${nome ?? 'Você'} acertou${meta === 1 ? '' : ` ${meta}`}!` : 'Corrida encerrada.';
}

export const ENCERRAR_PARA_TODOS = 'Encerrar a corrida para todo mundo? O placar fica como está.';

/* ------------------------------------------------------------------ A corrida: depois ([14]) */

/** Mais que isto dividindo o 1º lugar: só o número, sem os nomes. */
const NOMES_NO_TITULO = 3;

export function emLista(nomes: readonly string[]): string {
  return nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

/** `outros`: os nomes de quem mais está em 1º; `eu`: também estou. Só ganha quem completa a meta. */
export function tituloDoPlacar(outros: readonly string[], eu: boolean, certas: number, completa: boolean): string {
  if (certas === 0) return 'Ninguém acertou desta vez.';
  const quantos = outros.length + (eu ? 1 : 0);
  if (quantos === 1) return `${eu ? 'Você' : outros[0]} ${completa ? 'ganhou' : 'ficou na\u00a0frente'}!`;
  const quem = quantos > NOMES_NO_TITULO ? `${quantos} pessoas` : emLista(eu ? [...outros, 'você'] : outros);
  return `${quem} dividem o 1º\u00a0lugar!`;
}

/** Uma duração em "8:12". */
function relogio(ms: number): string {
  const segundos = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

/** "10 palavras em 8:12"; encerrada antes, "7 de 10 palavras em 4:12"; parada, o porquê no lugar do tempo. */
export function resumoDoPlacar(certas: number, meta: number, duracaoMs: number, como: Fim['como']): string {
  if (como === 'parada') return `Parou em ${certas} de ${palavras(meta)}: 10\u00a0minutos sem palpite.`;
  return `${como === 'meta' ? '' : `${certas} de `}${palavras(meta)} em ${relogio(duracaoMs)}`;
}

export const chegouAntesA = (certas: number): string => `chegou a ${certas} antes`;
export const entrouAos = (ms: number): string => `entrou aos ${relogio(ms)}`;

export const verAsPalavras = (n: number): string => (n === 1 ? 'Ver a palavra' : `Ver as ${n} palavras`);
export const asPalavras = (n: number): string => (n === 1 ? 'A palavra' : `As ${n} palavras`);
/** "Bia 3 · Você 4": quem acertou, e em quantas. */
export const quemAcertou = (quem: readonly { nome: string; palpites: number }[]): string => quem.map((q) => `${q.nome}\u00a0${q.palpites}`).join(' · ') || 'ninguém';
