/** O que aparece no recado do meio e o que o leitor de tela ouve depois de cada ação. Puro. */
import { casasDe, type PalavraNaGrade } from './motor/grade';
import { casasCheias, type Efeito, type Partida } from './regras';
import { contar, maiuscula, mostrarExtra } from './textos';

export interface Recado {
  /** O texto grande; vazio = nada escrito. */
  palavra: string;
  /** A linha pequena embaixo da palavra. */
  nota: string;
  /** O texto é um aviso, em letra pequena, e não uma palavra. */
  aviso: boolean;
  /** O que o leitor de tela diz; vazio = nada. */
  voz: string;
}

export const SEM_RECADO: Recado = { palavra: '', nota: '', aviso: true, voz: '' };
export const aviso = (texto: string, voz = texto): Recado => ({ palavra: texto, nota: '', aviso: true, voz });
export const COMO_COMECAR = aviso('Ligue as letras e forme palavras');
export const ESCOLHA_A_CASA = aviso('Toque numa casa vazia');

const faltam = (p: Partida) => {
  const n = p.quantas - p.achadas.length;
  return n === 0 ? '' : n === 1 ? ' Falta 1.' : ` Faltam ${n}.`;
};

/** `p` é a partida já com o efeito aplicado. */
export function recadoDe(e: Efeito, p: Partida): Recado {
  const palavra = (texto: string, nota: string, voz = `${texto} ${nota}`): Recado => ({ palavra: texto, nota, aviso: false, voz });
  switch (e.tipo) {
    case 'nada':
    case 'calada':
      return SEM_RECADO;
    case 'curta':
      return aviso('Pelo menos 3 letras');
    case 'misturou':
      return aviso('', 'Letras misturadas');
    case 'desconhecida':
      return palavra(maiuscula(e.k), 'não conheço esta');
    case 'repetida':
      return palavra(maiuscula(e.palavra.p), 'já está na grade');
    case 'extra':
      return palavra(mostrarExtra(e.mostra), 'palavra extra!');
    case 'extraRepetida':
      return palavra(mostrarExtra(e.mostra), 'extra, já achada');
    case 'acerto': {
      const junto = e.junto.join(', ');
      return palavra(maiuscula(e.palavra.p), junto && `e ${maiuscula(junto)}`, `${e.palavra.p}, achada.${junto && ` Também: ${junto}.`}${faltam(p)}`);
    }
    case 'dica': {
      const letra = maiuscula(e.letra);
      if (!e.junto.length) return aviso('Uma letra aberta', `Letra ${letra} aberta`);
      const [primeira, ...outras] = e.junto;
      return palavra(
        maiuscula(primeira),
        outras.length ? `e ${maiuscula(outras.join(', '))}` : 'completa',
        `Letra ${letra}. ${e.junto.join(', ')}, ${e.junto.length > 1 ? 'completas' : 'completa'}.${faltam(p)}`,
      );
    }
  }
}

const direcao = (w: PalavraNaGrade) => `${w.v ? 'Vertical' : 'Horizontal'}, ${w.p.length} letras`;

/** A grade em lista, para o leitor de tela: "Horizontal, 4 letras: vazia, i, vazia, vazia". */
export function gradeFalada(p: Partida): string[] {
  const cheias = casasCheias(p);
  return p.grade.palavras.map(
    (w) =>
      `${direcao(w)}: ${
        p.achadas.includes(w.p)
          ? w.p
          : casasDe(p.grade, w)
              .map((c) => (cheias.has(c.i) ? c.letra : 'vazia'))
              .join(', ')
      }`,
  );
}

/** O nome da casa vazia, no modo Dica: "Horizontal, 4 letras, casa 2, vazia". */
export function nomeDaCasa(p: Partida, casa: number): string {
  const w = p.grade.palavras.find((x) => !p.achadas.includes(x.p) && casasDe(p.grade, x).some((c) => c.i === casa))!;
  return `${direcao(w)}, casa ${casasDe(p.grade, w).findIndex((c) => c.i === casa) + 1}, vazia`;
}

/** "3 de 8 · +2" e como se lê em voz alta. */
export function placar(p: Partida): { texto: string; voz: string } {
  const feitas = `${p.achadas.length} de ${p.quantas}`;
  return {
    texto: p.extras.length ? `${feitas} · +${p.extras.length}` : feitas,
    voz: `${feitas} palavras${p.extras.length ? `, ${contar(p.extras.length, 'extra', 'extras')}` : ''}`,
  };
}
