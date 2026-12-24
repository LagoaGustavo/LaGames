# Fase 8 — Mahjong

> **O que é:** o plano da construção. As regras estão no [estudo](jogos/mahjong-estudo.md); o visual, as telas e os textos, no
> [design](jogos/mahjong-design.md).
>
> **Status (23/12/2026):** etapas 1 a 6 prontas (251 testes): revisado, corrigido e jogado de ponta a ponta no app compilado, também sem
> internet. O jogo já abre sem `?bancada`. O coordenador testou e aprovou; os dois consertos que ele pediu estão feitos. Falta a 7, a publicação. Nada testado em celular real, e ninguém ouviu os sons.
> Aceito como está: quem pede dica num desafio, troca por outro e volta começa sem a marca de ajuda. Só engana a própria pessoa.
> Telas aprovadas pelo chat coordenador, por delegação do dono. Commit, push e deploy dependem do dono.
> Fila: a Ciranda publica primeiro. Antes de publicar o Mahjong, trazer a `main` com ela e testar tudo junto. Ela mexe em `.gitignore`,
> `README.md`, `docs/PLANO.md` e `vitest.config.ts`. O chat coordenador avisa quando ela estiver no ar.

## 1. O que entra

Paciência de peças, sozinho, num celular, sem internet: 8 formações em 2 tamanhos, 3 níveis, jogo livre, desafio do dia (e os passados), aviso na
hora em que não dá mais para terminar, voltar, rearranjar, dica, folhetos e estatísticas.

**Fora desta fase:** salas, compartilhar o folheto, mesas de 104 peças, sequência de dias.

## 2. Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| 1 | Tudo em `src/games/mahjong/`; fora dela, só `vitest.config.ts` e a linha da fase em `docs/PLANO.md` | Nenhum outro jogo muda |
| 2 | O motor vem de `prototipos/mahjong/`, já medido; vira TypeScript sem mudar as contas, nem quantas vezes ou em que ordem o sorteio é chamado. Achada a mesa, a mesma sequência embaralha a lista de 0 a 35, e o desenho `d` vira o que caiu na posição `d` | As medidas do estudo continuam valendo |
| 3 | Duas contas independentes dizem se há saída: por emparelhamentos (a do jogo) e por jogadas (só nos testes) | Uma confere a outra |
| 4 | A mesa é sorteada num Worker, com reserva de 1 por tamanho e nível e a do dia; plano B na própria tela | Até 0,3 s no PC; o celular é mais lento |
| 5 | O teto é de sorteios (200), nunca de tempo; depois, a mesa mais perto da faixa | O desafio sai igual em qualquer celular |
| 6 | No motor, só conta de inteiro e as quatro operações; nada de seno, potência, `Math.hypot`, `Date` ou ordenação sem desempate | Igual em qualquer navegador |
| 7 | Cada versão do sorteio guarda as próprias listas (formações, faixas, jogador simulado, quantos desenhos). `versaoDe(data)` olha uma tabela de datas e nunca falha: antes da primeira linha, vale a 1. Versão nova começa pelo menos 30 dias depois de publicada. Formação publicada nunca muda: mudou, ganha outro id, e a antiga continua no código | Mudar o jogo não muda desafio antigo |
| 8 | A cada jogada, o SVG muda só as peças que mudaram, fora do React | O dedo não espera |
| 9 | O folheto guarda os ids dos desenhos, na ordem | A lista de 36 nunca muda de ordem. Desenho trocado vai para uma lista de aposentados, que continua no código. Id desconhecido vira um carimbo liso |
| 10 | O som usa `src/core/som`, sem mudar nada nele | Já testado |

## 3. Contratos entre os módulos

`motor/` não conhece tela, relógio nem acaso. Lugares são índices na formação; desenhos são índices de 0 a 35 em `desenhos/`.

```ts
// motor/geometria.ts (de base.mjs)
export interface Lugar { x: number; y: number; z: number }                 // em meias peças
export interface Formacao { id: string; nome: string; tamanho: Tamanho; n: number; pos: readonly Lugar[]; /* vizinhos já calculados */ }
export type Tamanho = 'curta' | 'media';
export type Resta = Uint8Array;                                            // 1 = ainda na mesa
export function livre(f: Formacao, resta: Resta, i: number): boolean;
export function livres(f: Formacao, resta: Resta): number[];
export function pares(f: Formacao, resta: Resta, faces: readonly number[]): [number, number][];
// motor/formacoes.ts: as 8, por versão. motor/niveis.ts: Nivel = 'facil' | 'medio' | 'dificil', faixas, ALGORITMO e VERSOES [{ versao, desde }]
// motor/saida.ts (de motor.mjs)
export function temSaida(f, faces, resta): { tem: boolean | null; ordem: readonly [number, number][] };
export function ateOndeDava(f, faces, resta, jogadas): number;             // quantas jogadas ficam
export function rearranjar(f, faces, resta, sorteio): { faces: number[]; resta: Resta };
// motor/gerador.ts
export interface Mesa { formacao: string; faces: readonly number[] }
export interface Busca { tentar(): Mesa | null }           // um sorteio por chamada; no 200º devolve a mais perto da faixa
export function criarBusca(f: Formacao, nivel: Nivel, sorteio: () => number, versao: number, teto?: number): Busca;
export function terminarBusca(b: Busca): Mesa;             // para o Worker e os testes; na tela, um sorteio por tique
// motor/desafio.ts: PRIMEIRO_DIA, versaoDe(data), sementeDoDia = hash32(`mahjong-diario:${versao}:${data}`),
//   sorteioDoDia(data): { formacao, nivel }, criarBuscaDoDia(data). A data local vem de src/core/data.ts

// toque.ts (de tela.mjs), puro: encaixar(f, area), escolher(...), escolherPar(...), folga de 14 px

// regras.ts, no contrato RegrasOnline (partida-local.ts)
export type Origem = 'livre' | 'diario';
export interface MesaPronta { formacao: string; nivel: Nivel; semente: number; algoritmo: number; faces: readonly number[]; data?: string }
export interface EstadoDoMahjong {
  v: 1; id: string; origem: Origem; data: string | null; formacao: string; nivel: Nivel; semente: number; algoritmo: number;
  /** Um trecho por arrumação. O primeiro é a mesa nova; Rearranjar acrescenta outro. O último é o que está em jogo. */
  trechos: readonly { faces: readonly number[]; resta: string; jogadas: readonly (readonly [number, number])[] }[];
  recomeco: { trechos: EstadoDoMahjong['trechos']; dicas: number; rearranjos: number; tempo: number } | null;
  tempo: { acumulado: number; desde: number | null };
  dicas: number; rearranjos: number; ajudada: boolean;
  fim: { em: number; tempo: number } | null;
}
export type AcaoDoMahjong =
  | { tipo: 'tirar'; a: number; b: number } | { tipo: 'desfazer'; quantas?: number }
  | { tipo: 'rearranjar'; semente: number }                  // só com a mesa travada
  | { tipo: 'recomecar' | 'dica' | 'pausar' | 'continuar' };
export interface SaveDoMahjong { v: 1; ativa: Origem; livre?: EstadoDoMahjong; diario?: EstadoDoMahjong }
// lerSave, guardarPartida, tirarPartida, pausarAoAbrir, tempoDe, formatarTempo, resumoDoSave: como no Connect

// historia.ts: folhetos e estatísticas numa chave só, `lagames:mahjong:historia`
//   { v: 1, marcas, dias: Record<data, Folheto>, livres: Folheto[] (12 últimos), contadas: string[] }
//   Folheto { id, origem, data | null, em, formacao, tamanho, nivel, desenhos: string[] (ids), tempo, dicas, rearranjos }
//   marcas: por tamanho e nível { limpas, melhor | null }; melhor só se `ajudada` for false
//   registrarFim(historia, estado): relê o guardado, não conta id repetido, não troca o primeiro folheto de um dia
// preferencias.ts: tema, avisar, destacar, som, vibracao, mostrarTempo, movimento, ultimoTamanho, ultimoNivel, veterano
// fabrica.ts: pedir(tamanho, nivel), pedirDoDia(data), repor(), encerrar(); como a do Connect
//   Pedido livre ao Worker: { formacao, nivel, semente }, sorteados na fábrica. A reserva guarda a última formação entregue de cada
//   tamanho: se a mesa pronta for igual à última, fica para depois e outra é feita na hora. Quando o dia vira, a tela chama repor().
//   A reserva do dia só serve se a versão for versaoDe(data); a do livre, se for a mais nova
// componentes/Mesa.tsx: recebe formação, faces, resta, escolhida, dica, destacar, ativo; avisa aoTirar(a, b)
```

**Regras do estado:**

- `faces` tem -1 nos lugares vazios. Desfazer tira a última jogada do último trecho; se ele não tem jogada e não é o primeiro, sai o trecho
  inteiro. Os rearranjos contados não diminuem. "Voltar N" conta só dentro do último trecho, que sempre começa com saída. O folheto junta os
  desenhos de todos os trechos.
- Recomeçar sem nenhuma jogada e com um só trecho não faz nada. A primeira jogada depois põe `recomeco` em null; a dica, não. Ao desfazer o
  Recomeçar, as dicas do meio somam às de antes. `ajudada` nunca volta a false.
- `ateOndeDava` só é chamada quando `temSaida` deu `false`. `null` ("não sei") não vira aviso, e aí a dica mostra um par livre qualquer. A dica
  só conta quando mostra um par. A conta roda depois de a peça começar a sair, e também ao abrir, continuar e desfazer.
- O tempo corre só com a partida à vista: para com pausa, Config, Como jogar, folha Travou, fim ou app escondido.
- `lerSave` confere: formação conhecida; `faces` do tamanho certo, de 0 a 35 (ou -1 onde não há peça); `resta` só com 0 e 1; cada desenho com 2
  ou 4 peças em cada trecho; primeiro trecho com a mesa cheia; cada jogada refeita pela regra; cada trecho novo com os desenhos que sobraram do
  anterior; o mesmo em `recomeco`. Mesa já limpa é descartada; mesa travada é válida e abre com a folha Travou.
- Primeiro a história é gravada; só depois a partida sai do save.
- Duas abas: vale o save do aparelho. Cada aba sabe quando gravou o que conhece; se o instante mudou, foi outra. Ela confere quando a outra
  avisa e ao voltar para a tela, antes de religar o relógio. `compararComFora` diz se a partida aberta segue, mudou (reabre na pausa) ou saiu
  (vai para a abertura). Aba escondida não grava.
- Save ou história de um app mais novo (`v` maior): não se apaga nem se grava por cima.

CSS com prefixo `mj-`; tema por `data-tema` na raiz `.mj`. Chaves de armazenamento `lagames:mahjong:*`.

## 4. Etapas

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | Motor: geometria, formações, saída, gerador, níveis, desafio | 100% coberto; as duas contas concordam em milhares de mesas; mesmas mesas do protótipo para a mesma semente; teste "foto" do desafio; Fácil nunca trava. A conta por jogadas fica em `provas/`, fora do app. Para cobrir tudo: limites são parâmetros, e há duas formações de mentira. As mesas do protótipo entram como lista colada no teste; nada importa de `prototipos/` |
| 2 | Toque, regras, save, folhetos, estatísticas, preferências, fábrica e som | Save estragado não quebra; duas abas não se apagam; plano B dá a mesma mesa que o Worker; toque com 95% ou mais de acerto |
| 3 | Mesa jogável e partida: escolher, par, aviso, voltar, travou, rearranjar, dica, pausa | Dá para jogar o próximo par durante a animação; a mesa nunca muda de lugar; mesmas correções já feitas no protótipo |
| 4 | Mesa limpa, folheto e as outras telas | As 13 do design, com o "voltar" de cada uma; toque pula a festa |
| 5 | Duas revisões independentes e correção | Defeitos provados e corrigidos |
| 6 | App compilado, de ponta a ponta | Partidas completas nos dois temas, 320 e 360 px, sem internet, fechar e retomar, e os outros jogos abrindo |
| 7 | Publicação | **Só com a autorização do dono**, e na vez deste chat |

No `npm test`, os testes do Mahjong levam até uns 5 s; a rodada grande só com `MAHJONG_LONGO=1`, à mão, antes de publicar.

## 5. Riscos

| Risco | O que fazemos |
|---|---|
| Celular lento ao sortear um dia passado, que não tem reserva | Worker, "Arrumando a mesa…" com Cancelar, e teto de sorteios |
| Desafio diferente entre navegadores | Decisão 6, teste "foto" e conferência no navegador contra o Node |
| Virada da meia-noite com a tela aberta | A partida guarda a própria data; a abertura relê o dia ao voltar para a tela |
| Data errada no celular | Dia futuro sem folheto não abre. Folheto com data futura é lido e guardado como os outros: ignorar na leitura o apagaria na gravação |
| Toque rápido acerta a folha que acabou de abrir | Folhas e telas que acabaram de abrir ignoram toques nos primeiros 0,4 s (o leitor de tela também espera, porque o clique dele é igual ao do dedo); o teclado funciona na hora. Nas perguntas (trocar a partida, jogar um dia), cada toque recusado recomeça a espera |
| Armazenamento do celular cheio | A partida segue na tela, mas não fica guardada, e o jogo não avisa. Fica para depois, para todos os jogos juntos |
| Níveis medidos só com jogador simulado | Dito no design; dá para criar uma versão nova depois |
