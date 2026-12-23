# Fase 7 — Connect

> **O que é:** o plano da construção. As regras do jogo e do gesto estão no [estudo](jogos/ligar-pontos-estudo.md)
> (seções 5 e 6); o visual e as telas, no [design](jogos/connect-design.md). Os dois estão aprovados.

## 1. O que entra

Ligar pares da mesma cor sem cruzar e cobrindo todas as casas, sozinho, num celular, sem internet: 5×5 a 9×9,
4 níveis, jogo livre sem limite, desafio do dia (e os passados), dica em 3 degraus, Meu quintal e estatísticas.

**Fora desta fase:** salas, compartilhar resultado, sequência de dias, 10×10.

## 2. Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| 1 | Tudo em `src/games/connect/`; fora dela, só `vitest.config.ts` | Nenhum outro jogo muda |
| 2 | O cérebro anda em **rodadas**: tudo o que dá para concluir entra de uma vez | A nota não depende da ordem de trabalho; o estudo pediu essa conta mais firme |
| 3 | A nota é o menor número de trechos imaginados com que a fase fecha | Mesma ideia do estudo, sem depender de desempate |
| 4 | Teto de 3.000 tentativas por nível; depois, um nível mais fácil do mesmo tamanho | Nunca trava, e não depende da velocidade do celular |
| 5 | A dica termina sempre num trecho que sai de uma peça ou de uma ponta | Tudo o que ela mostra dá para riscar |
| 6 | A solução é guardada em poucas letras (`7:0LLS;12NNO…`) | Save, reserva e quintal pequenos |
| 7 | O tabuleiro é atualizado direto no SVG, fora do React, só nas casas que mudaram | O dedo não espera |
| 8 | O som usa o motor comum (`src/core/som`), sem mudar nada nele | Já testado no Truco |

## 3. Contratos entre os módulos

`motor/` não conhece tela, relógio nem acaso. Tipos de base: `Caminho`, `Par`, `Fase`, `Tamanho` (`motor/geometria.ts`),
`Nivel` 1 a 4 (`motor/niveis.ts`), `Dica` (`motor/dica.ts`). Cores são índices de 0 a 9 (`motor/cores.ts`).

```ts
// gesto.ts — puro
export const pecasDe: (f: Fase) => ReadonlyMap<number, number>;          // casa → cor
export const ligado: (f: Fase, cor: number, c: Caminho) => boolean;
export interface Situacao { cheias: number; vazias: number[]; ligados: number; pronto: boolean; sobrou: boolean }
export function situacao(f: Fase, caminhos: readonly Caminho[]): Situacao;
// começar, atual, mover, interromper, tocar: iguais aos do protótipo, com tipos e nomes claros

// regras.ts — o estado da partida, no contrato RegrasOnline (partida-local.ts)
export type Origem = 'livre' | 'diario';
export interface FasePronta { fase: string; n: Tamanho; nivel: Nivel; semente: number; algoritmo: number; data?: string } // fase = codificar()
export type Troca = readonly [cor: number, antes: Caminho, depois: Caminho];
export interface EstadoDoConnect {
  v: 1; id: string; origem: Origem; data: string | null; n: Tamanho; nivel: Nivel; semente: number; algoritmo: number; fase: string;
  caminhos: readonly Caminho[];                       // um por cor, sempre a partir de uma peça; [] = nada
  desfazer: readonly (readonly Troca[])[]; refazer: readonly (readonly Troca[])[];
  tempo: { acumulado: number; desde: number | null }; // desde null = parado
  dicas: number; dicasVistas: readonly { chave: string; degrau: 1 | 2 | 3 }[];
  fim: { em: number; tempo: number } | null;
}
export type AcaoDoConnect =
  | { tipo: 'riscar'; caminhos: readonly Caminho[] }  // o tabuleiro inteiro depois do gesto; um gesto = um desfazer
  | { tipo: 'apagar'; cor: number } | { tipo: 'desfazer' | 'refazer' | 'recomecar' | 'pausar' | 'continuar' }
  | { tipo: 'dica'; chave: string; degrau: 1 | 2 | 3 }; // chave nova soma 1 em `dicas`; degrau nunca diminui
export function novaPartida(f: FasePronta, origem: Origem, agora: number): EstadoDoConnect;
export function solucaoDe(e: EstadoDoConnect): readonly Caminho[];
export function tempoDe(e: EstadoDoConnect, agora: number): number;       // ms
export function degrauVisto(e: EstadoDoConnect, chave: string): 0 | 1 | 2 | 3;
export const regrasDoConnect: RegrasOnline<EstadoDoConnect, AcaoDoConnect, EstadoDoConnect>;
export interface SaveDoConnect { v: 1; ativa: Origem; livre?: EstadoDoConnect; diario?: EstadoDoConnect }
export function lerSave(dados: unknown): { save: SaveDoConnect | null; descartou: boolean };
export function guardarPartida(s: SaveDoConnect | null, e: EstadoDoConnect, agora: number): SaveDoConnect; // pausa a outra
export function tirarPartida(s: SaveDoConnect, origem: Origem): SaveDoConnect | null;
export function pausarAoAbrir(s: SaveDoConnect, salvoEm: number): SaveDoConnect;
export function formatarTempo(ms: number): string;                        // 3:07, 1:02:07
export function rotuloDaFase(n: number, nivel: Nivel): string;            // "7×7 · Médio"
export function resumoDoSave(s: SaveDoConnect): string;                   // "Connect · 7×7 · Médio", "Connect · Desafio do dia"

// estatisticas.ts
export interface DaFase { prontos: number; semDica: number; melhor: number | null; recordeDe: string | null }
export interface DoDia { data: string; n: Tamanho; nivel: Nivel; fase: string; tempo: number; dicas: number }
export interface Estatisticas { v: 1; fases: Readonly<Record<string, DaFase>>; dias: Readonly<Record<string, DoDia>>; contadas: readonly string[] }
export function estatisticasVazias(): Estatisticas;
export function registrarFim(est: Estatisticas, e: EstadoDoConnect): Estatisticas; // o mesmo objeto se nada mudou
export function daFase(est: Estatisticas, n: Tamanho, nivel: Nivel): DaFase;
export function bateuRecorde(est: Estatisticas, e: EstadoDoConnect): boolean;       // melhor tempo só sem dica
export function interpretarEstatisticas(texto: string | null): Estatisticas;
export function lerEstatisticas(): Estatisticas; export function gravarEstatisticas(est: Estatisticas): void;

// preferencias.ts
export interface Preferencias {
  tema: 'claro' | 'escuro' | 'sistema'; bloquear: boolean; som: boolean; vibracao: boolean; mostrarTempo: boolean;
  movimento: 'completo' | 'reduzido' | 'sistema'; veterano: boolean; ultimoTamanho: Tamanho; ultimoNivel: Nivel; // 5 e 1 no começo
}
export const PREFERENCIAS_PADRAO: Preferencias;
export function interpretarPreferencias(texto: string | null): Preferencias;
export function lerPreferencias(): Preferencias; export function gravarPreferencias(p: Preferencias): void;
export function temaEfetivo(p: Preferencias, sistemaEscuro: boolean): 'claro' | 'escuro';
export function movimentoReduzido(p: Preferencias, sistemaReduz: boolean): boolean;

// fabrica.ts — como a do Sudoku: Worker, plano B na tela, reserva de 1 por combinação e a do dia de hoje
export interface Fabrica {
  pedir(n: Tamanho, nivel: Nivel): Promise<FasePronta>; pedirDoDia(data: string): Promise<FasePronta>;
  repor(n?: Tamanho, nivel?: Nivel): void; encerrar(): void;
}
export function criarFabrica(opcoes?: OpcoesDaFabrica): Fabrica;

// som.ts
export const som: {
  destravar(): void; desligar(): void; ligar(sim: boolean): void; ligarVibracao(sim: boolean): void;
  casa(passo: number): void; recuar(passo: number): void; ligou(passo: number): void; cortou(): void;
  toque(): void; pronto(pares: number): void; // ligou e pronto também vibram
};

// componentes/Tabuleiro.tsx
export interface Selecao { cor: number; de: number }
export interface MarcasDaDica { olhar: readonly number[]; trecho: readonly number[]; apoio: readonly Par[]; bloqueios: readonly Par[]; cor: number; tipo: 'erro' | 'passo' }
export interface PropsDoTabuleiro {
  fase: Fase; caminhos: readonly Caminho[]; bloquear: boolean;
  ativo: boolean;                                      // false: não aceita gesto (pausa, pronto)
  pronto: boolean; festa: boolean; reduzido: boolean;  // pronto: rejunte escuro; festa: a animação de 1,6 s
  ultima: number;                                      // de onde o rejunte corre
  dica: MarcasDaDica | null; selecao: Selecao | null;
  aoSelecionar(s: Selecao | null): void;
  aoRiscar(caminhos: readonly Caminho[], ultima: number): void; // ao soltar, só se mudou
  aoContar(s: Situacao, riscando: boolean): void;      // a cada mudança durante o gesto
  aoTocarPronto(): void;                               // um toque pula a festa
}
// componentes/Miniatura.tsx — <Miniatura n={7} solucao={…} rotulo="…" />
// componentes/Simbolo.tsx — <Simbolo cor={3} /> a peça da cor, em SVG quadrado
```

CSS: classes começam com `cn-`; os tokens de cor (`--c0`…, `--casa`, `--chao`…) usam `light-dark()`, e o tema vem de `data-tema` na raiz `.cn`.

## 4. Etapas

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | Motor: gerador, cérebro, desafio do dia, dica | 100% coberto; nota igual girando e espelhando; teste "foto"; toda fase se resolve só com dicas |
| 2 | Gesto e tabuleiro | As 15 regras do gesto e os movimentos ao acaso passam; cores conferidas por teste |
| 3 | Partida, save, estatísticas, preferências, fábrica e som | Save estragado não quebra; plano B dá a mesma fase que o Worker |
| 4 | Telas | As 12 do design, com o "voltar" de cada uma |
| 5 | Revisão independente | Defeitos confirmados corrigidos |
| 6 | Conferência no navegador | Partidas completas, dois temas, 360 px, sem internet, e os outros jogos abrindo |
| 7 | Deploy | **Só depois** de o outro jogo em construção terminar e entrar no `main` |

**Situação em 22/12/2026:** as 7 etapas estão prontas e o jogo está no ar, publicado junto com o Letras. `PRIMEIRO_DIA`
(`motor/desafio.ts`) é o dia do lançamento.

Só o celular real confirma: a sensação do toque, os sons, a vibração, o leitor de tela e a fluidez.
