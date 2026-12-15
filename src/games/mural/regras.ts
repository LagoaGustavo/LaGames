/**
 * Regras do Mural (docs/fase-1-salas.md, seção 6). Puras: rodam no servidor.
 */
import { AcaoInvalida, definirRegras, type Jogador } from '../../core/sala/contrato';

export const MAX_RECADOS = 100;
export const MAX_TEXTO = 280;

export interface Recado {
  id: number;
  autor: string;
  texto: string;
  /** Se presente, é um recado secreto: só o autor e o destinatário veem. */
  para?: string;
}

export interface EstadoDoMural {
  recados: Recado[];
  vez: string | null;
  proximoRecado: number;
}

export type AcaoDoMural = { tipo: 'postar'; texto: string; para?: string } | { tipo: 'vez' };

export interface VisaoDoMural {
  recados: (Recado & { secreto: boolean })[];
  vez: string | null;
}

function lerAcao(entrada: unknown): AcaoDoMural {
  if (typeof entrada !== 'object' || entrada === null) throw new AcaoInvalida('Ação inválida.');
  const a = entrada as Record<string, unknown>;

  if (a.tipo === 'vez') return { tipo: 'vez' };

  if (a.tipo === 'postar') {
    if (typeof a.texto !== 'string') throw new AcaoInvalida('Recado inválido.');
    const texto = a.texto.trim();
    if (texto.length === 0) throw new AcaoInvalida('Escreva alguma coisa.');
    if (texto.length > MAX_TEXTO) throw new AcaoInvalida(`O recado pode ter até ${MAX_TEXTO} caracteres.`);
    if (a.para !== undefined && typeof a.para !== 'string') throw new AcaoInvalida('Destinatário inválido.');
    return a.para === undefined ? { tipo: 'postar', texto } : { tipo: 'postar', texto, para: a.para };
  }

  throw new AcaoInvalida('Ação desconhecida.');
}

/** Próximo jogador conectado depois de `id`, na ordem de entrada (pode dar a volta). */
function proximoConectado(jogadores: readonly Jogador[], id: string): string | undefined {
  const inicio = jogadores.findIndex((j) => j.id === id);
  for (let passo = 1; passo < jogadores.length; passo++) {
    const candidato = jogadores[(inicio + passo) % jogadores.length];
    if (candidato.conectado) return candidato.id;
  }
  return undefined;
}

export const regrasDoMural = definirRegras<EstadoDoMural, AcaoDoMural, VisaoDoMural>({
  inicial: () => ({ recados: [], vez: null, proximoRecado: 1 }),

  lerAcao,

  aplicar(estado, acao, { autor, jogadores }) {
    if (acao.tipo === 'postar') {
      if (acao.para !== undefined) {
        if (acao.para === autor) throw new AcaoInvalida('Escolha outra pessoa para o recado secreto.');
        if (!jogadores.some((j) => j.id === acao.para)) throw new AcaoInvalida('Essa pessoa não está na sala.');
      }
      const recado: Recado = { id: estado.proximoRecado, autor, texto: acao.texto, ...(acao.para && { para: acao.para }) };
      return {
        ...estado,
        recados: [...estado.recados, recado].slice(-MAX_RECADOS),
        proximoRecado: estado.proximoRecado + 1,
      };
    }

    // acao.tipo === 'vez'
    const dono = jogadores.find((j) => j.id === estado.vez);
    if (!dono || !dono.conectado) return { ...estado, vez: autor }; // ninguém tem, ou quem tem caiu: pega
    if (dono.id === autor) return { ...estado, vez: proximoConectado(jogadores, autor) ?? autor }; // passa
    throw new AcaoInvalida(`A vez é de ${dono.nome}.`);
  },

  visao(estado, para) {
    return {
      vez: estado.vez,
      recados: estado.recados
        .filter((r) => r.para === undefined || r.autor === para || r.para === para)
        .map((r) => ({ ...r, secreto: r.para !== undefined })),
    };
  },
});
