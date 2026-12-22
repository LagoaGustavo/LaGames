import { describe, expect, it } from 'vitest';
import {
  LETRAS_DO_NOME_CURTO,
  faladoDaOnze,
  faladoDoFimDaMao,
  textoCartasDe,
  textoEntrouNoLugar,
  textoEscolheu,
  textoLevaramExclamacao,
  textoPlacarFinal,
  textoResumoDaPartida,
  textoVenceram,
  textoVerAsDe,
  faladoDoAceito,
  faladoDoCorro,
  faladoDoPedido,
  gritoDoValor,
  textoEhOMao,
  textoLevam,
  textoValeNoBotao,
  textoValeSeAceitarem,
  textoValeSeAceito,
  ORDEM_DAS_MANILHAS,
  inicialDoNome,
  nomeCurto,
  nomeDaCarta,
  textoDaDupla,
  textoDaMao,
  textoDaVira,
  textoDoPlacar,
  textoDoSelo,
  textoDoValor,
  textoFaltaGente,
  textoLevou,
  textoQuemAssiste,
  cartoesDoComoJogar,
  confirmacaoDaOnze,
  confirmacaoDaResposta,
  confirmacaoDoPedido,
  faladoDeJogar,
  faladoDoSelo,
  rotuloDoGrito,
  textoDaCartaVirada,
  textoDaMaoAVista,
} from './textos';

describe('frases da mesa', () => {
  it('a inicial do avatar', () => {
    expect(inicialDoNome('ana')).toBe('A');
    expect(inicialDoNome('  Édson ')).toBe('É');
    expect(inicialDoNome('😀 Bia')).toBe('😀');
    expect(inicialDoNome('')).toBe('?');
  });

  it('nomes juntos e quantas pessoas faltam', () => {
    expect(textoDaDupla(['Ana', 'Bia'])).toBe('Ana e Bia');
    expect(textoDaDupla(['Duda'])).toBe('Duda');
    expect(textoDaDupla(['Ana', 'Bia', 'Caio'])).toBe('Ana, Bia e Caio');
    expect(textoFaltaGente(1)).toBe('Falta 1 pessoa na mesa.');
    expect(textoFaltaGente(4)).toBe('Faltam 4 pessoas na mesa.');
  });

  it('o chip do valor e o selo de quem assiste', () => {
    expect(textoDoValor(1, null)).toBe('Vale 1');
    expect(textoDoValor(3, 'onze')).toBe('Mão de onze · vale 3');
    expect(textoDoValor(1, 'ferro')).toBe('Mão de ferro');
    expect(textoDoSelo(2)).toBe('2 assistindo');
    expect(textoQuemAssiste(['Edu', 'Fabi'], true)).toBe('Assistindo: Edu, Fabi. Quem assiste vê as mãos de todos.');
    expect(textoQuemAssiste(['Edu'], false)).toBe('Assistindo: Edu. Quem assiste não vê as mãos.');
  });
});

describe('nomeCurto', () => {
  it('fica com a primeira palavra', () => {
    expect(nomeCurto('Maria Eduarda')).toBe('Maria');
    expect(nomeCurto('  Ana   Beatriz  ')).toBe('Ana');
    expect(nomeCurto('Bia')).toBe('Bia');
  });

  it('8 letras passam inteiras; 9 já cortam', () => {
    expect(nomeCurto('Leonardo')).toBe('Leonardo');
    expect(nomeCurto('Conceição')).toBe('Conceiç…');
  });

  it('corta com reticências e nunca passa de 8 letras', () => {
    expect(nomeCurto('Maximiliano')).toBe('Maximil…');
    expect(Array.from(nomeCurto('Maximiliano'))).toHaveLength(LETRAS_DO_NOME_CURTO);
  });

  it('nomes de 20 letras', () => {
    const vinte = ['Bartolomeuzinhoooooo', 'AAAAAAAAAAAAAAAAAAAA', 'Ana Maria Gonçalves '];
    for (const nome of vinte) {
      expect(Array.from(nome.trim()).length <= 20).toBe(true);
      expect(Array.from(nomeCurto(nome)).length).toBeLessThanOrEqual(8);
    }
    expect(nomeCurto('Bartolomeuzinhoooooo')).toBe('Bartolo…');
    expect(nomeCurto('Ana Maria Gonçalves ')).toBe('Ana');
  });

  it('em 320 px, 6 letras', () => {
    expect(nomeCurto('Bartolomeuzinhoooooo', 6)).toBe('Barto…');
    expect(nomeCurto('Duda', 6)).toBe('Duda');
  });

  it('conta letras, não unidades de UTF-16 (emoji no nome)', () => {
    expect(nomeCurto('😀😀😀😀😀😀😀😀😀😀')).toBe('😀😀😀😀😀😀😀…');
  });

  it('nome vazio continua vazio', () => {
    expect(nomeCurto('')).toBe('');
    expect(nomeCurto('   ')).toBe('');
  });
});

describe('nomeDaCarta', () => {
  it('lê posto e naipe', () => {
    expect(nomeDaCarta('7c')).toBe('Sete de copas');
    expect(nomeDaCarta('Ap')).toBe('Ás de paus');
    expect(nomeDaCarta('Qo')).toBe('Dama de ouros');
  });

  it('manilha: a carta, "manilha" e o apelido (design 6: "Rei de paus, manilha, zap")', () => {
    expect(nomeDaCarta('Kp', true)).toBe('Rei de paus, manilha, zap');
    expect(nomeDaCarta('4o', true)).toBe('Quatro de ouros, manilha, pica-fumo');
    expect(nomeDaCarta('7e', true)).toBe('Sete de espadas, manilha, espadilha');
  });

  it('virada', () => {
    expect(nomeDaCarta('virada')).toBe('Carta virada');
  });
});

describe('frases da mão e das vazas (etapa 6)', () => {
  it('o rótulo da mão', () => {
    expect(textoDaMao(3)).toBe('Sua mão: 3 cartas. Segure para ver.');
    expect(textoDaMao(1)).toBe('Sua mão: 1 carta. Segure para ver.');
  });

  it('quem levou a vaza: um ou os dois parceiros', () => {
    expect(textoLevou(['Bia'])).toBe('Bia levou.');
    expect(textoLevou(['Ana', 'Bia'])).toBe('Ana e Bia levaram.');
  });

  it('o balão da vira e o da lousa', () => {
    expect(textoDaVira('J', 'K')).toBe('Vira J. Manilhas: os K.');
    expect(ORDEM_DAS_MANILHAS.map((m) => m.nome)).toEqual(['Zap', 'Copas', 'Espadilha', 'Pica-fumo']);
    expect(textoDoPlacar('Ana e Bia', 7)).toBe('Ana e Bia: 7 tentos');
    expect(textoDoPlacar('Caio e Duda', 1)).toBe('Caio e Duda: 1 tento');
    expect(textoDoPlacar('Caio e Duda', 0)).toBe('Caio e Duda: 0 tentos');
  });
});

describe('o truco: gritos, botões e carimbos ([8], etapa 7)', () => {
  it('o grito de cada degrau da escada; fora dela, erro (não existe grito de 1)', () => {
    expect([3, 6, 9, 12].map(gritoDoValor)).toEqual(['TRUCO!', 'SEIS!', 'NOVE!', 'DOZE!']);
    expect(() => gritoDoValor(1)).toThrow('Valor sem grito: 1.');
  });

  it('as linhas dos botões, da faixa e dos carimbos', () => {
    expect(textoValeNoBotao(3)).toBe('vale 3');
    expect(textoValeSeAceito(6)).toBe('vale 6 se aceito');
    expect(textoValeSeAceitarem(3)).toBe('vale 3 se aceitarem');
    expect(textoLevam('Ana e Bia', 1)).toBe('Ana e Bia levam 1');
    expect(textoEhOMao('Caio')).toBe('Caio é o mão');
  });

  it('o que o leitor de tela fala com o carimbo', () => {
    expect(faladoDoPedido('Ana', 3)).toBe('Ana pediu truco.');
    expect(faladoDoPedido('Duda', 12)).toBe('Duda pediu doze.');
    expect(faladoDoAceito('Duda', 6)).toBe('Duda aceitou. Vale 6.');
    expect(faladoDoCorro('Duda', 'Ana e Bia', 3)).toBe('Duda correu. Ana e Bia levam 3.');
  });
});

describe('frases da etapa 8 (onze, ferro, fim e revanche)', () => {
  it('o resumo da partida, no singular e no plural', () => {
    expect(textoResumoDaPartida(14, 3)).toBe('14 mãos · 3 trucos aceitos');
    expect(textoResumoDaPartida(1, 1)).toBe('1 mão · 1 truco aceito');
    expect(textoResumoDaPartida(5, 0)).toBe('5 mãos · nenhum truco aceito');
  });

  it('sem artigo antes do nome (o app não sabe se é Bia ou Caio)', () => {
    expect(textoVerAsDe('Caio')).toBe('Ver as de Caio');
    expect(textoCartasDe('Bia')).toBe('Cartas de Bia');
    expect(textoEscolheu('Bia', true)).toBe('Bia escolheu jogar.');
    expect(textoEscolheu('Caio', false)).toBe('Caio escolheu correr.');
    expect(textoEntrouNoLugar('Edu', 'Duda')).toBe('Edu entrou no lugar de Duda');
    expect(textoEntrouNoLugar('Edu', null)).toBe('Edu sentou');
  });

  it('o placar final e o fim da mão', () => {
    expect(textoPlacarFinal(12, 7)).toBe('12 a 7');
    expect(textoVenceram('Ana e Bia')).toBe('Ana e Bia venceram!');
    expect(textoLevaramExclamacao('Ana e Bia')).toBe('Ana e Bia levaram!');
    expect(faladoDoFimDaMao('Ana e Bia', 1)).toBe('Ana e Bia levaram a mão: 1 tento.');
    expect(faladoDaOnze(null)).toBe('Mão de onze. Vocês decidem: jogar valendo 3 ou correr.');
  });
});

describe('etapa 12: leitor de tela, mão sem segurar, gritos com confirmação e Como jogar', () => {
  it('o selo lido com os nomes (design 6)', () => {
    expect(faladoDoSelo(['Edu'])).toBe('1 pessoa assistindo: Edu');
    expect(faladoDoSelo(['Edu', 'Fabi'])).toBe('2 pessoas assistindo: Edu e Fabi');
    expect(faladoDoSelo(['Edu', 'Fabi', 'Gil'])).toBe('3 pessoas assistindo: Edu, Fabi e Gil');
  });

  it('a mão à vista e as ações da carta levantada', () => {
    expect(textoDaMaoAVista(3)).toBe('Sua mão: 3 cartas.');
    expect(textoDaMaoAVista(1)).toBe('Sua mão: 1 carta.');
    expect(textoDaCartaVirada(2, 3)).toBe('Carta 2 de 3, virada');
    expect(faladoDeJogar('Rei de paus, manilha, zap', false)).toBe('Jogar rei de paus, manilha, zap');
    expect(faladoDeJogar('Sete de copas', true)).toBe('Jogar coberta: sete de copas');
  });

  it('o rótulo do grito: toque firme, ou um toque e a confirmação (sem anel)', () => {
    expect(rotuloDoGrito('TRUCO!', 3, false)).toBe('TRUCO! Toque firme para gritar: vale 3 se aceitarem.');
    expect(rotuloDoGrito('TRUCO!', 3, true)).toBe('TRUCO! Toque para gritar (pede confirmação): vale 3 se aceitarem.');
    expect(rotuloDoGrito('NOVE!', 9, true)).not.toContain('firme');
  });

  it('as confirmações dos gritos', () => {
    expect(confirmacaoDoPedido('TRUCO!', 3)).toEqual({ pergunta: 'Gritar TRUCO?', linha: 'Vale 3 se aceitarem.', botao: 'TRUCO!' });
    expect(confirmacaoDoPedido('DOZE!', 12)).toEqual({ pergunta: 'Gritar DOZE?', linha: 'Vale 12 se aceitarem.', botao: 'DOZE!' });
    expect(confirmacaoDaResposta('aceito', 'Vale 6')).toEqual({ pergunta: 'Aceitar?', linha: 'Vale 6.', botao: 'ACEITO' });
    expect(confirmacaoDaResposta('corro', 'Ana e Bia levam 3')).toEqual({ pergunta: 'Correr?', linha: 'Ana e Bia levam 3.', botao: 'CORRO' });
    expect(confirmacaoDaOnze(true, 'Vale 3')).toEqual({ pergunta: 'Jogar esta mão?', linha: 'Vale 3.', botao: 'JOGAR' });
    expect(confirmacaoDaOnze(false, 'Caio e Duda levam 1')).toEqual({ pergunta: 'Correr desta mão?', linha: 'Caio e Duda levam 1.', botao: 'CORRER' });
  });

  it('os 4 cartões do Como jogar; com a mão sem segurar, o 3º e o 4º contam o jeito da opção', () => {
    const normal = cartoesDoComoJogar(false);
    expect(normal.map((c) => c.titulo)).toEqual(['Ganhe 2 de 3.', 'A vira manda.', 'Segure para ver, suba para jogar.', 'Grite TRUCO!']);
    expect(normal[3]!.texto).toContain('Toque firme');
    const semSegurar = cartoesDoComoJogar(true);
    expect(semSegurar).toHaveLength(4);
    expect(semSegurar.slice(0, 2)).toEqual(normal.slice(0, 2));
    expect(semSegurar[2]!.texto).toContain('Toque numa carta para levantar');
    expect(semSegurar[3]!.texto).toContain('confirme');
  });
});
