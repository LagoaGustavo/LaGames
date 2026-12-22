import { describe, expect, it } from 'vitest';
import { regrasDoMural } from '../../games/mural/regras';
import { regrasDoPapelito } from '../../games/papelito/regras';
import { AcaoInvalida, definirRegras, type AvisoDeVolta, type RegrasOnline } from './contrato';
import {
  avisoDeVolta,
  avisoDeVoltaPelaPresenca,
  criarRegistro,
  entrar,
  foraDesdeAtualizado,
  mensagemDeNomeEmUso,
  type RegistroDaSala,
} from './motor';

const regras = definirRegras<null, never, null>({
  inicial: () => null,
  lerAcao() {
    throw new AcaoInvalida('Sem ações.');
  },
  aplicar: (estado) => estado,
  visao: () => null,
  presencaImporta: true,
  toleranciaDeSaidaMs: 15_000,
}) as RegrasOnline;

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

describe('entrar diz como entrou', () => {
  it('novo: jogador que não existia', () => {
    const r = entrar(salaCom('Ana'), { nome: 'Bia', chave: 'chave-Bia' }, new Set(['j1']), 10);
    expect(r).toMatchObject({ ok: true, jogadorId: 'j2', como: 'novo' });
  });

  it('chave: a chave guardada no aparelho (mesmo com outro nome)', () => {
    const r = entrar(salaCom('Ana', 'Bia'), { nome: 'Outra', chave: 'chave-Ana' }, new Set(['j2']), 10);
    expect(r).toMatchObject({ ok: true, jogadorId: 'j1', como: 'chave' });
  });

  it('nome: retomando o lugar de quem está desconectado', () => {
    const r = entrar(salaCom('Ana', 'Bia'), { nome: ' ANA ', chave: 'chave-nova' }, new Set(['j2']), 10);
    expect(r).toMatchObject({ ok: true, jogadorId: 'j1', como: 'nome' });
  });

  it('as recusas não mudam', () => {
    const registro = salaCom('Ana');
    expect(entrar(registro, { nome: 'ana', chave: 'outra-chave' }, new Set(['j1']), 10)).toEqual({ ok: false, motivo: 'nomeEmUso' });
    expect(entrar(registro, { nome: '  ', chave: 'outra-chave' }, nenhum, 10)).toEqual({ ok: false, motivo: 'nome-invalido' });
  });
});

describe('a Duda de verdade', () => {
  // A Duda (j1) cai. Alguém digita "duda" e retoma o lugar, com uma chave nova. Quando o
  // celular da Duda volta com a chave antiga, o nome dela já está conectado.
  const antes = salaCom('Duda', 'Bia');
  const retomou = entrar(antes, { nome: 'duda', chave: 'chave-nova' }, new Set(['j2']), 100);
  if (!retomou.ok) throw new Error('devia retomar');

  it('quem retoma pelo nome fica com a chave nova (e o nome de antes)', () => {
    expect(retomou).toMatchObject({ jogadorId: 'j1', como: 'nome' });
    expect(retomou.registro.jogadores[0]).toEqual({ id: 'j1', nome: 'Duda', chave: 'chave-nova' });
    expect(retomou.registro.jogadores.some((j) => j.chave === 'chave-Duda')).toBe(false);
  });

  it('a chave antiga, com o nome conectado, recebe nomeEmUso', () => {
    expect(entrar(retomou.registro, { nome: 'Duda', chave: 'chave-Duda' }, new Set(['j1', 'j2']), 200)).toEqual({
      ok: false,
      motivo: 'nomeEmUso',
    });
  });

  it('com o texto que explica o que houve, com o nome como está guardado', () => {
    expect(mensagemDeNomeEmUso(retomou.registro, 'Duda')).toBe('Alguém entrou como Duda. Se não foi você, avise a mesa.');
    expect(mensagemDeNomeEmUso(retomou.registro, '  DUDA ')).toBe('Alguém entrou como Duda. Se não foi você, avise a mesa.');
  });

  it('a chave nova é quem vale agora: entra pela chave', () => {
    expect(entrar(retomou.registro, { nome: 'Duda', chave: 'chave-nova' }, new Set(['j2']), 300)).toMatchObject({
      ok: true,
      jogadorId: 'j1',
      como: 'chave',
    });
  });

  it('se quem retomou cair, a Duda pode retomar pelo nome de novo (a sala deixa, e avisa)', () => {
    expect(entrar(retomou.registro, { nome: 'Duda', chave: 'chave-Duda' }, new Set(['j2']), 400)).toMatchObject({
      ok: true,
      jogadorId: 'j1',
      como: 'nome',
    });
  });
});

describe('mensagemDeNomeEmUso', () => {
  it('nome que não está na sala: o digitado, arrumado', () => {
    expect(mensagemDeNomeEmUso(salaCom('Ana'), '  Zé   Maria ')).toBe('Alguém entrou como Zé Maria. Se não foi você, avise a mesa.');
  });
});

describe('avisoDeVolta', () => {
  it('foraMs vem do foraDesde de antes de entrar', () => {
    const aviso: AvisoDeVolta = avisoDeVolta('j2', 'chave', { j2: 10_000 }, 30_000);
    expect(aviso).toEqual({ tipo: 'voltou', jogador: 'j2', como: 'chave', foraMs: 20_000 });
  });

  it('sem registro de fora (a sala nem o viu sair): foraMs 0', () => {
    expect(avisoDeVolta('j2', 'nome', {}, 30_000)).toEqual({ tipo: 'voltou', jogador: 'j2', como: 'nome', foraMs: 0 });
    expect(avisoDeVolta('j2', 'chave', { j1: 1_000 }, 30_000).foraMs).toBe(0);
  });

  it('nunca negativo', () => {
    expect(avisoDeVolta('j2', 'chave', { j2: 40_000 }, 30_000).foraMs).toBe(0);
  });

  it('passa pela rede como está', () => {
    const aviso = avisoDeVolta('j2', 'nome', { j2: 1 }, 2);
    expect(JSON.parse(JSON.stringify(aviso))).toEqual(aviso);
  });

  it('o celular que sumiu sem avisar: foraMs conta do último sinal', () => {
    // Antes de a Bia entrar de novo, a sala atualiza o foraDesde (a conexão dela venceu há 10 s).
    const registro = salaCom('Ana', 'Bia');
    const agora = 200_000;
    const foraAntes = foraDesdeAtualizado(registro, {}, { j1: agora, j2: agora - 70_000 }, agora);
    expect(avisoDeVolta('j2', 'chave', foraAntes, agora).foraMs).toBe(70_000);
  });
});

describe('avisoDeVoltaPelaPresenca (o "voltei" pela mesma conexão)', () => {
  it('o celular dormiu sem fechar: a sala o viu fora, então é "voltou" pela chave, com o tempo fora', () => {
    // A conexão da Bia venceu (último sinal em 130 s); o alarme gravou o foraDesde. Ela volta em 200 s.
    const registro = salaCom('Ana', 'Bia');
    const gravado = foraDesdeAtualizado(registro, {}, { j1: 190_000, j2: 130_000 }, 190_000);
    expect(gravado).toEqual({ j2: 130_000 });
    expect(avisoDeVoltaPelaPresenca('j2', gravado, 200_000)).toEqual({ tipo: 'voltou', jogador: 'j2', como: 'chave', foraMs: 70_000 });
  });

  it('só voltou para a tela (a sala não o tinha visto fora): nada a anunciar', () => {
    expect(avisoDeVoltaPelaPresenca('j1', {}, 200_000)).toBeNull();
    expect(avisoDeVoltaPelaPresenca('j1', { j2: 130_000 }, 200_000)).toBeNull();
  });
});

describe('o Papelito e o Mural não recebem nada novo', () => {
  it('não pedem presencaImporta: a sala não manda o "voltou" nem troca o texto do nomeEmUso', () => {
    expect((regrasDoPapelito as RegrasOnline).presencaImporta).toBeUndefined();
    expect((regrasDoMural as RegrasOnline).presencaImporta).toBeUndefined();
  });
});
