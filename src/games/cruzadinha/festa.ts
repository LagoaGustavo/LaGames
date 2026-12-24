/** O roteiro dos efeitos: quando e para onde cada coisa vai (design, seção 6). Puro: a mesa só executa. */
import { todasAsCasas, type Grade } from './motor/grade';

/** As cinco cores da chita, iguais nos dois temas. */
export const CORES_DAS_FLORES = ['#a81e57', '#1d6f4a', '#2457a8', '#a84a10', '#6b3fa0'] as const;

/** Palavra certa: as letras voam da roda até as casas, uma a uma. */
export const VOO = { dura: 380, entre: 42, entreNaGrande: 48 } as const;
/** Da última ação até a festa: a última palavra precisa chegar. */
export const ESPERA = { acerto: 500, dica: 600 } as const;
/** A volta da roda, e quando o cartão sobe. */
export const DANCA = 1500;
export const CARTAO = 1750;
/** Com movimento reduzido não há dança: só um respiro com a roda colorida. */
export const CARTAO_REDUZIDO = 500;
/** O começo da festa em que um toque ainda é da palavra que acabou, não um pedido para pular. */
export const SEM_PULAR = 250;
/** Depois de uma troca de função ou de um cartão que sobe, um toque a mais não vale. */
export const GUARDA = 400;
/** Nas perguntas a guarda é maior: um toque duplo devagar pode custar uma partida pela metade. */
export const GUARDA_DA_PERGUNTA = 700;

export interface Pulo {
  casa: number;
  atraso: number;
}

/** A grade pula em roda, duas voltas: cada casa na sua vez, pelo ângulo em volta do centro. */
export function pulos(g: Grade): Pulo[] {
  const cx = (g.colunas - 1) / 2;
  const cy = (g.linhas - 1) / 2;
  return todasAsCasas(g).flatMap((c) => {
    const angulo = (Math.atan2(c.y - cy, c.x - cx) + Math.PI * 2.5) % (Math.PI * 2);
    const atraso = Math.round(120 + (angulo / (Math.PI * 2)) * 600);
    return [
      { casa: c.i, atraso },
      { casa: c.i, atraso: atraso + 640 },
    ];
  });
}

export interface Flor {
  raio: number;
  cor: string;
  atraso: number;
  /** Até onde sobe e até onde cai, em px a partir do centro da roda. */
  alto: readonly [number, number];
  fim: readonly [number, number];
}

/** As flores que sobem do meio da roda e se espalham, sem sair da tela pelos lados. */
export function flores(largura: number, altura: number): Flor[] {
  return Array.from({ length: 16 }, (_, i) => {
    const raio = 16 + ((i * 7) % 15);
    const angulo = -Math.PI / 2 + (i / 15 - 0.5) * 2.5;
    const longe = altura * (0.42 + ((i * 5) % 7) / 18);
    const lado = largura / 2 - raio - 4;
    const x = Math.max(-lado, Math.min(lado, Math.cos(angulo) * longe));
    const y = Math.sin(angulo) * longe;
    return { raio, cor: CORES_DAS_FLORES[i % 5], atraso: 150 + i * 28, alto: [x / 2, y], fim: [x, y * 0.8 + 60] };
  });
}
