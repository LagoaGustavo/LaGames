/**
 * O que o leitor de tela fala (design [5], [9] e 6): o rótulo de cada casa da grade, o de cada
 * tecla e o aviso de cada jogada na região `aria-live`. Puro: quem fala é a Partida.
 *
 * - O aviso segue o que a tela mostra: no modo "Nunca" não fala conflito nem unidade completa
 *   (12.7); com "Na hora", fala o número errado.
 * - Unidade e número completos saem do roteiro (as mesmas regras da onda e do pulso, 5.2).
 */
import { UNIDADES, digitosDe, unidadesDe } from './motor/geometria';
import type { ModoDeErros } from './consultas';
import { notasDe, valorDe, type AcaoDoSudoku, type EstadoDoSudoku } from './regras';
import { mostraErro, type Roteiro } from './roteiro';
import type { PropsDaCelula } from './componentes/Celula';

/** "Linha 3, coluna 5, caixa 2", contados de 1. */
export function ondeEsta(celula: number): string {
  const [l, c, cx] = unidadesDe(celula);
  return `Linha ${l + 1}, coluna ${c - 8}, caixa ${cx - 17}`;
}

/** "linha 4", "coluna 2", "caixa 5" (0–8 linhas, 9–17 colunas, 18–26 caixas). */
export function nomeDaUnidade(u: number): string {
  return u < 9 ? `linha ${u + 1}` : u < 18 ? `coluna ${u - 8}` : `caixa ${u - 17}`;
}

type Visual = Pick<PropsDaCelula, 'valor' | 'notas' | 'fundo' | 'tinta' | 'conflito' | 'erro' | 'grafite' | 'porque'>;

/** O rótulo da casa: "Linha 3, coluna 5, caixa 2: 7, dado" ou "…: vazia, anotações 1 4 9". */
export function rotuloDaCelula(celula: number, v: Visual): string {
  const partes: string[] = [];
  if (v.valor) {
    partes.push(String(v.valor));
    if (v.tinta === 'pista') partes.push('dado');
    if (v.conflito) partes.push('conflito');
    if (v.erro) partes.push('errado');
  } else {
    partes.push('vazia');
    if (v.grafite) partes.push(`solução ${v.grafite}`);
    else if (v.notas) partes.push(`anotações ${digitosDe(v.notas).join(' ')}`);
  }
  if (v.fundo === 'dica') partes.push('casa da dica');
  if (v.porque) partes.push('prova da dica');
  return `${ondeEsta(celula)}: ${partes.join(', ')}`;
}

/** O rótulo da tecla: "7", "Anotar 7", "7, todos no tabuleiro". */
export function rotuloDaTecla(digito: number, lapis: boolean, esgotada: boolean): string {
  const base = lapis ? `Anotar ${digito}` : String(digito);
  return esgotada ? `${base}, todos no tabuleiro` : base;
}

/** "7 minutos e 42 segundos", "1 hora e 2 minutos", "40 segundos". */
export function tempoFalado(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
  if (h) return m ? `${n(h, 'hora', 'horas')} e ${n(m, 'minuto', 'minutos')}` : n(h, 'hora', 'horas');
  if (m) return s ? `${n(m, 'minuto', 'minutos')} e ${n(s, 'segundo', 'segundos')}` : n(m, 'minuto', 'minutos');
  return n(s, 'segundo', 'segundos');
}

/** "Conflito: dois 7 na linha 4." (a primeira unidade da casa com o número repetido). */
export function textoDoConflito(celulas: readonly number[], celula: number): string | null {
  const v = valorDe(celulas[celula]);
  if (!v) return null;
  for (const u of unidadesDe(celula)) {
    if (UNIDADES[u].some((i) => i !== celula && valorDe(celulas[i]) === v)) return `Conflito: dois ${v} na ${nomeDaUnidade(u)}.`;
  }
  return null;
}

/** O que falar depois de uma jogada já aplicada (null: nada mudou, ou outro lugar já fala). */
export function anuncioDaJogada(antes: EstadoDoSudoku, depois: EstadoDoSudoku, acao: AcaoDoSudoku, roteiro: Roteiro, modo: ModoDeErros): string | null {
  if (antes.celulas === depois.celulas) return null;
  switch (acao.tipo) {
    case 'numero':
    case 'aplicarDica': {
      const { celula } = acao;
      const v = valorDe(depois.celulas[celula]);
      if (!v) return `Apagado. ${ondeEsta(celula)}: vazia.`;
      if (depois.fim?.tipo === 'resolvida') return `Sudoku resolvido em ${tempoFalado(depois.fim.tempo)}.`;
      const frases = [`${v} na ${ondeEsta(celula).toLowerCase()}.`];
      if (mostraErro(depois, celula, modo)) {
        frases.push(textoDoConflito(depois.celulas, celula) ?? 'Número errado.');
        return frases.join(' ');
      }
      for (const u of roteiro.unidades) frases.push(`${nomeDaUnidade(u)[0].toUpperCase()}${nomeDaUnidade(u).slice(1)} completa.`);
      if (roteiro.digito) frases.push(`Todos os ${roteiro.digito} colocados.`);
      return frases.join(' ');
    }
    case 'anotar': {
      const tinha = notasDe(antes.celulas[acao.celula]) & (1 << (acao.digito - 1));
      return tinha ? `Anotação ${acao.digito} tirada.` : `Anotação ${acao.digito}.`;
    }
    case 'apagar':
      return acao.alvo === 'numero' ? `Número apagado. ${ondeEsta(acao.celula)}: vazia.` : 'Anotações apagadas.';
    case 'desfazer':
    case 'refazer':
    case 'voltarAoCerto': {
      const feito = acao.tipo === 'refazer' ? 'Refeito' : 'Desfeito';
      return roteiro.origem === null ? `${feito}.` : `${feito}: ${ondeEsta(roteiro.origem).toLowerCase()}.`;
    }
    default:
      return null;
  }
}
