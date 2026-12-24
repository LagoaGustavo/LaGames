# Fase 9 — Ciranda

> **Status (24/12/2026):** NO AR desde 24/12/2026, com autorização do dono. Falta jogar em celular real.
>
> - **Pronto:** o jogo inteiro, ligado para todos (`carregar`). 240 testes, motor e regras com 100% de cobertura.
> - **Testado com toque real no Edge do PC:** partidas inteiras (arrastar, tocar, só dicas), teclado, voltar do celular, duas abas, armazenamento cheio e bloqueado, relógio errado,
>   e as medidas de 320 × 568 a 600 × 960 com letra de 100%, 130% e 200%. No app compilado: de ponta a ponta nos dois temas, sem internet, e os outros jogos abrindo.
> - **No site de verdade (toque simulado):** desafio do dia, jogo livre e partida sem internet, em 320 × 568 claro e 360 × 780 escuro; teclado; e a abertura dos outros jogos.
> - **Revisado:** duas revisões independentes (13 pontos) e três rodadas de aceite do coordenador (8, 12 e 4 pontos); todos corrigidos.
> - **Fica para depois:** Pausa e a casa da dica, tocadas com um dedo ainda na roda.
> - **Primeiro desafio:** 24/12/2026 (`PRIMEIRO_DIA`, em `motor/desafio.ts`). `pedidas-v1.ts` e o gerador estão congelados (design 9.2).
> - **Só no celular de verdade:** som de ouvido, vibração, TalkBack, velocidade, Safari.
> - **Mudou o plano:** saíram as 32 rodas em que caberia um insulto ou uma palavra proibida; dois "voltar" seguidos sem toque ficam como limite do app (design 4.2).
>
> **O que é:** o plano da construção. As regras e as telas estão no [design](jogos/cruzadinha-design.md); o porquê, no
> [estudo](jogos/cruzadinha-estudo.md). O id é `cruzadinha`; o nome na tela, Ciranda.

## 1. O que entra

Letras em círculo, arrastar ou tocar, cruzadinha gerada na hora, sozinho, num celular, sem internet: 5 a 7 letras, 3 a 12 palavras, jogo
livre, desafio do dia (e os passados), dica livre, extras, Meus dias.

**Fora desta fase:** sala, corrida, tempo, sequência de dias, compartilhar.

## 2. Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| 1 | Tudo em `src/games/cruzadinha/` e `ferramentas/cruzadinha/`; fora delas, só as linhas da Ciranda em `vitest.config.ts`, `docs/PLANO.md`, `README.md` e `.gitignore` | Nenhum outro jogo muda |
| 2 | O gerador roda na tela, sem Worker | ~5 ms por partida no PC, e o primeiro uso inteiro em ~25 ms |
| 3 | A palavra é procurada num mapa de todas as reconhecidas, montado uma vez, com o app parado na abertura | Não existe lista por roda para ficar errada |
| 4 | Reconhecidas e pedidas em arquivos `.ts` separados; pedidas, rodas e caladas congeladas em `pedidas-v1.ts` | O desafio de um dia nunca muda (design 9.2) |
| 5 | As regras são uma função pura: estado + ação → estado + o que aconteceu | A tela só desenha o que aconteceu; testável sem tela |
| 6 | A grade, a roda e o traço são atualizados direto no DOM, fora do React; o resto é React | O dedo não espera |
| 7 | O estado só vai para o celular depois da primeira palavra, extra ou dica | Continuar nunca aparece com "0 de 6" |
| 8 | Som pelo motor comum (`src/core/som`), sem mudar nada nele | Já usado no Truco e no Connect |

## 3. Contratos entre os módulos

`motor/` não conhece tela, relógio nem acaso (teste de pureza, como no Connect). Já escrito: `sorteio.ts`, `letras.ts`, `grade.ts`, `acervo.ts`, `gerador.ts`,
`desafio.ts`, `livre.ts`.

```ts
// palavras.ts — liga os dados ao motor; tudo preguiçoso, uma vez só
export function acervo(): Acervo;                                    // a versão mais nova: jogo livre
export function acervoDoDia(data: string): Acervo;                   // a versão que vale naquela data
export type Achado = { tipo: 'nada' } | { tipo: 'calada' } | { tipo: 'extra'; mostra: string }; // mostra: "avó/avô"
export function procurar(k: string): Achado;                         // k = letras da roda, sem acento
export function aquecer(): void;                                     // monta o mapa antes de precisar

// gesto.ts — puro; posições em px a partir do centro da roda
export type Ponto = readonly [number, number];
export function centros(n: number, raio: number): Ponto[];
export function areas(n: number, raio: number): { anel: number; miolo: number };
export interface Gesto { traco: readonly number[]; /* + o que o gesto precisa lembrar */ }
export function comecar(cs, area, ponto): Gesto;                     // traco [] = encostou no vazio
export function mover(g: Gesto, ponto: Ponto): Gesto;
export function candidata(g: Gesto): number;                         // −1 = nenhuma
export function soltar(g: Gesto): readonly number[];
export function toque(g: Gesto): number;                             // soltou sem ligar: a letra tocada, ou −1
export function outroDedo(g: Gesto): 'ignorar' | 'passarAVez';       // dois polegares

// regras.ts — o estado da partida
export interface Partida {
  v: 1; id: string; tipo: 'livre' | 'dia'; data: string | null; letras: Letras; quantas: number;
  grade: Grade; ordem: string;                                       // a ordem atual da roda
  achadas: readonly string[]; abertas: readonly number[];            // palavras prontas; casas abertas por dica
  extras: readonly string[]; dicas: number; pronta: boolean;
}
export type Acao = { tipo: 'enviar'; k: string } | { tipo: 'dica'; casa: number } | { tipo: 'misturar'; ordem: string };
export type Efeito =
  | { tipo: 'nada' | 'curta' | 'calada' } | { tipo: 'desconhecida'; k: string }
  | { tipo: 'acerto'; palavra: PalavraNaGrade; junto: readonly string[]; fim: boolean }
  | { tipo: 'repetida'; palavra: PalavraNaGrade } | { tipo: 'extra' | 'extraRepetida'; mostra: string }
  | { tipo: 'dica'; casa: number; letra: string; junto: readonly string[]; fim: boolean } | { tipo: 'misturou' };
export function aplicar(p: Partida, a: Acao, procurar: (k: string) => Achado): { partida: Partida; efeito: Efeito };
export function novaDoDia(d: Desafio, id: string): Partida; export function novaLivre(l: Livre, id: string): Partida;
export function casasCheias(p: Partida): ReadonlySet<number>;        // das achadas e das dicas
export function mexida(p: Partida): boolean;                         // já tem palavra, extra ou dica
// o que fica guardado em kit.save
export interface Guardado { v: 1; ativa: 'livre' | 'dia'; livre?: Partida; dia?: Partida }
export function lerGuardado(dados: unknown): { guardado: Guardado | null; descartou: boolean };
export function guardar(g: Guardado | null, p: Partida): Guardado | null; export function tirar(g, p): Guardado | null; // só se for a mesma partida
export function resumo(g: Guardado): string;                         // "Desafio do dia · 3 de 8 palavras"

// historico.ts — chave lagames:cruzadinha:historico
export interface DiaFeito { grade: string; extras: readonly string[]; dicas: number }
export interface Historico { v: 1; cirandas: number; palavras: number; extras: number; dias: Record<string, DiaFeito>; contadas: readonly string[] }
export function registrar(h: Historico, p: Partida): Historico;      // o mesmo objeto se já contou, ou se o dia já estava feito
// memoria.ts — chave lagames:cruzadinha:memoria — o que o jogo livre lembra (motor/livre.ts)
// preferencias.ts — tema, som, vibracao, movimento, veterano, letras, quantas — chave lagames:cruzadinha:preferencias
// festa.ts — puro: tempos e lugares do voo das letras, do pulo da grade e das flores
// anuncios.ts — puro: o que o leitor de tela ouve; textos.ts — o nome do jogo e todos os textos da tela

// mesa.ts — a grade, a palavra, os dois botões e a roda, em DOM direto; telas/Partida.tsx a hospeda
export function criarMesa(raiz: HTMLElement, o: {
  partida: Partida; reduzido: boolean;
  aoMudar(p: Partida): void;                                         // a cada ação; com `pronta`, conta e tira do save NA HORA
  aoTerminar(): void;                                                // depois da festa: só mostra o cartão
}): Mesa;
export interface Mesa { cobrir(sim: boolean): void; reduzir(sim: boolean): void; voltar(): boolean; encerrar(): void } // voltar: true = resolveu
```

Classes CSS começam com `cz-`. As cores são as do design, com `light-dark()`; o tema vem de `data-tema` na raiz `.cz`.

## 4. Etapas

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | Listas e motor | 100% coberto; conferente independente em milhares de partidas; nenhuma roda forma insulto; "foto" de datas com grade e ordem |
| 2 | Gesto | Entra e sai do vazio; as medidas do estudo se repetem; 100% coberto |
| 3 | Regras, guardar, histórico, memória, preferências | Estragado não quebra; dia não soma duas vezes; duas abas não se apagam |
| 4 | Mesa, festa e som | O dedo nunca espera; tela muda de altura no meio do traço; toque logo após arrasto rápido |
| 5 | Outras telas | As do design, com o "voltar" de cada uma |
| 6 | Duas revisões independentes | Defeitos confirmados corrigidos |
| 7 | App compilado, no navegador | Partidas inteiras, dois temas, 320 × 568 e 360 × 780, 130%, sem internet, outros jogos abrindo |
| 8 | Publicar | Só com as três autorizações do dono e a vez na fila, depois do Mahjong |

## 5. Riscos

| Risco | O que segura |
|---|---|
| Dia mudar depois de publicado | Lista congelada, versão do gerador na semente e teste "foto" |
| Contagem de uso ir para o repositório público | Não é gravada; as listas saem em ordem alfabética, e há conferência antes do commit |
| Toque real diferente do simulado | Só o celular mostra; fica dito no relato final |
