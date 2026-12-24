import { describe, expect, it } from 'vitest';
import md from '../../../ferramentas/cruzadinha/CREDITOS.md?raw';
import { trechosDe } from './licencas';

/** Sem o destino dos links para outros arquivos do repositório: no app, eles não levam a lugar nenhum. */
const soPalavras = (texto: string) => texto.replace(/\]\((?!http)[^)]*\)/g, '').match(/[\p{L}\d]+/gu)!;

describe('o CREDITOS.md numa tela estreita', () => {
  it('emenda o que a largura quebrou e separa o que é parágrafo, item ou título', () => {
    const longa = 'Uma linha comprida, que só acabou aqui porque o arquivo tem';
    expect(trechosDe(`# Um\n\n${longa}\n72 letras de largura.\n\n- item de lista que também é comprido e enche a linha inteira\n- outro\n\nCurta\noutra`)).toEqual([
      { titulo: true, texto: 'Um' },
      { titulo: false, texto: `${longa} 72 letras de largura.` },
      { titulo: false, texto: '- item de lista que também é comprido e enche a linha inteira\n- outro' },
      { titulo: false, texto: 'Curta\noutra' },
    ]);
  });

  it('a citação dentro de um item da lista, e a linha que recomeça em itálico', () => {
    const longa = 'O que o item diz, comprido até encher a largura do arquivo,';
    expect(trechosDe(`- ${longa}\n  *Um título em itálico*, de alguém.\n\n  > ${longa}\n  > e continua.`).map((t) => t.texto)).toEqual([`- ${longa} Um título em itálico, de alguém.`, `${longa} e continua.`]);
  });

  it('tira os sinais do Markdown e a moldura de asteriscos', () => {
    expect(trechosDe('> **Oi** `x`, *assim*\n\n```text\nTítulo\n======\n```\n\n***********\n*         *\n*  6. Oi  *\n*  -----  *\n***********\n\n| a | b |\n|---|---|\n| [c](d.md) | [e](https://f.g) |').map((t) => t.texto)).toEqual([
      'Oi x, assim',
      'Título',
      '6. Oi',
      'a: b\nc: e (https://f.g)',
    ]);
  });

  it('o arquivo de verdade: nenhuma palavra some nem troca de lugar', () => {
    const trechos = trechosDe(md);
    expect(soPalavras(trechos.map((t) => t.texto).join('\n'))).toEqual(soPalavras(md.replace(/^```\w*/gm, '')));
    expect(trechos.filter((t) => t.titulo).map((t) => t.texto)).toEqual(expect.arrayContaining([expect.stringContaining('GNU Lesser General Public License'), expect.stringContaining('Mozilla Public License')]));
    expect(trechos.some((t) => !t.texto)).toBe(false);
    // Nenhum sinal de citação, título ou negrito aparece no meio do texto.
    expect(trechos.filter((t) => /(^|\s)>\s|(^|\n)#|\*\*|\]\(/.test(t.texto))).toEqual([]);
  });
});
