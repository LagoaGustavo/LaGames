/**
 * O CREDITOS.md (ferramentas/cruzadinha/) numa tela estreita: as linhas quebradas a 72 letras voltam a ser
 * parágrafos, e os sinais de Markdown e as molduras de asteriscos saem. As palavras são as mesmas, na
 * mesma ordem (licencas.test.ts confere). Puro.
 */
export interface Trecho {
  titulo: boolean;
  texto: string;
}

/** Uma linha a partir daqui foi quebrada pela largura; mais curta, acabou ali de propósito. */
const LARGA = 56;
/** O começo de um item ou de uma linha de tabela: nunca se emenda na linha de cima. */
const ITEM = /^\s*([-*|] |\(?[a-z\d]{1,2}\)|\d+\.)/i;
/** Moldura e sublinhado: só enfeite. */
const ENFEITE = /^[\s*=|:-]*$/;

/** Tira de uma linha os sinais do Markdown. */
const semSinais = (linha: string): string =>
  linha
    .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
    .replace(/\s\|\s/g, ': ')
    .replace(/\*\*|`/g, '')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\((http[^)]+)\)/g, '$1 ($2)')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

export function trechosDe(markdown: string): Trecho[] {
  const trechos: Trecho[] = [];
  let anterior = '';
  /** Entre ``` e ```: o texto de uma licença, que não é Markdown. */
  let copiado = false;
  for (const crua of markdown.split(/\r?\n/)) {
    if (crua.startsWith('```')) {
      copiado = !copiado;
      continue;
    }
    // Um pedaço da licença da Mozilla vem numa moldura: "*  assim  *".
    const linha = copiado ? crua.replace(/^\*(.*)\*$/, '$1') : crua.replace(/^\s*> ?/, '');
    if (ENFEITE.test(linha)) {
      // A linha vazia, ou a da moldura, separa parágrafos; o sublinhado só some.
      if (!/[=-]/.test(linha)) anterior = '';
      continue;
    }
    const titulo = !copiado && /^#+ /.test(linha);
    const texto = (copiado ? linha : semSinais(linha.replace(/^#+ /, ''))).trim();
    if (titulo || !anterior) trechos.push({ titulo, texto });
    else trechos.at(-1)!.texto += (anterior.length >= LARGA && !ITEM.test(linha) ? ' ' : '\n') + texto;
    anterior = titulo ? '' : linha;
  }
  return trechos;
}
