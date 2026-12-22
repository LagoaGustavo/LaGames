import { describe, expect, it, vi } from 'vitest';
import {
  CHAVE_DA_PRIMEIRA_VEZ,
  MAOS_COM_SEGURE_PARA_VER,
  armazenamentoDoAparelho,
  criarPrimeiraVez,
  interpretarPrimeiraVez,
  type Armazenamento,
} from './primeiraVez';

/** Um localStorage de mentira, em memória. */
function memoria(inicial: Record<string, string> = {}): Armazenamento & { dados: Record<string, string> } {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (chave) => dados[chave] ?? null,
    setItem: (chave, valor) => {
      dados[chave] = valor;
    },
  };
}

describe('"Segure para ver" (design [7])', () => {
  it('aparece nas 3 primeiras mãos do aparelho e some na 4ª', () => {
    const vez = criarPrimeiraVez(memoria());
    expect(MAOS_COM_SEGURE_PARA_VER).toBe(3);
    expect(vez.segurePraVer()).toBe(true);
    expect(vez.contarMao('1|Jo')).toBe(true);
    expect(vez.contarMao('2|4c')).toBe(true);
    expect(vez.contarMao('3|Ke')).toBe(true);
    expect(vez.contarMao('4|7p')).toBe(false);
    expect(vez.contarMao('5|2o')).toBe(false);
    expect(vez.segurePraVer()).toBe(false);
  });

  it('a mesma mão conta uma vez só (redesenho, recarga da página)', () => {
    const vez = criarPrimeiraVez(memoria());
    for (let i = 0; i < 5; i++) expect(vez.contarMao('1|Jo')).toBe(true);
    vez.contarMao('2|4c');
    vez.contarMao('2|4c');
    expect(vez.contarMao('3|Ke')).toBe(true);
    expect(vez.contarMao('3|Ke')).toBe(true);
    expect(vez.contarMao('4|7p')).toBe(false);
  });

  it('fica guardado no aparelho: depois de 3 mãos, uma mesa nova já não mostra', () => {
    const local = memoria();
    const antes = criarPrimeiraVez(local);
    ['1|Jo', '2|4c', '3|Ke'].forEach((m) => antes.contarMao(m));
    const depois = criarPrimeiraVez(local);
    expect(depois.segurePraVer()).toBe(true);
    // A mesma 3ª mão (a página recarregou no meio dela) não conta de novo.
    expect(depois.contarMao('3|Ke')).toBe(true);
    expect(depois.contarMao('1|Qo')).toBe(false);
    expect(criarPrimeiraVez(local).segurePraVer()).toBe(false);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!)).toEqual({ maos: 4, ultimaMao: '1|Qo', vistas: [] });
  });
});

describe('a dica da Coberta (design [7])', () => {
  it('só uma vez: marcada, não volta (nem numa mesa nova)', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    expect(vez.jaViu('coberta')).toBe(false);
    vez.marcar('coberta');
    vez.marcar('coberta');
    expect(vez.jaViu('coberta')).toBe(true);
    expect(criarPrimeiraVez(local).jaViu('coberta')).toBe(true);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!).vistas).toEqual(['coberta']);
  });

  it('a dica não mexe na conta das mãos, nem a conta na dica', () => {
    const vez = criarPrimeiraVez(memoria());
    vez.marcar('coberta');
    expect(vez.contarMao('1|Jo')).toBe(true);
    const outra = criarPrimeiraVez(memoria());
    ['1', '2', '3', '4'].forEach((m) => outra.contarMao(m));
    expect(outra.jaViu('coberta')).toBe(false);
  });
});

describe('"Toque firme para gritar." (design [8], etapa 7)', () => {
  it('só uma vez, independente da dica da Coberta; guardadas as duas, na ordem em que foram vistas', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    expect(vez.jaViu('toqueFirme')).toBe(false);
    vez.marcar('toqueFirme');
    expect(vez.jaViu('toqueFirme')).toBe(true);
    expect(vez.jaViu('coberta')).toBe(false);
    vez.marcar('coberta');
    expect(criarPrimeiraVez(local).jaViu('toqueFirme')).toBe(true);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!).vistas).toEqual(['toqueFirme', 'coberta']);
    expect(interpretarPrimeiraVez('{"vistas":["toqueFirme","truco"]}').vistas).toEqual(['toqueFirme']);
  });
});

describe('o Como jogar automático (design [4], etapa 12)', () => {
  it('abre sozinho só uma vez no aparelho (nem numa mesa nova, nem depois de recarregar)', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    expect(vez.jaViu('comoJogar')).toBe(false);
    expect(vez.comoJogarSozinho()).toBe(true);
    expect(vez.comoJogarSozinho()).toBe(false);
    expect(vez.jaViu('comoJogar')).toBe(true);
    expect(criarPrimeiraVez(local).comoJogarSozinho()).toBe(false);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!).vistas).toEqual(['comoJogar']);
  });

  it('não mexe nas outras dicas nem na conta das mãos', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    vez.marcar('coberta');
    vez.contarMao('1|Jo');
    expect(vez.comoJogarSozinho()).toBe(true);
    expect(vez.jaViu('coberta')).toBe(true);
    expect(vez.jaViu('toqueFirme')).toBe(false);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!)).toEqual({ maos: 1, ultimaMao: '1|Jo', vistas: ['coberta', 'comoJogar'] });
    expect(interpretarPrimeiraVez('{"vistas":["comoJogar","tutorial"]}').vistas).toEqual(['comoJogar']);
  });

  it('com o armazenamento limpo, abre de novo; sem armazenamento, uma vez até fechar o app', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    expect(vez.comoJogarSozinho()).toBe(true);
    delete local.dados[CHAVE_DA_PRIMEIRA_VEZ];
    expect(vez.comoJogarSozinho()).toBe(true);
    const semNada = criarPrimeiraVez(null);
    expect(semNada.comoJogarSozinho()).toBe(true);
    expect(semNada.comoJogarSozinho()).toBe(false);
  });
});

describe('o que está guardado', () => {
  it('lido a cada vez: limpar os dados do site (ou outra aba) vale na hora', () => {
    const local = memoria();
    const vez = criarPrimeiraVez(local);
    ['1', '2', '3', '4'].forEach((m) => vez.contarMao(m));
    vez.marcar('coberta');
    expect(vez.segurePraVer()).toBe(false);
    delete local.dados[CHAVE_DA_PRIMEIRA_VEZ];
    expect(vez.segurePraVer()).toBe(true);
    expect(vez.jaViu('coberta')).toBe(false);
    expect(vez.contarMao('5')).toBe(true);
    expect(JSON.parse(local.dados[CHAVE_DA_PRIMEIRA_VEZ]!)).toEqual({ maos: 1, ultimaMao: '5', vistas: [] });
  });

  it('lixo, versão antiga ou valores estranhos voltam ao começo, sem quebrar', () => {
    const vazio = { maos: 0, ultimaMao: null, vistas: [] };
    expect(interpretarPrimeiraVez(null)).toEqual(vazio);
    expect(interpretarPrimeiraVez('{')).toEqual(vazio);
    expect(interpretarPrimeiraVez('42')).toEqual(vazio);
    expect(interpretarPrimeiraVez('null')).toEqual(vazio);
    expect(interpretarPrimeiraVez('{"maos":-3,"ultimaMao":7,"vistas":"coberta"}')).toEqual(vazio);
    expect(interpretarPrimeiraVez('{"maos":2.5,"vistas":["coberta","outra",1]}')).toEqual({ maos: 0, ultimaMao: null, vistas: ['coberta'] });
    expect(interpretarPrimeiraVez('{"maos":2,"ultimaMao":"2|Jo","vistas":[]}')).toEqual({ maos: 2, ultimaMao: '2|Jo', vistas: [] });
  });

  it('sem armazenamento (ou com um que recusa), vale só até fechar', () => {
    const semNada = criarPrimeiraVez(null);
    ['1', '2', '3', '4'].forEach((m) => semNada.contarMao(m));
    expect(semNada.segurePraVer()).toBe(false);
    semNada.marcar('coberta');
    expect(semNada.jaViu('coberta')).toBe(true);

    const recusa: Armazenamento = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cheio');
      },
    };
    const vez = criarPrimeiraVez(recusa);
    expect(vez.segurePraVer()).toBe(true);
    vez.marcar('coberta');
    expect(vez.jaViu('coberta')).toBe(true);

    // Lê, mas não grava (cheio): a conta anda na cópia, sem voltar ao que ficou guardado.
    const cheio: Armazenamento = {
      getItem: () => '{"maos":2,"ultimaMao":"2","vistas":[]}',
      setItem: () => {
        throw new Error('cheio');
      },
    };
    const outra = criarPrimeiraVez(cheio);
    expect(outra.contarMao('3')).toBe(true);
    expect(outra.contarMao('4')).toBe(false);
    expect(outra.segurePraVer()).toBe(false);
  });

  it('o armazenamento do aparelho: o localStorage, ou nada quando não existe ou recusa', () => {
    const falso = memoria();
    try {
      vi.stubGlobal('localStorage', undefined);
      expect(armazenamentoDoAparelho()).toBeNull();
      vi.stubGlobal('localStorage', falso);
      expect(armazenamentoDoAparelho()).toBe(falso);
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get: () => {
          throw new Error('modo privado');
        },
      });
      expect(armazenamentoDoAparelho()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
