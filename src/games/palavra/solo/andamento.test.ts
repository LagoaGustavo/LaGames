import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarPartidaLocal } from '../../../core/partida-local';
import { letrasDe } from '../rascunho';
import { criarAndamento, RECADO_MS, recadoDaVez } from './andamento';
import { regrasDoSolo, type Partida } from './regras';

const PARTIDA: Partida = { id: 'l:1:canto', secreta: 'canto', palpites: [], exigente: false, fim: null };

function abrir(com: Partial<Partida> = {}, reduzido = false) {
  const partida = criarPartidaLocal(regrasDoSolo, { retomar: { ...PARTIDA, ...com } });
  const sons: string[] = [];
  const vibracoes: unknown[] = [];
  const andamento = criarAndamento({ partida, reduzido: () => reduzido, tocar: (nome, em = 0) => sons.push(em ? `${nome}@${em}` : nome), vibrar: (p) => vibracoes.push(p) });
  const digitar = (texto: string) => [...texto].forEach((c) => andamento.tecla(c === '!' ? 'tenta' : c === '<' ? 'apaga' : c));
  return { andamento, digitar, sons, vibracoes, escrito: () => letrasDe(andamento.atual.rascunho), recado: (estreia = false) => recadoDaVez(andamento.atual, estreia) };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('escrever', () => {
  it('cada tecla vale na hora e toca; a que não muda nada fica muda', () => {
    const { digitar, escrito, sons } = abrir();
    digitar('can<');
    expect([escrito(), sons]).toEqual(['ca', ['tecla', 'tecla', 'tecla', 'apaga']]);
    digitar('ntos');
    expect([escrito(), sons.length]).toEqual(['canto', 7]);
  });

  it('tocar na casa e escrever troca só aquela letra; segurar o apagar limpa tudo', () => {
    const { andamento, digitar, escrito } = abrir();
    digitar('conto');
    andamento.casa(1);
    digitar('a');
    expect(escrito()).toBe('canto');
    andamento.tecla('esquerda');
    digitar('e');
    expect(escrito()).toBe('cante');
    andamento.tecla('limpa');
    expect(escrito()).toBe('');
  });
});

describe('recusas: não gastam, e as letras ficam', () => {
  it('faltam letras: só o recado, que some em 2 s', () => {
    const { andamento, digitar, recado, escrito } = abrir();
    digitar('can!');
    expect([recado(), escrito(), andamento.atual.recusas]).toEqual(['Faltam 2 letras', 'can', 0]);
    vi.advanceTimersByTime(RECADO_MS - 1);
    expect(recado()).toBe('Faltam 2 letras');
    vi.advanceTimersByTime(1);
    expect(recado()).toBeNull();
  });

  it('palavra desconhecida: recado, som, vibração e a sacudida; de novo, conta de novo e recomeça o tempo', () => {
    const { andamento, digitar, recado, escrito, sons, vibracoes } = abrir();
    digitar('abcde!');
    expect([recado(), escrito(), andamento.atual.recusas]).toEqual(['Não conheço essa. Não gastou.', 'abcde', 1]);
    expect([sons.at(-1), vibracoes, andamento.atual.estado.palpites]).toEqual(['recusa', [30], []]);
    const { n } = andamento.atual.recado!;
    vi.advanceTimersByTime(1500);
    digitar('!');
    expect([andamento.atual.recusas, andamento.atual.recado!.n]).toEqual([2, n + 1]);
    vi.advanceTimersByTime(1500);
    expect(recado()).not.toBeNull();
  });

  it('a mesma palavra, e o modo exigente', () => {
    const { digitar, recado } = abrir({ palpites: ['tempo'], exigente: true });
    digitar('tempo!');
    expect(recado()).toBe('Você já tentou essa. Não gastou.');
    digitar('<<<<<senta!');
    expect(recado()).toBe('Use o O na 5ª casa');
  });
});

describe('revelar sem travar', () => {
  it('a primeira dica na hora, as outras a cada 85 ms', () => {
    const { andamento, digitar } = abrir();
    digitar('tempo!');
    expect(andamento.atual.mostradas).toEqual([1]);
    vi.advanceTimersByTime(84);
    expect(andamento.atual.mostradas).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(andamento.atual.mostradas).toEqual([2]);
    vi.advanceTimersByTime(255);
    expect(andamento.atual.mostradas).toEqual([5]);
  });

  it('digitar no meio da animação não perde letra, nem corta as dicas', () => {
    const { andamento, digitar, escrito } = abrir();
    digitar('tempo!');
    for (const letra of 'pont') {
      digitar(letra);
      vi.advanceTimersByTime(40);
    }
    expect([escrito(), andamento.atual.mostradas]).toEqual(['pont', [2]]);
    digitar('o');
    vi.advanceTimersByTime(180);
    expect([escrito(), andamento.atual.mostradas]).toEqual(['ponto', [5]]);
  });

  it('dois palpites em sequência, sem esperar nada: as duas linhas aparecem inteiras', () => {
    const { andamento, digitar, escrito } = abrir();
    digitar('tempo!ponto!can');
    expect([andamento.atual.estado.palpites, andamento.atual.mostradas, escrito()]).toEqual([['tempo', 'ponto'], [1, 1], 'can']);
    vi.advanceTimersByTime(340);
    expect([andamento.atual.mostradas, escrito()]).toEqual([[5, 5], 'can']);
  });

  it('um palpite novo tira o recado antigo, e o tempo do antigo não apaga o do novo', () => {
    const { digitar, recado } = abrir();
    digitar('can!');
    vi.advanceTimersByTime(1900);
    digitar('to<<<<<tempo!');
    expect(recado()).toBeNull();
    digitar('p!');
    vi.advanceTimersByTime(200);
    expect(recado()).toBe('Faltam 4 letras');
  });
});

describe('o fim', () => {
  it('acertou: barra aos 480 ms, folha 0,9 s depois; as teclas não fazem mais nada', () => {
    const { andamento, digitar, escrito, sons, vibracoes } = abrir({ palpites: ['tempo', 'ponto'] });
    digitar('canto!');
    expect(sons.slice(5)).toEqual(['lugar1', 'lugar2@85', 'lugar3@170', 'lugar4@255', 'lugar5@340', 'vitoria@480']);
    digitar('abc!');
    expect([escrito(), andamento.atual.fase, andamento.atual.recado]).toEqual(['', 'jogando', null]);
    vi.advanceTimersByTime(480);
    expect([andamento.atual.fase, vibracoes]).toEqual(['festa', [[20, 40, 60]]]);
    vi.advanceTimersByTime(899);
    expect(andamento.atual.fase).toBe('festa');
    vi.advanceTimersByTime(1);
    expect(andamento.atual.fase).toBe('folha');
  });

  it('não deu: a folha aos 900 ms, sem festa e sem vibrar', () => {
    const { andamento, digitar, recado, vibracoes } = abrir({ palpites: ['tempo', 'ponto', 'senta', 'manto', 'tanto'] });
    expect(recado()).toBe('Última tentativa');
    digitar('janto!');
    expect([andamento.atual.estado.fim, recado()]).toEqual(['naoDeu', null]);
    vi.advanceTimersByTime(899);
    expect(andamento.atual.fase).toBe('jogando');
    vi.advanceTimersByTime(1);
    expect([andamento.atual.fase, vibracoes]).toEqual(['folha', []]);
  });

  it('movimento reduzido: tudo junto, a barra já formada, e a folha logo depois', () => {
    const { andamento, digitar } = abrir({}, true);
    digitar('tempo!');
    expect(andamento.atual.mostradas).toEqual([5]);
    digitar('canto!');
    expect([andamento.atual.mostradas, andamento.atual.fase]).toEqual([[5, 5], 'festa']);
    vi.advanceTimersByTime(300);
    expect(andamento.atual.fase).toBe('folha');
  });

  it('reaberta depois de acabar: já com a folha, sem repetir a festa', () => {
    const { andamento, sons } = abrir({ palpites: ['tempo', 'canto'], fim: 'acertou' });
    expect([andamento.atual.fase, andamento.atual.mostradas, sons]).toEqual(['folha', [5, 5], []]);
  });

  it('fechar a tela no meio para tudo', () => {
    const { andamento, digitar } = abrir();
    digitar('canto!');
    andamento.parar();
    vi.runAllTimers();
    expect([andamento.atual.fase, andamento.atual.mostradas]).toEqual(['jogando', [1]]);
  });
});

describe('os recados que ficam', () => {
  it('na estreia, até a primeira letra', () => {
    const { digitar, recado } = abrir();
    expect([recado(true), recado(false)]).toEqual(['Escreva uma palavra de 5 letras', null]);
    digitar('c');
    expect(recado(true)).toBeNull();
  });

  it('última tentativa: depois das dicas da 5ª, e volta depois de um aviso', () => {
    const { digitar, recado } = abrir({ palpites: ['tempo', 'ponto', 'senta', 'manto'] });
    digitar('tanto!');
    expect(recado()).toBeNull();
    vi.advanceTimersByTime(340);
    expect(recado()).toBe('Última tentativa');
    digitar('ca!');
    expect(recado()).toBe('Faltam 3 letras');
    vi.advanceTimersByTime(RECADO_MS);
    expect(recado()).toBe('Última tentativa');
  });
});

describe('o que o leitor de tela fala', () => {
  it('a resposta de cada palpite, na hora, e os recados; o mesmo de novo conta como outro', () => {
    const { andamento, digitar } = abrir();
    expect(andamento.atual.falado).toBeNull();
    digitar('tempo!');
    expect(andamento.atual.falado).toEqual({ texto: 'Tentativa 1 de 6, TEMPO. O no lugar. T em outro lugar. E, M e P não estão.', n: 1 });
    digitar('tempo!!');
    expect(andamento.atual.falado).toEqual({ texto: 'Você já tentou essa. Não gastou.', n: 3 });
    digitar('<<<<<canto!');
    expect(andamento.atual.falado!.texto).toBe('Acertou: CANTO, em 2 de 6.');
  });

  it('antes da última, também o aviso que fica na tela; depois dela, não', () => {
    const { andamento, digitar } = abrir({ palpites: ['tempo', 'tanto', 'manto', 'santo'] });
    digitar('pinto!');
    expect(andamento.atual.falado!.texto).toMatch(/^Tentativa 5 de 6, PINTO\. .* Última tentativa\.$/);
    digitar('conta!');
    expect(andamento.atual.falado!.texto).not.toContain('Última');
  });

  it('quem reabre uma partida não ouve o que já passou', () => {
    expect(abrir({ palpites: ['tempo', 'canto'], fim: 'acertou' }).andamento.atual.falado).toBeNull();
  });
});
