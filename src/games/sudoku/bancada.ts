/**
 * As contas da Bancada (design 7.9): resumo dos tempos, calibração e o texto para copiar.
 * A tela fica em telas/Bancada.tsx.
 */
import { hash32 } from './motor/aleatorio';
import { criarBusca, terminarBusca } from './motor/gerador';
import { CRITERIOS, NIVEIS } from './motor/niveis';
import type { Nivel } from './motor/tecnicas';

export interface ResumoDosTempos {
  n: number;
  media: number;
  p90: number;
  p99: number;
  maximo: number;
}

/** Percentil pelo "posto mais próximo": com 30 medidas, o p99 é o máximo. */
function percentil(ordenados: readonly number[], p: number): number {
  return ordenados[Math.min(ordenados.length, Math.max(1, Math.ceil(p * ordenados.length))) - 1];
}

export function resumirTempos(ms: readonly number[]): ResumoDosTempos | null {
  if (ms.length === 0) return null;
  const ordenados = [...ms].sort((a, b) => a - b);
  const soma = ordenados.reduce((a, b) => a + b, 0);
  return {
    n: ordenados.length,
    media: soma / ordenados.length,
    p90: percentil(ordenados, 0.9),
    p99: percentil(ordenados, 0.99),
    maximo: ordenados[ordenados.length - 1],
  };
}

/** A semente da k-ésima busca de um nível: fixa, a mesma em todo celular, para comparar. */
export function sementeDaBancada(nivel: Nivel, k: number): number {
  return hash32(`bancada:${nivel}:${k}`);
}

/**
 * O laço fixo de referência: sempre o mesmo trabalho (3 buscas fixas de um Médio). Medido
 * antes e depois; se o "depois" sobe muito, o celular baixou a velocidade no meio (o
 * estudo viu o Windows fazer isso).
 */
export function calibrar(agora: () => number = () => performance.now()): number {
  const inicio = agora();
  for (let k = 0; k < 3; k++) terminarBusca(criarBusca(2, 0x5d0c0 + k));
  return agora() - inicio;
}

export type Lugar = 'worker' | 'tela';

/** Uma medição inteira: num lugar, N buscas por nível. */
export interface Medicao {
  lugar: Lugar;
  /** Onde rodou de fato (o Worker pode ter falhado e caído para a tela). */
  rodouEm: Lugar;
  porNivel: Partial<Record<Nivel, number[]>>;
  calibracao: { antes: number; depois: number };
}

const ms = (x: number) => `${x < 10 ? x.toFixed(1) : Math.round(x)}`;

/** As linhas de uma medição, em texto. */
export function linhasDaMedicao(m: Medicao): string[] {
  const titulo =
    m.lugar === 'worker'
      ? m.rodouEm === 'worker'
        ? 'No Worker'
        : 'No Worker (falhou: rodou na tela, plano B)'
      : 'Na tela (plano B)';
  const { antes, depois } = m.calibracao;
  const variacao = antes > 0 ? Math.round(((depois - antes) / antes) * 100) : 0;
  const linhas = [
    `${titulo} — ms: média / p90 / p99 / máximo`,
    `Calibração: ${ms(antes)} antes, ${ms(depois)} depois (${variacao >= 0 ? '+' : ''}${variacao}%)`,
  ];
  for (const nivel of NIVEIS) {
    const r = resumirTempos(m.porNivel[nivel] ?? []);
    if (!r) continue;
    linhas.push(`${CRITERIOS[nivel].nome} (${r.n}): ${ms(r.media)} / ${ms(r.p90)} / ${ms(r.p99)} / ${ms(r.maximo)}`);
  }
  return linhas;
}

/** O texto de "Copiar os números": aparelho, versão e cada medição. */
export function textoDaBancada(cabecalho: readonly string[], medicoes: readonly Medicao[]): string {
  return [...cabecalho, ...medicoes.flatMap((m) => ['', ...linhasDaMedicao(m)])].join('\n');
}
