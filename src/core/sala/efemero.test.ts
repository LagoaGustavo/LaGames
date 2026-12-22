import { describe, expect, it } from 'vitest';
import { regrasDoMural } from '../../games/mural/regras';
import { regrasDoPapelito } from '../../games/papelito/regras';
import {
  AcaoInvalida,
  LIMITE_DE_EFEMEROS,
  definirRegras,
  lerMensagemDoCelular,
  type Jogador,
  type LimiteDeEfemeros,
  type RegrasOnline,
} from './contrato';
import { criarRegistro, efemeroDe, entrar, limiteDeTaxa, type RegistroDaSala } from './motor';

const PADRAO: LimiteDeEfemeros = { intervaloMs: 1_500, rajada: 3, porMinuto: 20 };

/** Manda uma mensagem em cada instante dado, guardando o histórico; devolve quais foram aceitas. */
function mandar(instantes: number[], limite: LimiteDeEfemeros = PADRAO, inicio: number[] = []) {
  let historico = inicio;
  const aceitas: number[] = [];
  for (const agora of instantes) {
    const novo = limiteDeTaxa(historico, agora, limite);
    if (novo) {
      historico = novo;
      aceitas.push(agora);
    }
  }
  return { aceitas, historico };
}

describe('limiteDeTaxa', () => {
  it('o padrão da sala é 1 a cada 1,5 s, rajada de 3 e 20 por minuto', () => {
    expect(LIMITE_DE_EFEMEROS).toEqual(PADRAO);
  });

  it('rajada: 3 de uma vez passam, a 4ª não', () => {
    expect(mandar([0, 0, 0, 0]).aceitas).toEqual([0, 0, 0]);
    expect(mandar([0, 100, 200, 300]).aceitas).toEqual([0, 100, 200]);
  });

  it('intervalo: depois da rajada, uma a cada 1,5 s', () => {
    expect(mandar([0, 0, 0, 1_499, 1_500, 2_999, 3_000]).aceitas).toEqual([0, 0, 0, 1_500, 3_000]);
  });

  it('o balde volta a encher: depois de 4,5 s parado, outra rajada de 3', () => {
    expect(mandar([0, 0, 0, 4_500, 4_500, 4_500, 4_500]).aceitas).toEqual([0, 0, 0, 4_500, 4_500, 4_500]);
  });

  it('o balde não passa de 3 fichas, por mais tempo parado', () => {
    expect(mandar([0, 30_000, 30_000, 30_000, 30_000]).aceitas).toEqual([0, 30_000, 30_000, 30_000]);
  });

  it('no ritmo de 1 a cada 1,5 s, nunca corta pela rajada', () => {
    const instantes = Array.from({ length: 15 }, (_, i) => i * 1_500);
    expect(mandar(instantes).aceitas).toEqual(instantes);
  });

  it('por minuto: 20 passam, a 21ª não, mesmo com o balde cheio', () => {
    const vinte = Array.from({ length: 20 }, (_, i) => i * 2_500); // 0 a 47,5 s
    const { aceitas, historico } = mandar(vinte);
    expect(aceitas).toEqual(vinte);
    expect(limiteDeTaxa(historico, 55_000, PADRAO)).toBeNull(); // 7,5 s parado: balde cheio
  });

  it('janela deslizante: a 21ª passa quando a 1ª sai do minuto', () => {
    const vinte = Array.from({ length: 20 }, (_, i) => i * 2_500);
    const { historico } = mandar(vinte);
    expect(limiteDeTaxa(historico, 59_999, PADRAO)).toBeNull();
    const novo = limiteDeTaxa(historico, 60_000, PADRAO);
    expect(novo).not.toBeNull();
    // O histórico novo só guarda o último minuto, com a mensagem de agora no fim.
    expect(novo).toEqual([...vinte.slice(1), 60_000]);
    // E a seguinte espera a 2ª sair (2,5 s depois), mesmo com fichas no balde.
    expect(limiteDeTaxa(novo!, 62_499, PADRAO)).toBeNull();
    expect(limiteDeTaxa(novo!, 62_500, PADRAO)).not.toBeNull();
  });

  it('recusada, não mexe no histórico recebido', () => {
    const historico = [0, 0, 0];
    expect(limiteDeTaxa(historico, 0, PADRAO)).toBeNull();
    expect(historico).toEqual([0, 0, 0]);
    expect(limiteDeTaxa(historico, 1_500, PADRAO)).toEqual([0, 0, 0, 1_500]);
    expect(historico).toEqual([0, 0, 0]);
  });

  it('respeita um limite próprio do jogo', () => {
    const limite: LimiteDeEfemeros = { intervaloMs: 100, rajada: 1, porMinuto: 5 };
    expect(mandar([0, 50, 100, 150, 200, 300, 400, 500], limite).aceitas).toEqual([0, 100, 200, 300, 400]);
  });

  it('guardar só o último minuto dá a mesma resposta que lembrar de tudo (sequências sorteadas)', () => {
    // Referência: o balde e a janela contados sobre todas as aceitas, sem esquecer nenhuma.
    function referencia(aceitas: number[], agora: number, limite: LimiteDeEfemeros): boolean {
      if (aceitas.filter((em) => agora - em < 60_000).length >= limite.porMinuto) return false;
      const cheio = limite.rajada * limite.intervaloMs;
      let saldo = cheio;
      let anterior = -Infinity;
      for (const em of aceitas) {
        saldo = Math.min(cheio, saldo + Math.max(0, em - anterior)) - limite.intervaloMs;
        anterior = em;
      }
      return Math.min(cheio, saldo + Math.max(0, agora - anterior)) >= limite.intervaloMs;
    }
    let semente = 7;
    const sortear = () => {
      semente = (Math.imul(semente, 1103515245) + 12345) >>> 0; // pseudoaleatório só para o teste
      return semente / 2 ** 32;
    };
    const limites: LimiteDeEfemeros[] = [PADRAO, { intervaloMs: 3_000, rajada: 3, porMinuto: 20 }];
    for (const limite of limites) {
      let diferentes = 0;
      let maiorHistorico = 0;
      for (let sequencia = 0; sequencia < 200; sequencia++) {
        let historico: number[] = [];
        const todas: number[] = [];
        let agora = 0;
        for (let i = 0; i < 200; i++) {
          agora += sortear() < 0.3 ? 0 : Math.floor(sortear() * limite.intervaloMs * 2.5);
          const novo = limiteDeTaxa(historico, agora, limite);
          if ((novo !== null) !== referencia(todas, agora, limite)) diferentes++;
          if (novo) {
            historico = novo;
            todas.push(agora);
          }
          maiorHistorico = Math.max(maiorHistorico, historico.length);
        }
      }
      expect(diferentes).toBe(0);
      expect(maiorHistorico).toBeLessThanOrEqual(limite.porMinuto); // cabe no anexo da conexão
    }
  });
});

describe('lerMensagemDoCelular com efemero', () => {
  it('aceita { t: "efemero", dados } com quaisquer dados', () => {
    expect(lerMensagemDoCelular('{"t":"efemero","dados":{"objeto":"tomate","alvo":"j2"}}')).toEqual({
      t: 'efemero',
      dados: { objeto: 'tomate', alvo: 'j2' },
    });
    expect(lerMensagemDoCelular('{"t":"efemero","dados":null}')).toEqual({ t: 'efemero', dados: null });
  });

  it('só copia os dados (o resto da mensagem fica para trás)', () => {
    expect(lerMensagemDoCelular('{"t":"efemero","dados":1,"de":"j9","em":5}')).toEqual({ t: 'efemero', dados: 1 });
  });

  it('recusa lixo', () => {
    expect(lerMensagemDoCelular('{"t":"efemero"}')).toBeUndefined();
    expect(lerMensagemDoCelular('{"t":"efemeros","dados":1}')).toBeUndefined();
    expect(lerMensagemDoCelular('"efemero"')).toBeUndefined();
    expect(lerMensagemDoCelular('[{"t":"efemero","dados":1}]')).toBeUndefined();
    expect(lerMensagemDoCelular('{"t":"efemero","dados":')).toBeUndefined();
  });
});

/* ---------------------------------------------------------------- efemeroDe */

// Regras de teste com efêmeros: aceita { emoji } de uma lista, recusa o resto.
type EstadoDeTeste = { emojis: string[] };
const EMOJIS = ['rindo', 'fogo'];

function regrasComEfemero(extra: Partial<RegrasOnline<EstadoDeTeste, never, null>> = {}) {
  const chamadas: { entrada: unknown; estado: EstadoDeTeste; autor: string; jogadores: readonly Jogador[] }[] = [];
  const regras = definirRegras<EstadoDeTeste, never, null>({
    inicial: () => ({ emojis: EMOJIS }),
    lerAcao() {
      throw new AcaoInvalida('Sem ações.');
    },
    aplicar(estado) {
      return estado;
    },
    visao: () => null,
    lerEfemero(entrada, estado, autor, jogadores) {
      chamadas.push({ entrada, estado, autor, jogadores });
      const emoji = (entrada as { emoji?: unknown } | null)?.emoji;
      if (typeof emoji !== 'string' || !estado.emojis.includes(emoji)) throw new AcaoInvalida('Emoji desconhecido.');
      return { emoji, de: autor }; // o que as regras devolvem é o que a sala repassa
    },
    ...extra,
  });
  return { regras: regras as RegrasOnline, chamadas };
}

const nenhum = new Set<string>();

function salaDe(regras: RegrasOnline, ...nomes: string[]): RegistroDaSala {
  let registro = criarRegistro('4821', 'teste', regras, 0);
  nomes.forEach((nome, i) => {
    const r = entrar(registro, { nome, chave: `chave-${nome}` }, nenhum, i);
    if (!r.ok) throw new Error(r.motivo);
    registro = r.registro;
  });
  return registro;
}

describe('efemeroDe', () => {
  it('jogo sem lerEfemero recusa (como o Mural e o Papelito)', () => {
    for (const regras of [regrasDoMural as RegrasOnline, regrasDoPapelito as RegrasOnline]) {
      expect(regras.lerEfemero).toBeUndefined();
      const registro = salaDe(regras, 'Ana', 'Bia');
      const r = efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, new Set(['j1', 'j2']), 1_000, []);
      expect(r.ok).toBe(false);
      expect(r).not.toHaveProperty('inesperado');
    }
  });

  it('entrada recusada pelas regras recusa, com a mensagem delas', () => {
    const { regras } = regrasComEfemero();
    const registro = salaDe(regras, 'Ana');
    for (const lixo of [null, 7, 'fogo', {}, { emoji: 'bomba' }, { emoji: 3 }]) {
      expect(efemeroDe(registro, regras, 'j1', lixo, nenhum, 1_000, [])).toEqual({ ok: false, mensagem: 'Emoji desconhecido.' });
    }
  });

  it('limite estourado recusa (e nem chega a valer a rajada de quem mandou lixo)', () => {
    const { regras } = regrasComEfemero();
    const registro = salaDe(regras, 'Ana');
    const r = efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, nenhum, 1_000, [1_000, 1_000, 1_000]);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.mensagem).not.toBe('');
      expect(r).not.toHaveProperty('inesperado');
    }
  });

  it('aceito: devolve o que as regras deram e o histórico novo', () => {
    const { regras } = regrasComEfemero();
    const registro = salaDe(regras, 'Ana');
    expect(efemeroDe(registro, regras, 'j1', { emoji: 'fogo', lixo: 1 }, nenhum, 5_000, [1_000])).toEqual({
      ok: true,
      dados: { emoji: 'fogo', de: 'j1' },
      historico: [1_000, 5_000],
    });
  });

  it('entrega às regras a entrada, o estado, o autor e os jogadores com a presença', () => {
    const { regras, chamadas } = regrasComEfemero();
    const registro = salaDe(regras, 'Ana', 'Bia', 'Caio');
    efemeroDe(registro, regras, 'j2', { emoji: 'rindo' }, new Set(['j1', 'j2']), 1_000, []);
    expect(chamadas).toEqual([
      {
        entrada: { emoji: 'rindo' },
        estado: registro.estado,
        autor: 'j2',
        jogadores: [
          { id: 'j1', nome: 'Ana', conectado: true },
          { id: 'j2', nome: 'Bia', conectado: true },
          { id: 'j3', nome: 'Caio', conectado: false },
        ],
      },
    ]);
  });

  it('usa o limite do jogo quando ele define um', () => {
    const { regras } = regrasComEfemero({ limiteDeEfemeros: { intervaloMs: 10_000, rajada: 1, porMinuto: 20 } });
    const registro = salaDe(regras, 'Ana');
    expect(efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, nenhum, 5_000, []).ok).toBe(true);
    expect(efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, nenhum, 5_000, [1_000]).ok).toBe(false); // o padrão aceitaria
  });

  it('regra que quebra (bug) recusa e marca como inesperado', () => {
    const { regras } = regrasComEfemero({
      lerEfemero() {
        throw new TypeError('bug no efêmero');
      },
    });
    const registro = salaDe(regras, 'Ana');
    const r = efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, nenhum, 1_000, []);
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.inesperado).toBeInstanceOf(TypeError);
  });

  it('não mexe no registro: nada gravado, versao e atividade iguais', () => {
    const { regras } = regrasComEfemero();
    const registro = salaDe(regras, 'Ana');
    const antes = structuredClone(registro);
    const historico = [1_000];
    efemeroDe(registro, regras, 'j1', { emoji: 'fogo' }, nenhum, 9_000, historico);
    expect(registro).toEqual(antes);
    expect(historico).toEqual([1_000]);
  });
});
