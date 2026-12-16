import { describe, expect, it } from 'vitest';
import {
  AUTOR_DA_SALA,
  AcaoInvalida,
  LIMITES,
  PROTOCOLO,
  definirRegras,
  lerMensagemDoCelular,
  limparNome,
  mesmoNome,
  type RegrasOnline,
} from './contrato';
import {
  agir,
  aplicarPrazo,
  criarRegistro,
  entrar,
  estadoPara,
  listaDeJogadores,
  prazoDe,
  proximoAlarme,
  type RegistroDaSala,
} from './motor';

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
  return salaDe(regras, ...nomes);
}

function salaDe<E, A, V>(regrasDaSala: RegrasOnline<E, A, V>, ...nomes: string[]): RegistroDaSala {
  let registro = criarRegistro('4821', 'teste', regrasDaSala, 0);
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
    expect(estadoPara(registro, regras, 'j1', jogadores, 0)).toMatchObject({ visao: { segredo: 'x' } });
    expect(estadoPara(registro, regras, 'j2', jogadores, 0)).toMatchObject({ visao: { n: 0 } });
    expect(JSON.stringify(estadoPara(registro, regras, 'j2', jogadores, 0))).not.toContain('chave');
  });

  it('leva o relógio do servidor', () => {
    const registro = salaCom('Ana');
    expect(estadoPara(registro, regras, 'j1', listaDeJogadores(registro, nenhum), 123_456)).toMatchObject({ t: 'estado', agora: 123_456 });
  });
});

/* ---------------------------------------------------------------- Relógio da sala */

// Um turno com fim marcado. 'comecar' marca o fim; o prazo da sala encerra o turno.
// Modos: 'teimoso' recusa o prazo; 'reagenda' empurra o fim para frente; 'quebra' é um bug na
// regra; 'envenena' deixa um estado que quebra a visão (a sala tem de recusar, como no agir).
type EstadoDoTurno = {
  fimEm: number | null;
  encerrados: number;
  modo: 'normal' | 'teimoso' | 'reagenda' | 'quebra' | 'envenena';
};
type AcaoDoTurno = { tipo: 'comecar'; fimEm: number; modo?: EstadoDoTurno['modo'] } | { tipo: 'prazo' };

const regrasDoTurno = definirRegras<EstadoDoTurno, AcaoDoTurno, EstadoDoTurno>({
  inicial: () => ({ fimEm: null, encerrados: 0, modo: 'normal' }),
  lerAcao(entrada) {
    const e = entrada as { tipo?: unknown; fimEm?: unknown; modo?: unknown } | null;
    if (e?.tipo === 'prazo') return { tipo: 'prazo' };
    if (e?.tipo === 'comecar' && typeof e.fimEm === 'number') return { tipo: 'comecar', fimEm: e.fimEm, modo: e.modo as EstadoDoTurno['modo'] };
    throw new AcaoInvalida('Ação desconhecida.');
  },
  aplicar(estado, acao, ctx) {
    if (acao.tipo === 'comecar') return { ...estado, fimEm: acao.fimEm, modo: acao.modo ?? 'normal' };
    if (ctx.autor !== AUTOR_DA_SALA) throw new AcaoInvalida('Só a sala.');
    if (estado.fimEm === null || ctx.agora < estado.fimEm) throw new AcaoInvalida('Ainda não.');
    if (estado.modo === 'teimoso') throw new AcaoInvalida('Não quero.');
    if (estado.modo === 'quebra') throw new TypeError('bug na regra');
    if (estado.modo === 'reagenda') return { ...estado, fimEm: estado.fimEm + 1_000, encerrados: estado.encerrados + 1 };
    if (estado.modo === 'envenena') return { ...estado, fimEm: null, encerrados: -1 };
    return { ...estado, fimEm: null, encerrados: estado.encerrados + 1 };
  },
  visao(estado) {
    if (estado.encerrados < 0) throw new TypeError('bug na visão');
    return estado;
  },
  prazo: (estado) => estado.fimEm,
});

function turnoQueAcabaEm(fimEm: number, modo: EstadoDoTurno['modo'] = 'normal'): RegistroDaSala {
  const r = agir(salaDe(regrasDoTurno, 'Ana'), regrasDoTurno, 'j1', { tipo: 'comecar', fimEm, modo }, nenhum, 100, Math.random);
  if (!r.ok) throw new Error(r.mensagem);
  return r.registro;
}

describe('aplicarPrazo', () => {
  it('aplica a ação do prazo em nome da sala quando ele chega, sem contar como atividade', () => {
    const registro = turnoQueAcabaEm(5_000);
    const r = aplicarPrazo(registro, regrasDoTurno, nenhum, 5_000, Math.random);
    expect(r?.ok).toBe(true);
    if (r?.ok) {
      expect(r.registro.estado).toEqual({ fimEm: null, encerrados: 1, modo: 'normal' });
      expect(r.registro.versao).toBe(registro.versao + 1);
      expect(r.registro.ultimaAtividade).toBe(registro.ultimaAtividade);
    }
  });

  it('aplica também quando o alarme atrasa', () => {
    const r = aplicarPrazo(turnoQueAcabaEm(5_000), regrasDoTurno, nenhum, 9_000, Math.random);
    expect(r?.ok).toBe(true);
  });

  it('não faz nada antes do prazo', () => {
    expect(aplicarPrazo(turnoQueAcabaEm(5_000), regrasDoTurno, nenhum, 4_999, Math.random)).toBeNull();
  });

  it('não faz nada sem prazo marcado, nem com regras sem prazo (Mural)', () => {
    expect(aplicarPrazo(salaDe(regrasDoTurno, 'Ana'), regrasDoTurno, nenhum, 1e12, Math.random)).toBeNull();
    expect(aplicarPrazo(salaCom('Ana'), regras, nenhum, 1e12, Math.random)).toBeNull();
  });

  it('devolve a recusa da regra sem mudar nada', () => {
    const r = aplicarPrazo(turnoQueAcabaEm(5_000, 'teimoso'), regrasDoTurno, nenhum, 6_000, Math.random);
    expect(r).toEqual({ ok: false, mensagem: 'Não quero.' });
  });

  it('marca como inesperado quando a regra quebra, sem derrubar nada', () => {
    const r = aplicarPrazo(turnoQueAcabaEm(5_000, 'quebra'), regrasDoTurno, nenhum, 6_000, Math.random);
    expect(r?.ok).toBe(false);
    if (r && !r.ok) expect(r.inesperado).toBeInstanceOf(TypeError);
  });

  it('confere as visões de todos, como numa ação comum: estado que quebra a visão é recusado', () => {
    const registro = turnoQueAcabaEm(5_000, 'envenena');
    const r = aplicarPrazo(registro, regrasDoTurno, new Set(['j1']), 6_000, Math.random);
    expect(r?.ok).toBe(false);
    if (r && !r.ok) expect(r.inesperado).toBeInstanceOf(TypeError);
    expect(registro.estado).toMatchObject({ encerrados: 0 }); // nada foi mudado
  });

  it('um jogador não consegue mandar a ação do prazo no lugar da sala', () => {
    const r = agir(turnoQueAcabaEm(5_000), regrasDoTurno, 'j1', { tipo: 'prazo' }, nenhum, 9_000, Math.random);
    expect(r).toEqual({ ok: false, mensagem: 'Só a sala.' });
  });

  it('o prazo vira null depois da ação', () => {
    const r = aplicarPrazo(turnoQueAcabaEm(5_000), regrasDoTurno, nenhum, 5_000, Math.random);
    if (!r?.ok) throw new Error('devia aplicar');
    expect(prazoDe(r.registro, regrasDoTurno)).toBeNull();
    expect(aplicarPrazo(r.registro, regrasDoTurno, nenhum, 99_000, Math.random)).toBeNull();
  });

  it('trata como sem prazo uma regra de prazo que quebra ou devolve lixo', () => {
    const quebrada: RegrasOnline = { ...regrasDoTurno, prazo: () => { throw new Error('bug'); } } as RegrasOnline;
    const lixo: RegrasOnline = { ...regrasDoTurno, prazo: () => Number.NaN } as RegrasOnline;
    const registro = turnoQueAcabaEm(5_000);
    expect(prazoDe(registro, quebrada)).toBeNull();
    expect(prazoDe(registro, lixo)).toBeNull();
    expect(aplicarPrazo(registro, quebrada, nenhum, 9_000, Math.random)).toBeNull();
  });
});

describe('proximoAlarme', () => {
  const limpeza = 1_800_000;

  it('é a limpeza quando não há prazo (ou as regras não têm prazo)', () => {
    expect(proximoAlarme(salaDe(regrasDoTurno, 'Ana'), regrasDoTurno, limpeza, 0)).toBe(limpeza);
    expect(proximoAlarme(salaCom('Ana'), regras, limpeza, 0)).toBe(limpeza);
  });

  it('é o prazo quando ele vem antes da limpeza', () => {
    expect(proximoAlarme(turnoQueAcabaEm(60_000), regrasDoTurno, limpeza, 1_000)).toBe(60_000);
  });

  it('é a limpeza quando ela vem antes do prazo', () => {
    expect(proximoAlarme(turnoQueAcabaEm(limpeza + 5), regrasDoTurno, limpeza, 1_000)).toBe(limpeza);
  });

  it('prazo vencido toca já', () => {
    expect(proximoAlarme(turnoQueAcabaEm(5_000), regrasDoTurno, limpeza, 7_000)).toBe(7_000);
  });

  it('ignora o prazo que o alarme acabou de tentar, para não tocar sem parar', () => {
    const registro = turnoQueAcabaEm(5_000, 'teimoso');
    expect(proximoAlarme(registro, regrasDoTurno, limpeza, 7_000, 5_000)).toBe(limpeza);
    // Um prazo novo (outro valor) volta a contar.
    expect(proximoAlarme(turnoQueAcabaEm(9_000), regrasDoTurno, limpeza, 7_000, 5_000)).toBe(9_000);
  });

  it('segue o prazo que a regra reagenda', () => {
    const r = aplicarPrazo(turnoQueAcabaEm(5_000, 'reagenda'), regrasDoTurno, nenhum, 5_000, Math.random);
    if (!r?.ok) throw new Error('devia aplicar');
    expect(proximoAlarme(r.registro, regrasDoTurno, limpeza, 5_000, 5_000)).toBe(6_000);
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
