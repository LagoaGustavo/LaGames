import { describe, expect, it } from 'vitest';
import { AcaoInvalida, type Contexto, type Jogador } from '../../core/sala/contrato';
import { MAX_RECADOS, MAX_TEXTO, regrasDoMural, type AcaoDoMural, type EstadoDoMural } from './regras';

const ana: Jogador = { id: 'j1', nome: 'Ana', conectado: true };
const bia: Jogador = { id: 'j2', nome: 'Bia', conectado: true };
const caio: Jogador = { id: 'j3', nome: 'Caio', conectado: true };

function ctx(autor: string, jogadores: Jogador[] = [ana, bia, caio]): Contexto {
  return { autor, jogadores, agora: 0, aleatorio: Math.random };
}

function aplicar(estado: EstadoDoMural, entrada: unknown, autor: string, jogadores?: Jogador[]): EstadoDoMural {
  return regrasDoMural.aplicar(estado, regrasDoMural.lerAcao(entrada), ctx(autor, jogadores));
}

const inicial = regrasDoMural.inicial();

describe('lerAcao', () => {
  it('aceita postar e vez', () => {
    expect(regrasDoMural.lerAcao({ tipo: 'postar', texto: '  oi  ' })).toEqual({ tipo: 'postar', texto: 'oi' });
    expect(regrasDoMural.lerAcao({ tipo: 'postar', texto: 'oi', para: 'j2' })).toEqual({ tipo: 'postar', texto: 'oi', para: 'j2' });
    expect(regrasDoMural.lerAcao({ tipo: 'vez', lixo: 1 })).toEqual({ tipo: 'vez' } satisfies AcaoDoMural);
  });

  it.each([null, 'oi', { tipo: 'apagar' }, { tipo: 'postar' }, { tipo: 'postar', texto: '   ' }, { tipo: 'postar', texto: 'x'.repeat(MAX_TEXTO + 1) }, { tipo: 'postar', texto: 'oi', para: 5 }])(
    'recusa %j',
    (entrada) => {
      expect(() => regrasDoMural.lerAcao(entrada)).toThrow(AcaoInvalida);
    },
  );
});

describe('recados', () => {
  it('posta recados públicos visíveis para todos', () => {
    const estado = aplicar(inicial, { tipo: 'postar', texto: 'oi' }, 'j1');
    for (const quem of ['j1', 'j2', 'j3']) {
      expect(regrasDoMural.visao(estado, quem, [ana, bia, caio]).recados).toEqual([{ id: 1, autor: 'j1', texto: 'oi', secreto: false }]);
    }
  });

  it('recado secreto só aparece para o autor e o destinatário', () => {
    const estado = aplicar(inicial, { tipo: 'postar', texto: 'psiu', para: 'j2' }, 'j1');
    expect(regrasDoMural.visao(estado, 'j1', []).recados).toHaveLength(1);
    expect(regrasDoMural.visao(estado, 'j2', []).recados).toEqual([{ id: 1, autor: 'j1', texto: 'psiu', para: 'j2', secreto: true }]);
    expect(regrasDoMural.visao(estado, 'j3', []).recados).toEqual([]);
  });

  it('não deixa mandar recado secreto para si mesmo nem para quem não está na sala', () => {
    expect(() => aplicar(inicial, { tipo: 'postar', texto: 'oi', para: 'j1' }, 'j1')).toThrow(AcaoInvalida);
    expect(() => aplicar(inicial, { tipo: 'postar', texto: 'oi', para: 'j9' }, 'j1')).toThrow(AcaoInvalida);
  });

  it(`guarda só os últimos ${MAX_RECADOS} recados`, () => {
    let estado = inicial;
    for (let i = 0; i < MAX_RECADOS + 5; i++) estado = aplicar(estado, { tipo: 'postar', texto: `r${i}` }, 'j1');
    expect(estado.recados).toHaveLength(MAX_RECADOS);
    expect(estado.recados[0].texto).toBe('r5');
  });

  it('não modifica o estado anterior', () => {
    const antes = structuredClone(inicial);
    aplicar(inicial, { tipo: 'postar', texto: 'oi' }, 'j1');
    expect(inicial).toEqual(antes);
  });
});

describe('vez', () => {
  it('quem pede primeiro pega a vez', () => {
    expect(aplicar(inicial, { tipo: 'vez' }, 'j2').vez).toBe('j2');
  });

  it('quem tem a vez passa para o próximo conectado, dando a volta', () => {
    const comCaio = { ...inicial, vez: 'j3' };
    expect(aplicar(comCaio, { tipo: 'vez' }, 'j3').vez).toBe('j1');
    const comAna = { ...inicial, vez: 'j1' };
    expect(aplicar(comAna, { tipo: 'vez' }, 'j1', [ana, { ...bia, conectado: false }, caio]).vez).toBe('j3');
  });

  it('fica com o dono se não há mais ninguém conectado', () => {
    const estado = { ...inicial, vez: 'j1' };
    expect(aplicar(estado, { tipo: 'vez' }, 'j1', [ana, { ...bia, conectado: false }]).vez).toBe('j1');
  });

  it('não deixa tirar a vez de quem está conectado', () => {
    expect(() => aplicar({ ...inicial, vez: 'j1' }, { tipo: 'vez' }, 'j2')).toThrow('A vez é de Ana.');
  });

  it('deixa pegar a vez de quem caiu', () => {
    const estado = { ...inicial, vez: 'j1' };
    expect(aplicar(estado, { tipo: 'vez' }, 'j2', [{ ...ana, conectado: false }, bia]).vez).toBe('j2');
  });
});
