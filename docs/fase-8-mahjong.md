# Fase 8 — Mahjong

> **O que é:** o plano da construção. As regras estão no [estudo](jogos/mahjong-estudo.md); o visual, as telas e os textos, no
> [design](jogos/mahjong-design.md).
>
> **Status (24/12/2026):** a **versão 1** está no ar desde 24/12/2026. O dono a jogou e pediu mudanças, listadas na seção 10 do design.
> A **versão 2** está construída e **NÃO foi publicada ainda**.
> **Feito na 2:** espaço de 4 lugares, sem níveis e sem aviso de sem saída, 24 formações, próxima mesa na hora, montagem com som, relevo, save v2.
> **Conferido na 2:** 2604 testes do projeto passando, com 100% de cobertura no que ela mede; 261 partidas do formato antigo convertidas sem
> diferença; no app compilado, com toque simulado, partidas até o folheto, espaço cheio, save e desafios antigos, em 320 × 568 e 360 × 780.
> **Prazo:** precisa ir ao ar antes de 26/12/2026, quando começa o sorteio novo. Nesse dia, quem abrir a versão antiga joga outro desafio.
> **Falta:** a autorização do dono para publicar, a rodada longa dos testes (`MAHJONG_LONGO=1`) e jogar em celular real. Ninguém ouviu os sons
> novos, e nada foi testado com leitor de tela, Safari ou Firefox.
> Aceito como está: quem pede dica num desafio, troca por outro e volta começa sem a marca de ajuda. Só engana a própria pessoa.

## 1. O que entra

Paciência de peças, sozinho, num celular, sem internet: 24 formações em 2 tamanhos, espaço de 4 lugares, jogo livre, desafio do dia (e os
passados), dica, desfazer, embaralhar, próxima mesa na hora, folhetos e estatísticas.

**Fora desta fase:** salas, compartilhar o folheto, mesas de 104 peças, sequência de dias.

## 2. Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| 1 | Tudo em `src/games/mahjong/`; fora dela, só `vitest.config.ts` e a linha da fase em `docs/PLANO.md` | Nenhum outro jogo muda |
| 2 | O motor vem de `prototipos/mahjong/`, já medido; vira TypeScript sem mudar as contas, nem quantas vezes ou em que ordem o sorteio é chamado. Achada a mesa, a mesma sequência embaralha a lista de 0 a 35, e o desenho `d` vira o que caiu na posição `d` | As medidas do estudo continuam valendo |
| 3 | Duas contas independentes dizem se há saída: por emparelhamentos (a do jogo) e por jogadas (só nos testes) | Uma confere a outra. No app, a do jogo agora só serve à dica e à leitura do save |
| 4 | A mesa é sorteada num Worker, com reserva de 1 por tamanho e a do dia; plano B na própria tela | A próxima mesa abre na hora. Um desafio antigo leva até 0,3 s no PC, e mais no celular |
| 5 | O teto é de sorteios (200), nunca de tempo; depois, a mesa mais perto da faixa | O desafio sai igual em qualquer celular |
| 6 | No motor, só conta de inteiro e as quatro operações; nada de seno, potência, `Math.hypot`, `Date` ou ordenação sem desempate | Igual em qualquer navegador |
| 7 | Cada versão do sorteio guarda as próprias listas (tamanhos, níveis, formações, faixas, jogador simulado, quantos desenhos). `versaoDe(data)` olha uma tabela de datas e nunca falha: antes da primeira linha, vale a 1. Versão nova começa pelo menos 30 dias depois de publicada; a 2 é a exceção (decisão 14). Formação publicada nunca muda: mudou, ganha outro id, e a antiga continua no código | Mudar o jogo não muda desafio antigo |
| 8 | A cada jogada, o SVG muda só as peças que mudaram, fora do React | O dedo não espera |
| 9 | O folheto guarda os ids dos desenhos, na ordem | A lista de 36 nunca muda de ordem. Desenho trocado vai para uma lista de aposentados, que continua no código. Id desconhecido vira um carimbo liso |
| 10 | O som usa `src/core/som`, sem mudar nada nele | Já testado |
| 11 | Sem derrota: o espaço devolve a peça sempre, e mesa nova tem cada desenho 2 vezes | A ordem com que a mesa foi feita continua valendo para o que restou |
| 12 | `medio` e `dificil` continuam nos dados, mas não na tela nem no sorteio novo | Folhetos, saves e os desafios de 24 e 25/12/2026 ainda os usam |
| 13 | O save passa a `v: 2`, com uma peça por jogada; o `v: 1` é convertido ao ler. A história continua `v: 1` | O dono já tem progresso |
| 14 | A versão 2 do sorteio vale desde 2026-12-26, 2 dias depois do lançamento | O jogo acabou de sair e o pedido é do dono. Esperar 30 dias daria um mês de desafios com níveis |

## 3. Contratos entre os módulos

`motor/` não conhece tela, relógio nem acaso. Lugares são índices na formação; desenhos são índices de 0 a 35 em `desenhos/`.

```ts
// motor/geometria.ts (de base.mjs)
export interface Lugar { x: number; y: number; z: number }                 // em meias peças
export interface Formacao { id: string; nome: string; tamanho: Tamanho; n: number; pos: readonly Lugar[]; /* vizinhos já calculados */ }
//   `acima` e `cobertos` olham todas as camadas: a peça devolvida pode ficar sobre um buraco. `abaixo`, só a camada que a apoia
export type Tamanho = 'curta' | 'media';
export type Resta = Uint8Array;                                            // 1 = ainda na mesa
export function livre(f: Formacao, resta: Resta, i: number): boolean;
export function livres(f: Formacao, resta: Resta): number[];
export function pares(f: Formacao, resta: Resta, faces: readonly number[]): [number, number][];
// motor/formacoes.ts: as 24; FORMACOES_DA_V1 (8) e FORMACOES_DA_V2 (24)
// motor/niveis.ts: Nivel = 'facil' | 'medio' | 'dificil', VERSOES [{ versao, desde, tamanhos, niveis, formacoes, faixas... }], ALGORITMO = 2
// motor/saida.ts (de motor.mjs)
export function temSaida(f, faces, resta): { tem: boolean | null; ordem: readonly [number, number][] };
export function rumoAoPar(f, faces, resta, espaco, lugares): number | null; // sem par à mão: a primeira jogada até um. Só para a dica
export function rearranjar(f, faces, resta, sorteio): { faces: number[]; resta: Resta };
// motor/gerador.ts
export interface Mesa { formacao: string; faces: readonly number[] }
export interface Busca { tentar(): Mesa | null }           // um sorteio por chamada; no 200º devolve a mais perto da faixa
export function criarBusca(f: Formacao, nivel: Nivel, sorteio: () => number, versao: number, teto?: number): Busca;
export function terminarBusca(b: Busca): Mesa;             // para o Worker e os testes; na tela, um sorteio por tique
// motor/desafio.ts: PRIMEIRO_DIA, versaoDe(data), sementeDoDia = hash32(`mahjong-diario:${versao}:${data}`),
//   sorteioDoDia(data): { formacao, nivel }, criarBuscaDoDia(data). A data local vem de src/core/data.ts

// toque.ts (de tela.mjs), puro: encaixar(f, area), sob(...), escolher(...), quemPrende(...), DEGRAU; folga de 14 px, ou 5 sobre uma presa.
//   repetido(antes, agora, limite): o segundo toque de um toque duplo; DUPLO na mesa, DUPLO_NO_ESPACO no espaço

// regras.ts, no contrato RegrasOnline (partida-local.ts)
export const ESPACOS = 4;
export type Origem = 'livre' | 'diario';
export interface MesaPronta { formacao: string; nivel: Nivel; semente: number; algoritmo: number; faces: readonly number[]; data?: string }
export interface EstadoDoMahjong {
  v: 2; id: string; origem: Origem; data: string | null; formacao: string; nivel: Nivel; semente: number; algoritmo: number;
  /** Um trecho por arrumação. O primeiro é a mesa nova; Embaralhar acrescenta outro. O último é o que está em jogo. */
  trechos: readonly { faces: readonly number[]; resta: string; jogadas: readonly number[] }[];
  //   jogadas: i pegou a peça do lugar i; ~i (negativo) devolveu a do lugar i
  recomeco: { trechos: EstadoDoMahjong['trechos']; dicas: number; rearranjos: number; tempo: number } | null;
  tempo: { acumulado: number; desde: number | null };
  dicas: number; rearranjos: number; ajudada: boolean;
  fim: { em: number; tempo: number } | null;
}
export type AcaoDoMahjong =
  | { tipo: 'pegar'; i: number } | { tipo: 'devolver'; i: number }
  | { tipo: 'rearranjar'; semente: number }                  // Embaralhar, a qualquer hora
  | { tipo: 'desfazer' | 'recomecar' | 'dica' | 'pausar' | 'continuar' };
export interface MesaDeAgora { formacao: Formacao; faces: readonly number[]; resta: Resta; espaco: readonly number[] }  // mesaDe(estado)
//   espaco: os lugares das peças guardadas, na ordem em que entraram; `resta` já não as conta
export type Toque = 'par' | 'guarda' | 'cheio' | 'presa';                    // oQueFaz(mesa, i)
export interface DicaDoMahjong { mesa: readonly number[]; espaco: number }   // dicaDe(estado); null: só embaralhar ajuda
export interface SaveDoMahjong { v: 2; ativa: Origem; livre?: EstadoDoMahjong; diario?: EstadoDoMahjong }
// lerSave, guardarPartida, tirarPartida, pausarAoAbrir, tempoDe, formatarTempo, resumoDoSave: como no Connect

// historia.ts: folhetos e estatísticas numa chave só, `lagames:mahjong:historia`
//   { v: 1, marcas, dias: Record<data, Folheto>, livres: Folheto[] (12 últimos), contadas: string[] }
//   Folheto { id, origem, data | null, em, formacao, tamanho, nivel, desenhos: string[] (ids), tempo, dicas, rearranjos }
//   marcas: por tamanho e nível { limpas, melhor | null }; melhor só se `ajudada` for false
//   registrarFim(historia, estado): relê o guardado, não conta id repetido, não troca o primeiro folheto de um dia
// preferencias.ts: tema, destacar, som, vibracao, mostrarTempo, movimento, ultimoTamanho ('sortida' | Tamanho), veterano
//   A versão 1 gravava 'curta' sem ninguém escolher: vinda dela, vira 'sortida'
// fabrica.ts: pedir(tamanho), pedirFormacao(id), pedirDoDia(data), repor(tamanho | 'sortida'), encerrar()
//   Pedido livre ao Worker: { formacao, semente }, sorteados na fábrica; o nível é sempre 'facil'. A reserva guarda as 3 últimas
//   formações entregues de cada tamanho, e a mesa sorteada não as repete. Quando o dia vira, a tela chama repor().
//   A reserva do dia só serve se a versão for versaoDe(data); a do livre, se for a mais nova
// componentes/Mesa.tsx: avisa aoPegar(i) e aoTocarPresa(i). Não decide se a peça cabe: quem pergunta a oQueFaz é a Partida
//   controle: focar(), balancar(lugares), proxima('jogada' | 'onda' | 'seca' | 'montar')
// componentes/Espaco.tsx: avisa aoDevolver(i); controle: negar(), caixa(k) e o que a Mesa usa para animar o voo
// componentes/tempos.ts: TEMPOS, a duração de cada movimento. O som se acerta por ele. som.montar(quantas, duracaoMs) é o teclado
```

**Regras do estado:**

- `faces` tem -1 nos lugares vazios. A mesa e o espaço de agora não são guardados: saem da conta das jogadas. No espaço nunca há duas iguais.
- Desfazer tira a última jogada do último trecho; se ele não tem jogada e não é o primeiro, sai o trecho inteiro. Os rearranjos contados não
  diminuem. O folheto junta os desenhos de todos os trechos.
- Embaralhar devolve as do espaço e abre um trecho novo, com saída. Peça que ficaria no ar desce até ter apoio. Conta como ajuda.
- Recomeçar sem nenhuma jogada e com um só trecho não faz nada. A primeira jogada depois põe `recomeco` em null; a dica, não. Ao desfazer o
  Recomeçar, as dicas do meio somam às de antes. `ajudada` nunca volta a false.
- `dicaDe` tenta primeiro o par que esvazia o espaço e, em mesa antiga, só o que mantém a saída. Sem par à mão, diz qual devolver ou pegar.
- O tempo corre só com a partida à vista: para com pausa, Config, Como jogar, fim ou app escondido.
- `lerSave` converte o `v: 1` (cada par [a, b] vira pegar a e pegar b) e confere: formação conhecida; `faces` do tamanho certo, de 0 a 35 (ou -1 onde não há peça); `resta` só com 0 e 1; cada desenho com 2
  ou 4 peças em cada trecho; primeiro trecho com a mesa cheia; cada jogada refeita pela regra; cada trecho novo com os desenhos que sobraram do
  anterior; o mesmo em `recomeco`. Mesa já limpa é descartada; trecho que começa sem saída também.
- Primeiro a história é gravada; só depois a partida sai do save.
- Duas abas: vale o save do aparelho. Cada aba sabe quando gravou o que conhece; se o instante mudou, foi outra. Ela confere quando a outra
  avisa e ao voltar para a tela, antes de religar o relógio. `compararComFora` diz se a partida aberta segue, mudou (reabre na pausa) ou saiu
  (vai para a abertura). Aba escondida não grava.
- Save (`v` maior que 2) ou história (`v` maior que 1) de um app mais novo: não se apaga nem se grava por cima.

CSS com prefixo `mj-`; tema por `data-tema` na raiz `.mj`. Chaves de armazenamento `lagames:mahjong:*`.

## 4. Etapas

**Versão 2.** Feita em 5 frentes ao mesmo tempo (regras, formações e sorteio, mesa e espaço, partida e som, fluxo e telas), depois juntada e
conferida no app compilado. Falta publicar, **só com a autorização do dono**.

**Versão 1,** no ar em 24/12/2026. O que a tabela diz de níveis, aviso, voltar e Travou saiu na versão 2.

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
| Toque rápido acerta a folha que acabou de abrir | Folhas, telas e a partida que acabaram de abrir ignoram toques nos primeiros 0,4 s (o leitor de tela também espera, porque o clique dele é igual ao do dedo); o teclado funciona na hora. Nas perguntas (trocar a partida, jogar um dia), cada toque recusado recomeça a espera |
| Armazenamento do celular cheio | A partida segue na tela, mas não fica guardada, e o jogo não avisa. Fica para depois, para todos os jogos juntos |
| Aparelho com a versão 1 aberta em 26/12/2026 joga outro desafio | Publicar a 2 antes desse dia |
| Progresso da versão 1 se perder | O save é convertido, e história e preferências continuam lidas. Conferido com partidas feitas pelo código antigo |
| Sons novos sem ninguém ouvir | Só foram medidos; ouvir num celular depois de publicar |
