import { describe, expect, it } from 'vitest';
import {
  acabouAgora,
  aRegra,
  asPalavras,
  chegouAntesA,
  comecarCom,
  CREDITO_DAS_PALAVRAS,
  entrouAos,
  ESCREVA,
  faltaGente,
  faltaUma,
  faltamLetras,
  fraseDoAcerto,
  fraseDoNaoDeu,
  naLargada,
  nomeCurto,
  porExtenso,
  progresso,
  quemAcertou,
  recadoDaFalta,
  resumoDoPlacar,
  tentativaDaVez,
  terminarADe,
  tituloDoAcerto,
  tituloDoPlacar,
  verAsPalavras,
} from './textos';

/** O espaço que não quebra é só da tela. */
const liso = (texto: string) => texto.replaceAll('\u00a0', ' ');

describe('textos', () => {
  it('quantas letras faltam', () => {
    expect([4, 3, 0].map(faltamLetras)).toEqual(['Falta 1 letra', 'Faltam 2 letras', 'Faltam 5 letras']);
  });

  it('modo exigente', () => {
    expect(recadoDaFalta({ tipo: 'casa', letra: 'n', casa: 2 })).toBe('Use o N na 3ª casa');
    expect(recadoDaFalta({ tipo: 'letra', letra: 't', faltam: 1, usou: false })).toBe('Falta usar o T');
    expect(recadoDaFalta({ tipo: 'letra', letra: 'r', faltam: 2, usou: false })).toBe('Faltam dois R');
    expect(recadoDaFalta({ tipo: 'letra', letra: 'r', faltam: 1, usou: true })).toBe('Falta mais um R');
  });

  it('a tentativa da vez', () => {
    expect(tentativaDaVez(2)).toBe('tentativa 3 de 6');
    expect(ESCREVA).toBe('Escreva uma palavra de 5 letras');
  });

  it('acertou: um título por tentativa, e só a de hoje promete outra amanhã', () => {
    expect([1, 2, 3, 4, 5, 6].map(tituloDoAcerto)).toEqual([
      'De primeira!',
      'Só precisou de duas!',
      'Pegou rápido!',
      'Mandou bem!',
      'Chegou lá!',
      'Na última chance!',
    ]);
    expect(liso(fraseDoAcerto(3, 'hoje'))).toBe('Você achou em 3 de 6. Amanhã tem outra.');
    expect(liso(fraseDoAcerto(3, 'ontem'))).toBe('Você achou em 3 de 6. A de hoje já está aqui.');
    expect(liso(fraseDoAcerto(6, 'livre'))).toBe('Você achou em 6 de 6.');
  });

  it('não deu', () => {
    expect(fraseDoNaoDeu('hoje')).toBe('Desta vez não deu. Amanhã tem outra.');
    expect(fraseDoNaoDeu('ontem')).toBe('Desta vez não deu. A de hoje já está aqui.');
    expect(fraseDoNaoDeu('livre')).toBe('Desta vez não deu. A próxima já está aqui.');
  });
});

describe('as outras telas', () => {
  it('a data por extenso', () => {
    expect(['2026-12-22', '2027-01-01', '2027-03-09'].map(porExtenso)).toEqual(['22 de dezembro', '1º de janeiro', '9 de março']);
    expect(terminarADe('2026-12-21')).toBe('Terminar a de ontem (21 de dezembro)');
  });

  it('os créditos são os do CREDITOS.md, com as mesmas palavras', async () => {
    const { default: md } = await import('../../../ferramentas/palavra/CREDITOS.md?raw');
    const citado = [...md.matchAll(/^> ?(.*)$/gm)].map((m) => m[1]).join(' ');
    const semSinais = (texto: string) => texto.replace(/\*\(.*?\)\*|[*:]/g, '').replace(/\s+/g, ' ').replace(/ \./g, '.');
    expect(semSinais(citado)).toContain(semSinais(CREDITO_DAS_PALAVRAS.join('')));
  });
});

describe('textos da corrida', () => {
  it('preparar: quem falta e com quantas pessoas começa', () => {
    expect(faltaGente(1, true, '4821')).toBe('Só você por enquanto. Passe o código 4821 para a turma.');
    expect(faltaGente(1, false, '4821')).toBe('A corrida precisa de 2 pessoas. Passe o código 4821 para a turma.');
    expect(faltaGente(2, false, '4821')).toBeNull();
    expect(comecarCom(4)).toBe('Começar com 4 pessoas');
    expect([10, 1].map((meta) => liso(aRegra(meta)))).toEqual([
      'As mesmas palavras para todos. Ganha quem acertar 10 primeiro.',
      'As mesmas palavras para todos. Ganha quem acertar primeiro.',
    ]);
  });

  it('a contagem, o progresso e o recado de quem está a uma do fim', () => {
    expect([5, 4, 3, 2, 1].map(naLargada)).toEqual(['Preparar…', 'Preparar…', '3', '2', '1']);
    expect(progresso(3, 10)).toBe('3 de 10');
    expect([faltaUma('Bia'), faltaUma(null)]).toEqual(['Falta 1 palavra para Bia.', 'Falta 1 palavra para você.']);
  });

  it('por que a corrida parou, ainda na grade', () => {
    expect([acabouAgora('meta', 'Bia', 10), acabouAgora('meta', null, 10), acabouAgora('meta', 'Bia', 1)]).toEqual(['Bia acertou 10!', 'Você acertou 10!', 'Bia acertou!']);
    expect([acabouAgora('encerrada', 'Bia', 10), acabouAgora('parada', null, 10)]).toEqual(['Corrida encerrada.', 'Corrida encerrada.']);
  });

  it('o nome na fita: 6 letras, sem espaço no fim nem emoji partido', () => {
    expect(['Bia', 'Fernanda', 'Maria Clara', 'Zé 🎈🎈🎈🎈'].map(nomeCurto)).toEqual(['Bia', 'Fernan', 'Maria', 'Zé 🎈🎈🎈']);
  });

  it('quem ganhou; e, sem ninguém completar a meta, quem ficou na frente', () => {
    expect(tituloDoPlacar(['Bia'], false, 7, true)).toBe('Bia ganhou!');
    expect(tituloDoPlacar([], true, 7, true)).toBe('Você ganhou!');
    expect(liso(tituloDoPlacar(['Bia'], false, 7, false))).toBe('Bia ficou na frente!');
    expect(liso(tituloDoPlacar([], true, 7, false))).toBe('Você ficou na frente!');
    expect(liso(tituloDoPlacar(['Bia', 'Caio'], false, 3, false))).toBe('Bia e Caio dividem o 1º lugar!');
    expect(liso(tituloDoPlacar(['Bia', 'Caio'], true, 3, false))).toBe('Bia, Caio e você dividem o 1º lugar!');
    expect(liso(tituloDoPlacar(['Bia', 'Caio', 'Duda'], true, 3, false))).toBe('4 pessoas dividem o 1º lugar!');
    expect(tituloDoPlacar(['Bia', 'Caio'], true, 0, false)).toBe('Ninguém acertou desta vez.');
  });

  it('quantas e em quanto tempo', () => {
    expect(resumoDoPlacar(10, 10, 492_900, 'meta')).toBe('10 palavras em 8:12');
    expect(resumoDoPlacar(1, 1, 9_000, 'meta')).toBe('1 palavra em 0:09');
    expect(resumoDoPlacar(7, 10, 4_252_400, 'encerrada')).toBe('7 de 10 palavras em 70:52');
    expect(resumoDoPlacar(0, 5, -900, 'encerrada')).toBe('0 de 5 palavras em 0:00');
    expect(liso(resumoDoPlacar(7, 10, 900_000, 'parada'))).toBe('Parou em 7 de 10 palavras: 10 minutos sem palpite.');
    expect([chegouAntesA(5), entrouAos(130_900)]).toEqual(['chegou a 5 antes', 'entrou aos 2:10']);
  });

  it('as palavras', () => {
    expect([verAsPalavras(9), verAsPalavras(1), asPalavras(9), asPalavras(1)]).toEqual(['Ver as 9 palavras', 'Ver a palavra', 'As 9 palavras', 'A palavra']);
    expect(liso(quemAcertou([{ nome: 'Bia', palpites: 3 }, { nome: 'Você', palpites: 4 }]))).toBe('Bia 3 · Você 4');
    expect(quemAcertou([])).toBe('ninguém');
  });
});
