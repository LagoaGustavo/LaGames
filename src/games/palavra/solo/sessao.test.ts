import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PartidaLocal } from '../../../core/partida-local';
import { saveDoJogo, type SaveDoJogo } from '../../../core/saves';
import { LIVRES, palavraDoDia } from '../palavras/secretas';
import { CHAVE_DAS_ESTATISTICAS, palavrasDe } from './estatisticas';
import type { Partida } from './regras';
import { abrirSolo, type Solo } from './sessao';

/** Um celular de mentira: o armazenamento, a data e o sorteio. Abrir de novo é reabrir o app. */
function criarCelular() {
  const armazenado = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => armazenado.get(k) ?? null,
    setItem: (k: string, v: string) => armazenado.set(k, v),
  });
  const celular = {
    hoje: '2026-12-22',
    /** O save como o LaGames guarda, em texto. */
    save: null as null | { dados: string; resumo: string },
    gravacoes: 0,
    armazenado,
    abrir(): Solo {
      const save: SaveDoJogo = {
        ler: () => (celular.save ? { dados: JSON.parse(celular.save.dados), salvoEm: 0 } : null),
        gravar(dados, resumo) {
          celular.gravacoes++;
          celular.save = { dados: JSON.stringify(dados), resumo };
        },
        apagar: () => void (celular.save = null),
      };
      let relogio = 1000;
      return abrirSolo({ save, hoje: () => celular.hoje, agora: () => relogio++, aleatorio: () => 0.42 });
    },
  };
  return celular;
}

const tentar = (partida: PartidaLocal<Partida>, ...palpites: string[]) => palpites.forEach((letras) => partida.enviar({ tipo: 'palpite', letras }));
/** Palpites que nunca são a secreta. */
const errados = (secreta: string, quantos: number) => ['senta', 'tempo', 'navio', 'casal', 'monte', 'lapis', 'bingo'].filter((p) => p !== secreta).slice(0, quantos);

let celular: ReturnType<typeof criarCelular>;
beforeEach(() => void (celular = criarCelular()));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('palavra do dia', () => {
  it('do começo ao fim, fechando o app no meio', () => {
    const solo = celular.abrir();
    expect(solo.situacaoDoDia()).toEqual({ tipo: 'novo', hoje: '2026-12-22', ontem: null });
    const secreta = palavraDoDia('2026-12-22');
    const antes = solo.jogarDia(false);
    tentar(antes, ...errados(secreta, 2));
    expect(celular.save?.resumo).toBe('Palavra do dia · tentativa 3 de 6');

    const reaberto = celular.abrir();
    expect(reaberto.descartou).toBe(false);
    expect(reaberto.situacaoDoDia()).toEqual({ tipo: 'noMeio', partida: antes.atual.estado });
    const partida = reaberto.ativa()!;
    expect(partida.atual.estado).toEqual(antes.atual.estado);
    tentar(partida, secreta);
    expect(partida.atual.estado.fim).toBe('acertou');
    expect(celular.save).toBeNull();
    expect(reaberto.estatisticas.dia).toEqual({ acertosEm: [0, 0, 1, 0, 0, 0], naoDeu: 0, ultimoAcerto: 3 });
  });

  it('não se joga duas vezes, nem apagando o save ou os números', () => {
    const solo = celular.abrir();
    const secreta = palavraDoDia('2026-12-22');
    tentar(solo.jogarDia(false), secreta);
    solo.apagarNumeros();
    celular.save = null;

    const reaberto = celular.abrir();
    expect(reaberto.situacaoDoDia().tipo).toBe('feito');
    const partida = reaberto.jogarDia(false);
    expect(partida.atual.estado.palpites).toEqual([secreta]);
    tentar(partida, 'senta');
    expect(partida.atual.aviso?.mensagem).toBe('A partida acabou.');
    expect(palavrasDe(reaberto.estatisticas.dia)).toBe(0);
  });

  it('abrir sem tentar nada não guarda nada', () => {
    const solo = celular.abrir();
    solo.jogarDia(false);
    solo.jogarLivre(false);
    tentar(solo.jogarDia(false), 'abcde', 'can');
    expect([celular.save, celular.gravacoes]).toEqual([null, 0]);
  });

  it('virou a meia-noite no meio: vale para o dia em que começou, e a de hoje continua disponível', () => {
    const solo = celular.abrir();
    const secreta = palavraDoDia('2026-12-22');
    const partida = solo.jogarDia(false);
    tentar(partida, ...errados(secreta, 1));
    celular.hoje = '2026-12-23';
    expect(solo.situacaoDoDia()).toEqual({ tipo: 'novo', hoje: '2026-12-23', ontem: partida.atual.estado });
    tentar(partida, secreta);
    expect(partida.atual.estado).toMatchObject({ data: '2026-12-22', fim: 'acertou' });
    expect(solo.estatisticas.dias.map((p) => p.data)).toEqual(['2026-12-22']);
    expect(solo.situacaoDoDia()).toEqual({ tipo: 'novo', hoje: '2026-12-23', ontem: null });
  });

  it('a de ontem pela metade: dá para terminar', () => {
    const ontem = celular.abrir().jogarDia(false);
    tentar(ontem, ...errados(palavraDoDia('2026-12-22'), 5));
    celular.hoje = '2026-12-23';
    const solo = celular.abrir();
    const partida = solo.terminarOntem()!;
    expect(partida.atual.estado).toEqual(ontem.atual.estado);
    tentar(partida, errados(palavraDoDia('2026-12-22'), 6)[5]);
    expect(partida.atual.estado.fim).toBe('naoDeu');
    expect(solo.estatisticas.dia.naoDeu).toBe(1);
    expect(solo.terminarOntem()).toBeNull();
  });

  it('a de ontem pela metade: começar a de hoje a descarta, sem contar', () => {
    tentar(celular.abrir().jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 1));
    celular.hoje = '2026-12-23';
    const solo = celular.abrir();
    const hoje = solo.jogarDia(false);
    expect(hoje.atual.estado).toMatchObject({ data: '2026-12-23', palpites: [] });
    expect(solo.terminarOntem()).not.toBeNull(); // só olhou a de hoje: a de ontem continua lá
    tentar(hoje, ...errados(palavraDoDia('2026-12-23'), 1));
    expect(solo.terminarOntem()).toBeNull();
    expect(palavrasDe(solo.estatisticas.dia)).toBe(0);
  });

  it('dois dias depois, some do save e do catálogo; a livre fica', () => {
    const antes = celular.abrir();
    tentar(antes.jogarLivre(false), 'senta');
    tentar(antes.jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 1));
    celular.hoje = '2026-12-24';
    const solo = celular.abrir();
    expect(solo.situacaoDoDia()).toEqual({ tipo: 'novo', hoje: '2026-12-24', ontem: null });
    expect([solo.descartou, celular.save?.resumo]).toEqual([false, 'Jogo livre · tentativa 2 de 6']);
  });
});

describe('jogo livre', () => {
  it('do começo ao fim, e a seguinte é outra palavra', () => {
    const solo = celular.abrir();
    const primeira = solo.jogarLivre(false);
    const { secreta } = primeira.atual.estado;
    expect(LIVRES).toContain(secreta);
    tentar(primeira, ...errados(secreta, 6));
    expect(primeira.atual.estado.fim).toBe('naoDeu');
    expect(solo.livreNoMeio()).toBeNull();

    const segunda = solo.jogarLivre(false);
    expect(segunda.atual.estado.secreta).not.toBe(secreta);
    tentar(segunda, segunda.atual.estado.secreta);
    expect(solo.estatisticas.livre).toEqual({ acertosEm: [1, 0, 0, 0, 0, 0], naoDeu: 1, ultimoAcerto: 1 });
    expect(celular.abrir().estatisticas).toEqual(solo.estatisticas);
  });

  it('fica guardada junto com a do dia, e as duas se retomam', () => {
    const solo = celular.abrir();
    const livre = solo.jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    tentar(solo.jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 2));
    const reaberto = celular.abrir();
    expect(reaberto.livreNoMeio()).toEqual(livre.atual.estado);
    expect(reaberto.jogarLivre(false).atual.estado).toEqual(livre.atual.estado);
    expect(reaberto.ativa()!.atual.estado.data).toBe('2026-12-22');
  });

  it('sai uma vez cada, até acabarem', () => {
    const solo = celular.abrir();
    const vistas = new Set<string>();
    for (let i = 0; i < LIVRES.length; i++) {
      const partida = solo.jogarLivre(false);
      vistas.add(partida.atual.estado.secreta);
      tentar(partida, partida.atual.estado.secreta);
    }
    expect(vistas.size).toBe(LIVRES.length);
    const ultima = solo.estatisticas.jogadas[0];
    expect(solo.jogarLivre(false).atual.estado.secreta).not.toBe(ultima);
  });
});

describe('duas abas, ou o app instalado e o navegador', () => {
  it('o dia que uma acabou não se joga na outra, nem para quem já estava com ele aberto', () => {
    const [uma, outra] = [celular.abrir(), celular.abrir()];
    const secreta = palavraDoDia('2026-12-22');
    const aberta = outra.jogarDia(false);
    tentar(uma.jogarDia(false), ...errados(secreta, 1), secreta);
    expect(outra.situacaoDoDia().tipo).toBe('feito');
    expect(outra.jogarDia(false).atual.estado.fim).toBe('acertou');
    // A tela antiga ainda responde, mas não conta de novo nem volta para o save.
    tentar(aberta, ...errados(secreta, 2));
    expect([celular.save, outra.ativa()]).toEqual([null, null]);
    tentar(aberta, secreta);
    expect(celular.abrir().estatisticas.dia).toEqual({ acertosEm: [0, 1, 0, 0, 0, 0], naoDeu: 0, ultimoAcerto: 2 });
  });

  it('uma não apaga os números nem a partida da outra', () => {
    const [uma, outra] = [celular.abrir(), celular.abrir()];
    for (let i = 0; i < 3; i++) {
      const partida = outra.jogarLivre(false);
      tentar(partida, partida.atual.estado.secreta);
    }
    tentar(uma.jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 2));
    const livre = outra.jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    expect(uma.livreNoMeio()).toEqual(livre.atual.estado);
    tentar(livre, livre.atual.estado.secreta);
    expect(uma.livreNoMeio()).toBeNull();

    const reaberto = celular.abrir();
    expect(palavrasDe(reaberto.estatisticas.livre)).toBe(4);
    expect(reaberto.estatisticas.jogadas).toHaveLength(4);
    expect(reaberto.situacaoDoDia().tipo).toBe('noMeio');
  });

  it('cada uma com a sua partida, sem ninguém voltar o foco: o palpite de uma não apaga o da outra', () => {
    const [uma, outra] = [celular.abrir(), celular.abrir()];
    const [dia, livre] = [uma.jogarDia(false), outra.jogarLivre(false)];
    const [doDia, daLivre] = [dia.atual.estado.secreta, livre.atual.estado.secreta];
    tentar(dia, ...errados(doDia, 1));
    tentar(livre, ...errados(daLivre, 1));
    tentar(dia, ...errados(doDia, 2).slice(1));
    const reaberto = celular.abrir();
    expect([reaberto.situacaoDoDia(), reaberto.livreNoMeio()]).toEqual([{ tipo: 'noMeio', partida: dia.atual.estado }, livre.atual.estado]);

    tentar(livre, daLivre);
    tentar(dia, doDia);
    const { estatisticas } = celular.abrir();
    expect([palavrasDe(estatisticas.dia), palavrasDe(estatisticas.livre), celular.save]).toEqual([1, 1, null]);
  });

  it('apagar os números numa não traz os de volta na outra', () => {
    const [uma, outra] = [celular.abrir(), celular.abrir()];
    const primeira = uma.jogarLivre(false);
    tentar(primeira, primeira.atual.estado.secreta);
    outra.apagarNumeros();
    const segunda = uma.jogarLivre(false);
    tentar(segunda, segunda.atual.estado.secreta);
    expect(palavrasDe(uma.estatisticas.livre)).toBe(1);
  });
});

describe('voltar para uma aba que ficou aberta', () => {
  const duas = () => [celular.abrir(), celular.abrir()] as const;
  const daTela = (solo: Solo, partida: PartidaLocal<Partida>) => solo.reabrir(partida.atual.estado, false)?.atual.estado ?? null;

  it('ninguém mexeu: a da tela continua, até sem nenhum palpite', () => {
    const [uma] = duas();
    for (const partida of [uma.jogarDia(false), uma.jogarLivre(false)]) {
      expect(daTela(uma, partida)).toBeNull();
      tentar(partida, ...errados(partida.atual.estado.secreta, 1));
      expect(daTela(uma, partida)).toBeNull();
      tentar(partida, partida.atual.estado.secreta);
      expect(daTela(uma, partida)).toBeNull();
    }
  });

  it('outra aba continuou, ou acabou, a mesma: vale a que está guardada', () => {
    const [uma, outra] = duas();
    const secreta = palavraDoDia('2026-12-22');
    const naTela = uma.jogarDia(false);
    const continua = outra.jogarDia(false);
    tentar(continua, ...errados(secreta, 2));
    expect(daTela(uma, naTela)).toEqual(continua.atual.estado);
    tentar(continua, secreta);
    expect(daTela(uma, naTela)).toMatchObject({ fim: 'acertou', palpites: { length: 3 } });
  });

  it('a livre que outra aba acabou dá lugar à próxima', () => {
    const [uma, outra] = duas();
    const inicio = uma.jogarLivre(false);
    tentar(inicio, ...errados(inicio.atual.estado.secreta, 1));
    const continua = outra.jogarLivre(false);
    tentar(continua, continua.atual.estado.secreta);
    expect(daTela(uma, inicio)).toMatchObject({ palpites: [], fim: null });
    expect(daTela(uma, inicio)!.id).not.toBe(inicio.atual.estado.id);
    const proxima = outra.jogarLivre(false);
    tentar(proxima, ...errados(proxima.atual.estado.secreta, 1));
    expect(daTela(uma, inicio)).toEqual(proxima.atual.estado);
  });

  it('parada na de ontem, com a de hoje já começada em outra aba: vale a de hoje', () => {
    const [uma, outra] = duas();
    const ontem = uma.jogarDia(false);
    tentar(ontem, ...errados(palavraDoDia('2026-12-22'), 1));
    celular.hoje = '2026-12-23';
    expect(daTela(uma, ontem)).toBeNull();
    const deHoje = outra.jogarDia(false);
    tentar(deHoje, ...errados(palavraDoDia('2026-12-23'), 1));
    expect(daTela(uma, ontem)).toEqual(deHoje.atual.estado);
  });

  it('o dia virou com a tela aberta: sem nenhum palpite, vale a de hoje; começada, a de ontem continua', () => {
    const [uma] = duas();
    const vazia = uma.jogarDia(false);
    const comecada = celular.abrir().jogarDia(false);
    celular.hoje = '2026-12-23';
    expect(daTela(uma, vazia)).toEqual({ id: 'd:2026-12-23', data: '2026-12-23', secreta: palavraDoDia('2026-12-23'), palpites: [], exigente: false, fim: null });
    tentar(comecada, ...errados(palavraDoDia('2026-12-22'), 1));
    expect(daTela(uma, comecada)).toBeNull();
    // Dois dias depois, a começada já saiu do save: não se continua mais.
    celular.hoje = '2026-12-24';
    expect(daTela(uma, comecada)).toMatchObject({ data: '2026-12-24', palpites: [] });
    // O relógio estava adiantado, e foi acertado: a de um dia que ainda não chegou também não.
    celular.hoje = '2026-12-21';
    expect(daTela(uma, comecada)).toMatchObject({ data: '2026-12-21', palpites: [] });
    celular.hoje = '2026-12-24';
    // E a de hoje, já terminada, aparece só para ver.
    tentar(uma.jogarDia(false), palavraDoDia('2026-12-24'));
    expect(daTela(uma, vazia)).toMatchObject({ data: '2026-12-24', fim: 'acertou' });
  });
});

describe('o que mais o save precisa aguentar', () => {
  it('modo exigente: ligar vale na próxima; desligar, na hora', () => {
    const solo = celular.abrir();
    const livre = solo.jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    expect(solo.jogarLivre(true).atual.estado.exigente).toBe(false);
    tentar(solo.jogarDia(true), ...errados(palavraDoDia('2026-12-22'), 1));
    expect(solo.jogarDia(false).atual.estado.exigente).toBe(true);
    solo.desligarExigente();
    expect(solo.jogarDia(true).atual.estado.exigente).toBe(false);
    celular.abrir().desligarExigente();
  });

  it('estragado: avisa, limpa e deixa começar outra', () => {
    celular.save = { dados: '{"v":1,"ativa":"dia","dia":{"secreta":"xis"}}', resumo: '' };
    celular.armazenado.set(CHAVE_DAS_ESTATISTICAS, '{quebrado');
    const solo = celular.abrir();
    expect([solo.descartou, solo.ativa(), celular.save]).toEqual([true, null, null]);
    tentar(solo.jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 1));
    // Já começou outra: o aviso não fica em cima do "Continuar".
    expect([solo.descartou, celular.abrir().descartou]).toEqual([false, false]);
  });

  it('estragada só uma: "Continuar" abre a outra, e a entrada ainda avisa', () => {
    const livre = celular.abrir().jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    celular.save = { ...celular.save!, dados: celular.save!.dados.replace('{"v":1', '{"v":1,"dia":{"secreta":"xis"}') };
    const solo = celular.abrir();
    expect(solo.ativa()!.atual.estado).toEqual(livre.atual.estado);
    expect(solo.descartou).toBe(true);
    solo.jogarLivre(false);
    expect(solo.descartou).toBe(false);
  });

  it('fechou entre guardar o resultado e o save: "Continuar" não reabre a que já contou', () => {
    const solo = celular.abrir();
    const livre = solo.jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    tentar(solo.jogarDia(false), ...errados(palavraDoDia('2026-12-22'), 1));
    const antes = celular.save;
    tentar(solo.jogarDia(false), palavraDoDia('2026-12-22'));
    celular.save = antes;
    const reaberto = celular.abrir();
    expect([reaberto.descartou, reaberto.ativa()!.atual.estado]).toEqual([false, livre.atual.estado]);
    expect(celular.save?.resumo).toBe('Jogo livre · tentativa 2 de 6');
  });

  it('armazenamento cheio: até fechar, valem a partida e o resultado que estão na memória', () => {
    let cheio = false;
    const { armazenado } = celular;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => armazenado.get(k) ?? null,
      setItem(k: string, v: string) {
        if (cheio) throw new Error('cheio');
        armazenado.set(k, v);
      },
      removeItem: (k: string) => armazenado.delete(k),
    });
    const secreta = palavraDoDia('2026-12-22');
    const solo = abrirSolo({ save: saveDoJogo('palavra', 'um-aparelho'), hoje: () => '2026-12-22' });
    tentar(solo.jogarDia(false), ...errados(secreta, 1));
    cheio = true;
    tentar(solo.jogarDia(false), ...errados(secreta, 2));
    const livre = solo.jogarLivre(false);
    tentar(livre, ...errados(livre.atual.estado.secreta, 1));
    expect(solo.situacaoDoDia()).toMatchObject({ tipo: 'noMeio', partida: { palpites: errados(secreta, 2) } });
    expect(solo.livreNoMeio()).toEqual(livre.atual.estado);
    tentar(solo.jogarDia(false), secreta);
    expect(solo.situacaoDoDia().tipo).toBe('feito');
    expect(palavrasDe(solo.estatisticas.dia)).toBe(1);
    cheio = false; // abriu espaço: a jogada seguinte grava tudo
    tentar(livre, livre.atual.estado.secreta);
    expect(palavrasDe(celular.abrir().estatisticas.dia)).toBe(1);
  });

  it('sem onde guardar, joga assim mesmo, e o dia não se repete enquanto o app está aberto', () => {
    const quebrado = () => {
      throw new Error('cheio');
    };
    vi.stubGlobal('localStorage', { getItem: quebrado, setItem: quebrado });
    const solo = celular.abrir();
    tentar(solo.jogarDia(false), palavraDoDia('2026-12-22'));
    expect(solo.situacaoDoDia().tipo).toBe('feito');
  });
});
