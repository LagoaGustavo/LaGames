import { describe, expect, it } from 'vitest';
import { AcaoInvalida, LIMITES, PROTOCOLO, definirRegras, lerMensagemDoCelular, limparNome, mesmoNome } from './contrato';
import { agir, criarRegistro, entrar, estadoPara, listaDeJogadores, type RegistroDaSala } from './motor';

// Regras mínimas de teste: um contador que só o dono pode zerar, com visão escondida.
type AcaoDeTeste = { tipo: 'somar' } | { tipo: 'quebrar' } | { tipo: 'envenenar' };

const regras = definirRegras<{ n: number; segredo: string | null }, AcaoDeTeste, { n: number; segredo?: string }>({
  inicial: () => ({ n: 0, segredo: 'x' }),
  lerAcao(entrada) {
    const tipo = (entrada as { tipo?: unknown } | null)?.tipo;
    if (tipo === 'somar' || tipo === 'quebrar' || tipo === 'envenenar') return { tipo };
    throw new AcaoInvalida('Ação desconhecida.');
  },
  aplicar(estado, acao, ctx) {
    if (acao.tipo === 'quebrar') throw new TypeError('bug na regra');
    if (acao.tipo === 'envenenar') return { ...estado, segredo: null }; // a visão não sabe lidar com isso
    if (ctx.autor !== 'j1') throw new AcaoInvalida('Só o j1 soma.');
    return { ...estado, n: estado.n + 1 };
  },
  visao(estado, para) {
    if (estado.segredo === null) throw new TypeError('bug na visão');
    return para === 'j1' ? { n: estado.n, segredo: estado.segredo } : { n: estado.n };
  },
});

const nenhum = new Set<string>();

function salaCom(...nomes: string[]): RegistroDaSala {
  let registro = criarRegistro('4821', 'teste', regras, 0);
  nomes.forEach((nome, i) => {
    const r = entrar(registro, { nome, chave: `chave-${nome}` }, nenhum, i);
    if (!r.ok) throw new Error(r.motivo);
    registro = r.registro;
  });
  return registro;
}

describe('entrar', () => {
  it('cria jogadores novos com ids na ordem de entrada', () => {
    const registro = salaCom('Ana', 'Bia');
    expect(registro.jogadores.map((j) => [j.id, j.nome])).toEqual([
      ['j1', 'Ana'],
      ['j2', 'Bia'],
    ]);
  });

  it('reconhece a chave e retoma o mesmo jogador, mesmo com outro nome', () => {
    const registro = salaCom('Ana');
    const r = entrar(registro, { nome: 'Outro', chave: 'chave-Ana' }, nenhum, 10);
    expect(r).toMatchObject({ ok: true, jogadorId: 'j1' });
    if (r.ok) expect(r.registro.jogadores).toHaveLength(1);
  });

  it('retoma pelo nome o lugar de quem está desconectado, trocando a chave', () => {
    const registro = salaCom('Ana', 'Bia');
    const r = entrar(registro, { nome: '  ana ', chave: 'chave-nova' }, new Set(['j2']), 10);
    expect(r).toMatchObject({ ok: true, jogadorId: 'j1' });
    if (r.ok) {
      expect(r.registro.jogadores[0].chave).toBe('chave-nova');
      expect(r.registro.jogadores).toHaveLength(2);
    }
  });

  it('recusa o nome de quem está conectado', () => {
    const registro = salaCom('Ana');
    expect(entrar(registro, { nome: 'ANA', chave: 'outra-chave' }, new Set(['j1']), 10)).toEqual({ ok: false, motivo: 'nomeEmUso' });
  });

  it('recusa nomes vazios ou longos demais', () => {
    const registro = salaCom();
    expect(entrar(registro, { nome: '   ', chave: 'chave-xxxx' }, nenhum, 0)).toEqual({ ok: false, motivo: 'nome-invalido' });
    expect(entrar(registro, { nome: 'x'.repeat(LIMITES.nome + 1), chave: 'chave-xxxx' }, nenhum, 0)).toEqual({ ok: false, motivo: 'nome-invalido' });
  });

  it('recusa quando a sala está cheia', () => {
    const registro = salaCom(...Array.from({ length: LIMITES.jogadores }, (_, i) => `P${i}`));
    expect(entrar(registro, { nome: 'Extra', chave: 'chave-extra' }, nenhum, 0)).toEqual({ ok: false, motivo: 'cheia' });
  });
});

describe('agir', () => {
  it('aplica a ação e aumenta a versão', () => {
    const registro = salaCom('Ana');
    const r = agir(registro, regras, 'j1', { tipo: 'somar' }, nenhum, 50, Math.random);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.registro.estado).toEqual({ n: 1, segredo: 'x' });
      expect(r.registro.versao).toBe(registro.versao + 1);
      expect(r.registro.ultimaAtividade).toBe(50);
    }
  });

  it('devolve a recusa da regra sem mudar nada', () => {
    const registro = salaCom('Ana', 'Bia');
    expect(agir(registro, regras, 'j2', { tipo: 'somar' }, nenhum, 0, Math.random)).toEqual({ ok: false, mensagem: 'Só o j1 soma.' });
  });

  it('recusa entradas malformadas', () => {
    const registro = salaCom('Ana');
    expect(agir(registro, regras, 'j1', 'lixo', nenhum, 0, Math.random)).toEqual({ ok: false, mensagem: 'Ação desconhecida.' });
  });

  it('marca como inesperado quando a regra quebra (bug), sem derrubar nada', () => {
    const registro = salaCom('Ana');
    const r = agir(registro, regras, 'j1', { tipo: 'quebrar' }, nenhum, 0, Math.random);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.inesperado).toBeInstanceOf(TypeError);
  });

  it('recusa uma ação cujo resultado quebraria a visão de alguém (o estado nunca é gravado)', () => {
    const registro = salaCom('Ana', 'Bia');
    const r = agir(registro, regras, 'j2', { tipo: 'envenenar' }, nenhum, 0, Math.random);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.inesperado).toBeInstanceOf(TypeError);
  });
});

describe('criarRegistro', () => {
  it('grava a versão do protocolo, para descartar salas de outra versão', () => {
    expect(criarRegistro('1234', 'teste', regras, 0).protocolo).toBe(PROTOCOLO);
  });
});

describe('o que cada um vê', () => {
  it('monta a lista com quem está conectado e esconde o que a regra esconde', () => {
    const registro = salaCom('Ana', 'Bia');
    const jogadores = listaDeJogadores(registro, new Set(['j2']));
    expect(jogadores).toEqual([
      { id: 'j1', nome: 'Ana', conectado: false },
      { id: 'j2', nome: 'Bia', conectado: true },
    ]);
    expect(estadoPara(registro, regras, 'j1', jogadores)).toMatchObject({ visao: { segredo: 'x' } });
    expect(estadoPara(registro, regras, 'j2', jogadores)).toMatchObject({ visao: { n: 0 } });
    expect(JSON.stringify(estadoPara(registro, regras, 'j2', jogadores))).not.toContain('chave');
  });
});

describe('contrato', () => {
  it('normaliza e compara nomes', () => {
    expect(limparNome('  Ana   Maria ')).toBe('Ana Maria');
    expect(mesmoNome('ana maria', ' ANA  Maria')).toBe(true);
    expect(mesmoNome('Ana', 'Anna')).toBe(false);
  });

  it('lê só mensagens válidas do celular', () => {
    expect(lerMensagemDoCelular('{"t":"entrar","protocolo":1,"nome":"Ana","chave":"12345678"}')).toEqual({
      t: 'entrar',
      protocolo: 1,
      nome: 'Ana',
      chave: '12345678',
    });
    expect(lerMensagemDoCelular('{"t":"acao","acao":{"tipo":"vez"}}')).toEqual({ t: 'acao', acao: { tipo: 'vez' } });
    expect(lerMensagemDoCelular('{"t":"presenca","lixo":1}')).toEqual({ t: 'presenca' });
    expect(lerMensagemDoCelular('não é json')).toBeUndefined();
    expect(lerMensagemDoCelular('{"t":"entrar","protocolo":1,"nome":"Ana","chave":"curta"}')).toBeUndefined();
    expect(lerMensagemDoCelular('{"t":"acao"}')).toBeUndefined();
    expect(lerMensagemDoCelular('null')).toBeUndefined();
  });
});
