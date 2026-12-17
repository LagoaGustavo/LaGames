/**
 * As frases das dicas em português (design [8]; estudo 4.2). Uma dica tem 3 degraus:
 * 1. onde olhar; 2. o raciocínio, em 1–2 frases simples (e o nome da técnica, menor);
 * 3. o que mostrar no tabuleiro, com as casas que provam o passo.
 */
import type { Dica } from './motor/dicas';
import { digitosDe } from './motor/geometria';
import type { IdDaTecnica, Nivel, Passo } from './motor/tecnicas';

export const NOME_DA_TECNICA: Record<IdDaTecnica, string> = {
  ultimoQueFalta: 'Último que falta',
  unicoEscondido: 'Único escondido',
  unicoNu: 'Único nu',
  travadoNaCaixa: 'Candidatos travados',
  travadoNaLinha: 'Candidatos travados',
  parNu: 'Par nu',
  parEscondido: 'Par escondido',
  trioNu: 'Trio nu',
  trioEscondido: 'Trio escondido',
  xWing: 'X-Wing',
  swordfish: 'Swordfish',
  xyWing: 'XY-Wing',
  xyzWing: 'XYZ-Wing',
  retanguloUnico: 'Retângulo único',
  coloracaoSimples: 'Coloração simples',
  xChain: 'X-Chain',
  xyChain: 'XY-Chain',
};

type TipoDeUnidade = 'linha' | 'coluna' | 'caixa';

function tipoDe(u: number): TipoDeUnidade {
  return u < 9 ? 'linha' : u < 18 ? 'coluna' : 'caixa';
}

/** "linha 5", "coluna 3" (contadas de cima e da esquerda) ou "caixa". */
function nomeDe(u: number): string {
  return u < 9 ? `linha ${u + 1}` : u < 18 ? `coluna ${u - 8}` : 'caixa';
}

/** "o 4", "o 4 e o 7", "o 1, o 4 e o 7". */
function lista(digitos: readonly number[]): string {
  const itens = digitos.map((d) => `o ${d}`);
  return itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : itens[0];
}

/** O dígito único da máscara das eliminações (as asas e cadeias tiram um número só). */
function eliminado(p: Passo): number {
  let m = 0;
  for (const e of p.eliminar ?? []) m |= e.mascara;
  return digitosDe(m)[0];
}

/** Degrau 1: "Olhe a caixa marcada.", "Olhe a caixa e a linha marcadas.", "Olhe as 2 linhas e as 2 colunas marcadas." */
export function ondeOlhar(unidades: readonly number[]): string {
  const ordem: TipoDeUnidade[] = [];
  const quantas: Partial<Record<TipoDeUnidade, number>> = {};
  for (const u of unidades) {
    const t = tipoDe(u);
    if (!quantas[t]) ordem.push(t);
    quantas[t] = (quantas[t] ?? 0) + 1;
  }
  const partes = ordem.map((t) => (quantas[t] === 1 ? `a ${t}` : `as ${quantas[t]} ${t}s`));
  const juntas = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0];
  const plural = unidades.length > 1 ? 'marcadas' : 'marcada';
  return `Olhe ${juntas} ${plural}.`;
}

/** Degrau 2: o raciocínio do passo, em 1–2 frases. */
export function explicar(p: Passo): string {
  const [u] = p.unidades;
  const t = tipoDe(u);
  const digitos = digitosDe(p.digitos);
  const [d] = digitos;
  switch (p.tecnica) {
    case 'ultimoQueFalta':
      return `Nesta ${t} só falta uma casa. Ela fica com o número que falta.`;
    case 'unicoEscondido':
      return `Nesta ${t}, o ${d} só cabe em um lugar.`;
    case 'unicoNu':
      return 'Numa casa desta caixa só cabe um número: todos os outros já estão na linha, na coluna ou na caixa dela.';
    case 'travadoNaCaixa': {
      const linha = nomeDe(p.unidades[1]);
      return `Nesta caixa, o ${d} está preso na ${linha}. Então o ${d} sai do resto da ${linha}.`;
    }
    case 'travadoNaLinha':
      return `Na ${nomeDe(u)}, o ${d} só cabe dentro desta caixa. Então o ${d} sai do resto da caixa.`;
    case 'parNu':
      return `Nesta ${t}, duas casas só aceitam ${lista(digitos)}. Um vai em cada uma, então eles saem das outras casas da ${t}.`;
    case 'trioNu':
      return `Nesta ${t}, três casas só aceitam ${lista(digitos)}. Eles ficam nessas três, então saem das outras casas da ${t}.`;
    case 'parEscondido':
      return `Nesta ${t}, ${lista(digitos)} só cabem nas mesmas duas casas. Então essas duas casas não podem ter outro número.`;
    case 'trioEscondido':
      return `Nesta ${t}, ${lista(digitos)} só cabem nas mesmas três casas. Então essas três casas não podem ter outro número.`;
    case 'xWing':
    case 'swordfish': {
      const n = p.tecnica === 'xWing' ? 'duas' : 'três';
      const [a, b] = t === 'linha' ? ['linhas', 'colunas'] : ['colunas', 'linhas'];
      return `Em ${n} ${a}, o ${d} só cabe nas mesmas ${n} ${b}. Cada uma delas fica com um ${d} ali, então o ${d} sai do resto dessas ${b}.`;
    }
    case 'xyWing': {
      const c = eliminado(p);
      const ab = digitos.filter((x) => x !== c);
      return `Três casas com dois números cada: a do meio tem ${lista(ab)}, e cada ponta divide um deles com ela e tem o ${c}. Seja qual for o da do meio, uma ponta fica com o ${c}. Então o ${c} sai das casas que enxergam as duas pontas.`;
    }
    case 'xyzWing': {
      const z = eliminado(p);
      return `A casa do meio aceita ${lista(digitos)}; cada ponta aceita só dois deles, sempre com o ${z}. Uma das três fica com o ${z}, então ele sai das casas que enxergam as três.`;
    }
    case 'retanguloUnico':
      return `Três cantos deste retângulo só aceitam ${lista(digitos)}. Se o quarto também ficasse só com eles, os dois poderiam trocar de lugar e o puzzle teria duas soluções. Então eles saem do quarto canto.`;
    case 'coloracaoSimples':
      return `Ligue as casas onde o ${d} só tem dois lugares: ao longo da corrente, ele fica numa casa sim, na outra não. Uma das duas cores é a certa, e isso tira o ${d} das casas que não podem ficar com ele.`;
    case 'xChain':
      return `Siga o ${d} por uma corrente: em cada elo forte, se ele não está numa ponta, está na outra. Uma das pontas fica com o ${d}, então ele sai das casas que enxergam as duas.`;
    case 'xyChain': {
      const x = eliminado(p);
      return `Uma corrente de casas com dois números cada: se a primeira não for o ${x}, cada casa força a seguinte, até a última ser o ${x}. Então o ${x} sai das casas que enxergam as duas pontas.`;
    }
  }
}

/** A colocação, depois das eliminações: "nesta caixa, o 4 só cabe aqui". */
function consequencia(p: Passo, digito: number): string {
  if (p.tecnica === 'unicoNu') return `nesta casa só sobra o ${digito}.`;
  const u = p.unidades[0];
  const onde = u < 18 ? `na ${nomeDe(u)}` : 'na caixa desta casa';
  return `${onde}, o ${digito} só cabe aqui.`;
}

/** Degrau 3 de uma colocação sem eliminação: o porquê com as casas marcadas. */
function mostrarUnico(p: Passo, digito: number): string {
  const t = tipoDe(p.unidades[0]);
  if (p.tecnica === 'ultimoQueFalta') return `É a única casa vazia da ${t}: falta o ${digito}.`;
  if (p.tecnica === 'unicoEscondido') return `Os ${digito} marcados tiram o ${digito} das outras casas da ${t}. Sobra esta.`;
  return `Os números marcados já estão na linha, na coluna ou na caixa desta casa. Só sobra o ${digito}.`;
}

export const TEXTO_SEM_TECNICA = 'Esta parte pede uma técnica que ainda não sei explicar.';

export interface TextosDaDica {
  /** O texto de cada degrau (1, 2 e 3). */
  degraus: readonly [string, string, string];
  /** O nome da técnica (do degrau 2 em diante); null em erro e revelar. */
  tecnica: string | null;
}

export function textosDaDica(dica: Dica): TextosDaDica {
  const { digito } = dica;
  if (dica.tipo === 'erro') {
    return { degraus: ['Tem um número errado no tabuleiro.', 'Está nesta caixa.', `Este ${digito} não é o certo.`], tecnica: null };
  }
  if (dica.tipo === 'revelar') {
    return { degraus: [ondeOlhar(dica.unidades), `${TEXTO_SEM_TECNICA} Posso mostrar o número.`, `Aqui vai o ${digito}. ${TEXTO_SEM_TECNICA}`], tecnica: null };
  }
  const principal = dica.principal!;
  const colocacao = dica.passos[dica.passos.length - 1];
  const eliminacoes = dica.passos.length - 1;
  let terceiro: string;
  if (!eliminacoes) terceiro = mostrarUnico(colocacao, digito);
  else {
    const mais = eliminacoes - 1;
    const prefixo = mais ? `Com isso e mais ${mais} ${mais === 1 ? 'eliminação' : 'eliminações'}, ` : 'Por isso, ';
    terceiro = prefixo + consequencia(colocacao, digito);
  }
  return { degraus: [ondeOlhar(dica.unidades), explicar(principal), terceiro], tecnica: NOME_DA_TECNICA[principal.tecnica] };
}

/** O aviso quando a anotação do jogador esconde o número certo (decisão 12.14). */
export function textoDaAnotacao(digito: number): string {
  return `Sua anotação nesta casa não tem o ${digito}, mas ele ainda pode ir aqui.`;
}

/** A resposta do "Verificar agora". */
export function textoDoVerificar(errados: number): string {
  if (!errados) return 'Tudo certo até aqui.';
  return errados === 1 ? '1 número errado, marcado.' : `${errados} números errados, marcados.`;
}

/** "desfaz 1 jogada", "desfaz 6 jogadas". */
export function textoDoVoltar(jogadas: number): string {
  return `desfaz ${jogadas} ${jogadas === 1 ? 'jogada' : 'jogadas'}`;
}

/* ------------------------------------------------------------------ Fora da partida */

/** [3] O que cada nível pede, para leigo. */
export const O_QUE_PEDE: Record<Nivel, string> = {
  1: 'Achar o único lugar de cada número. Bom para aquecer.',
  2: 'Às vezes um número fica preso numa linha dentro da caixa, e isso tira ele do resto da linha.',
  3: 'Pares e trios: duas casas que só aceitam os mesmos dois números. Anotar ajuda muito.',
  4: 'Padrões que cruzam a grade, como o X-Wing. Anotar passa a ser quase obrigatório.',
  5: 'Cadeias de possibilidades e colorir candidatos. Para quem gosta de pensar fundo.',
};

/** [3] Quanto costuma levar (chute a calibrar jogando; design 8), em minutos. */
export const TEMPO_ESTIMADO: Record<Nivel, readonly [number, number]> = {
  1: [5, 10],
  2: [10, 20],
  3: [15, 30],
  4: [25, 45],
  5: [30, 60],
};

/** [3] "seu tempo: 11 min" (a média do jogador) ou "costuma levar 5–10 min". */
export function textoDoTempoDoNivel(nivel: Nivel, media: number | null): string {
  if (media !== null) return `seu tempo: ${Math.max(1, Math.round(media / 60_000))} min`;
  const [de, ate] = TEMPO_ESTIMADO[nivel];
  return `costuma levar ${de}–${ate} min`;
}

/** [14] "par nu", "último que falta", "X-Wing": o nome da técnica no meio da frase. */
export function tecnicaNaFrase(id: IdDaTecnica): string {
  const nome = NOME_DA_TECNICA[id];
  return /^.\p{Ll}/u.test(nome) ? nome[0].toLowerCase() + nome.slice(1) : nome;
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** [17] "qui, 17 dez", de 'AAAA-MM-DD'. */
export function dataCurta(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  return `${DIAS[new Date(a, m - 1, d).getDay()]}, ${d} ${MESES[m - 1]}`;
}

/** [17] Como chamar um diário antigo pela metade: "O de ontem" ou "O de seg, 14 dez". */
export function oDiarioDe(data: string, ontem: string): string {
  return data === ontem ? 'O de ontem' : `O de ${dataCurta(data)}`;
}

/** [14] "17 de dezembro", de 'AAAA-MM-DD'. */
export function dataPorExtenso(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}
