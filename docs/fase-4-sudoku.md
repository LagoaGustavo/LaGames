# Fase 4 — Sudoku (plano de construção)

> Complementa o estudo ([jogos/sudoku-estudo.md](jogos/sudoku-estudo.md)) e o design
> ([jogos/sudoku-design.md](jogos/sudoku-design.md)), os dois aprovados pelo dono. Aqui fica o
> **como construir**, em etapas pequenas, cada uma com o seu "pronto quando". O detalhe técnico
> (módulos, formato do estado, Worker, testes, metas) está na seção 7 do design e não se repete.
> Base do motor: o protótipo em [../prototipos/sudoku/](../prototipos/sudoku/).
> Status: 🟡 **as 12 etapas construídas e revisadas (sem commit)**; falta o que só o dono faz:
> medir na Bancada (Android simples e iPhone no Safari), o teste de mão e uma partida em celular
> real (sons, vibração, barra de status). Revisão final com 5 lentes: 4 bugs de toque/texto
> corrigidos; teste de ponta a ponta no navegador (Sudoku, Papelito e Mural) sem erros; 427 testes.
> Histórico por etapa abaixo.
> **Etapas 1 a 3 prontas** (motor em `src/games/sudoku/motor/`, sem
> commit): 238 testes no `npm test`, cobertura de 100% no motor (`npm run cobertura`), rodada
> longa (`SUDOKU_LONGO=1`) com 5.000 puzzles conferidos e 500 de cada nível. Gerar no PC: média
> de 0,3 ms (Fácil) a 24 ms (Difícil, o mais caro; p99 ~100 ms). Estimado no celular (×5): o
> p99 do Difícil fica perto da meta de 500 ms — a etapa 4 (Bancada) decide. **Próximo: etapa 4.**
> **Etapa 9 feita (sem commit):** abertura definitiva, escolha do nível, preparando, Como jogar,
> Config enxuta, estatísticas (`estatisticas.ts`), puzzle do dia na abertura, vitória e
> desistência completas, ícone no `Manifesto` (Sudoku e Papelito) e `carregar` sempre ligado: o
> Sudoku saiu do "Em breve"; a Bancada segue no link discreto com `?bancada`.
> **Etapa 10 feita (sem commit):** `kit.corDaBarra` no shell (`src/shell/barra.ts`; o
> `Hospedeiro` devolve a cor ao fechar), papel creme na barra no tema claro; `som.ts` (vozes da
> 5.6, sessão `ambient`, rajada e teto), vibração da 5.7; `roteiro.ts` (+ teste) liga cada
> jogada aos sons, à vibração e às animações (`efeitos.ts`: ondas, pulso, clarão, o que sai da
> casa); "Folha concluída" com pular; movimento reduzido pelo sistema ou pela Config.
> Verificação: a vibração do sino final não dispara depois de sair; o foco perdido no fim vai
> para o botão principal do cartão; segurar tecla só escurece no reduzido; a ordem das caixas
> não estica em 320×600; testes de `barra.ts`.
> **Etapa 11 feita (sem commit):** grade ARIA (`role="grid"`, 9 `row` de 9 `gridcell`; as caixas
> viraram só desenho por baixo, com `subgrid`), só a casa ativa no Tab, setas movem seleção e
> foco, rótulo por casa ("Linha 3, coluna 5, caixa 2: 7, dado" / "vazia, anotações 1 4 9");
> região `aria-live` escondida que fala cada jogada, conflito, unidade e número completos (não no
> modo Nunca), dica, pausa e vitória (`anuncios.ts` + teste); toque duplo do TalkBack (click sem
> ponteiro) seleciona casa e tecla; foco nunca fica perdido (pausa, folha de ajuda, faixa de
> [10], troca de tela, cartão final); tabuleiro inerte na pausa; anel de foco na casa;
> contraste conferido por script (pior texto 4,59; anel sobre a capa em papel). Como jogar com
> foco no título a cada cartão; avisos de primeira vez de [2] (segurar, anotações, esgotou,
> impresso) uma vez na vida (`preferencias.avisos`), somem no próximo toque. Verificado no
> navegador: árvore de acessibilidade e um Fácil inteiro só pelo teclado.
> Na verificação: Espaço num botão focado (Dica, tecla) é do botão, não liga o lápis; as
> ferramentas usam `aria-disabled` (o Apagar e o último Desfazer não soltam o foco na página);
> quem tinha o foco e sumiu (Refazer, "Desligar o pincel") devolve o foco à casa ativa (`foco.ts` + teste).
> **Próximo: etapa 12** (falta o teste com TalkBack num Android de verdade).

## 1. O que entra

Sudoku clássico 9×9, **um celular, um jogador, 100% offline**:

- 5 níveis (Fácil, Médio, Difícil, Especialista, Mestre) pela técnica mais difícil exigida.
- Puzzles gerados no próprio celular, num Web Worker, com 1 de reserva por nível.
- **Puzzle do dia** igual em todos os celulares, com **nível sorteado** pela data.
- Destaques (cruz e caixa, números iguais em negrito, foco do número ao segurar a tecla),
  anotações, número esgotado bloqueado, dica em 3 degraus que ensina a técnica.
- Aba Config enxuta (estudo 6.10), estatísticas por nível, recorde só sem ajudas.
- Identidade "Caderno" (claro e escuro), sons calmos sintetizados, celebração única no fim.
- Logo 1, "Casa azul", no card do catálogo e na abertura.

**Fica para depois da v1:** anotação canto/centro e cores, arrastar para selecionar várias
células, área "Aprender as técnicas", sequência diária, modo deitado/tablet (design [19]).

## 2. Decisões técnicas (design, seção 12)

Todas seguem a recomendação do design:

| # | Decisão |
|---|---|
| 16 | **Motor de som:** copiar o mínimo do Papelito para `src/games/sudoku/som.ts` (o do Papelito não muda); extrair para `src/core/` quando um 3º jogo precisar |
| 17 | **"Voltar" do celular:** `kit.aoVoltar` em todas as telas do jogo menos a abertura (o que ele faz em cada tela está na seção 10 do design); o comentário "Use só durante a partida" de `kit.aoVoltar` em `src/core/jogo.ts` é atualizado |
| 18 | **Barra de status:** serviço novo e pequeno do kit, `kit.corDaBarra(cor)` (detalhe abaixo) |
| 19 | **`light-dark()`** no CSS, conferido nos aparelhos de teste antes da etapa 10; se falhar, dois blocos de tokens |
| 20 | **`@vitest/coverage-v8`** como dependência de desenvolvimento, para medir 100% no motor |
| 21 | **Tela "Bancada"** escondida (`?bancada`), para medir qualquer celular depois do deploy |
| 22 | **Atkinson Hyperlegible Next** em todo o jogo (Nunito de reserva), se as anotações de 10 px passarem no teste de mão |

**Dependências novas** (só estas): `@vitest/coverage-v8` (desenvolvimento, etapa 1) e o pacote
da fonte, `@fontsource-variable/atkinson-hyperlegible-next` (etapa 6).

**Mudanças no LaGames (shell).** Pequenas, servem a todos os jogos e entram na etapa em que o
Sudoku precisa delas:

| Mudança | Arquivos | Etapa |
|---|---|---|
| **Jogo escondido atrás do `?bancada`:** hoje, jogo sem `carregar` no `manifest.ts` aparece como "Em breve" e não abre. Até a etapa 9, o manifesto do Sudoku só declara `carregar` quando o endereço tem `?bancada`; na etapa 9 o `carregar` passa a valer sempre. O shell não muda | `src/games/sudoku/manifest.ts` | 4 → 9 |
| **`kit.aoVoltar` fora da partida:** o código já permite (chamar de novo só troca a função); muda o comentário | `src/core/jogo.ts` | 6 e 9 |
| **Ícone no cartão do jogo:** campo opcional no `Manifesto` (o SVG do logo, importado no `manifest.ts`); sem ele, continua o emoji. Aparece no card do catálogo, no "Continuar partida" e na apresentação do jogo ("Em breve" e "Um celular ou vários?"). O Papelito ganha o seu logo (pendência da Fase 2, seção 7) | `src/core/jogo.ts`, `src/shell/Catalogo.tsx`, `src/shell/AbrirJogo.tsx`, `src/games/papelito/manifest.ts` | 9 |
| **`kit.corDaBarra(cor)`:** troca o `<meta name="theme-color">` e devolve a função que põe de volta a cor do LaGames. O `Hospedeiro` também devolve ao fechar o jogo, se o jogo esquecer. Os dois lugares que montam o kit ganham o serviço: `kitUmAparelho` e a sala (`TelaDaSala.tsx`). Conferir com o app instalado no Android e no iPhone | `src/core/jogo.ts`, `src/shell/` | 10 |

## 3. Etapas

Cada etapa termina com build e testes verdes. O `npm test` fica rápido (o deploy roda os
testes); as **rodadas longas** (milhares de puzzles) rodam à mão com `SUDOKU_LONGO=1`. As etapas
1 a 4 não têm tela de jogo, só a Bancada: são o motor e a medição no celular real, que decide se
o plano "gerar na hora" se confirma.

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | **Motor base** (`motor/`): geometria, aleatório com semente, contar soluções, gerador com simetria; medidor de cobertura | Testes passando; a mesma semente dá sempre o mesmo puzzle |
| 2 | **Avaliador com Passo** (o "cérebro" que resolve como uma pessoa, um passo explicado por vez): técnicas na ordem por nível, "último que falta", cadeias de até 6 células | Modo conferência (cada passo conferido contra a solução) em 5.000 puzzles, na rodada longa, sem nenhum passo errado; até 2× o tempo do protótipo |
| 3 | **Níveis e puzzle do dia:** critérios de cada nível, `ALGORITMO = 1`, sorteio do nível do dia, teste "foto" (guarda o puzzle de algumas datas e quebra se ele mudar sem querer) | Os 5 níveis saem para 500 sementes cada (rodada longa); as datas do teste "foto" cobrem os 5 níveis |
| 4 | **Web Worker** (um ajudante que gera o puzzle em segundo plano, sem travar a tela; não é o Worker do servidor das salas), fábrica, estoque e **Bancada**; `?bancada` no manifesto → deploy e **medição num Android simples e num iPhone** | Números anotados no design (7.9); "gerar na hora" confirmado ou plano B do estudo (banco pequeno) |
| 5 | **Regras e consultas** da partida (estado, ações, desfazer, save, estados visuais) | `regras.test` e `consultas.test` completos |
| 6 | **Tela jogável mínima:** tabuleiro, teclado, seleção com cruz e iguais, lápis, apagar, desfazer, pausa, "voltar", tokens básicos e a fonte Atkinson (para o teste de mão das anotações de 10 px, decisão 22) | Um Fácil inteiro no celular, fechado no meio e retomado igual |
| 7 | **Foco do número e pincel, conflitos, "Mostrar erros", esgotados, vitória e cartão** | Os dois jeitos de jogar funcionam juntos |
| 8 | **Dica em 3 degraus**, textos, "Verificar agora", voltar ao último ponto certo | Pedir dica em qualquer ponto de um Mestre sempre responde |
| 9 | **Config, estatísticas, puzzle do dia, abertura, escolha do nível**, `kit.aoVoltar` nessas telas, logo e ícone no catálogo; `carregar` sempre ligado (o Sudoku deixa de ser "Em breve") | Recorde só sem ajudas; o puzzle do dia (e o nível sorteado) igual em 2 celulares |
| 10 | **Identidade completa:** fonte em todo o jogo, temas claro/escuro, barra de status (`kit.corDaBarra`), sons, vibração, celebrações, movimento reduzido | Checklist da seção 5 do design |
| 11 | **Acessibilidade e primeira vez:** grade ARIA, avisos falados, "Como jogar", simulador de daltonismo | Um Fácil resolvido com o leitor de tela (TalkBack) |
| 12 | **Revisão de código (multi-agente) e teste em celular real** | Critérios da seção 4 |

**Deploy no meio do caminho:** a etapa 4 já vai para o ar, para medir nos celulares de
verdade, sem que ninguém veja o jogo pela metade:

- **Endereço normal:** o Sudoku continua "Em breve" no catálogo, como hoje.
- **Endereço com `?bancada`** (o endereço do LaGames seguido de `/?bancada`): o Sudoku abre. Na
  etapa 4 ele é só a Bancada; das etapas 6 a 8, abre o jogo em construção, com um link discreto
  para a Bancada. É também o jeito de testar no celular entre uma etapa e outra.
- **No iPhone, medir no Safari:** o app instalado sempre abre no endereço inicial, sem o
  `?bancada`.
- **Na etapa 9** o jogo abre para todos; a Bancada continua escondida atrás do `?bancada`.

## 4. Pronto quando

Os critérios da seção 7.11 do design, resumidos:

- Um puzzle de **cada nível**, do zero à vitória, num celular real, sem travar o toque.
- Fechar o app no meio e voltar com tudo igual (tempo pausado, desfazer funcionando).
- O **mesmo puzzle do dia** (e o mesmo nível sorteado) em 2 celulares diferentes.
- A Bancada dentro das metas (gerar em até 500 ms em 99 de cada 100 puzzles do nível mais
  caro) nos 2 celulares.
- **Modo avião:** o jogo inteiro funciona, inclusive gerar puzzles.
- Digitar rápido sem perder toque nem embolar som; a onda de uma linha completa nunca segura a
  próxima seleção. Num Android simples, ondas suaves e vibração que não vira zumbido.
- Sons por cima da música de outro app sem pausá-la; mudo com a chave de silêncio do iPhone.
- Movimento reduzido respeitado; uma partida inteira de olhos fechados sem nenhum som irritante.
- `npm test` verde, motor com 100% de cobertura, testes do Sudoku em menos de 10 s.

## 5. Riscos principais

Os riscos técnicos completos estão no design (7.12). Os que podem mudar o plano:

| Risco | Plano |
|---|---|
| **Gerar no celular ser lento** (o tempo no celular nunca foi medido, só estimado) | Etapa 4 mede antes de qualquer tela; se estourar, banco pequeno gerado pelo nosso próprio motor |
| **Puzzle do dia diferente entre celulares** | Só sorteio com semente, nada de relógio no motor, `ALGORITMO` na semente, teste "foto" |
| **Avaliador com bug** (eliminar o número certo) | Modo conferência em milhares de puzzles, rodando sempre |
| **Dica que não acha passo** num tabuleiro parcial | Teste em centenas de tabuleiros parciais; plano B "revelar" com texto honesto |

## 6. O que fica com o dono

Nada para decidir agora. O dono entra em quatro momentos:

| Quando | O quê |
|---|---|
| Fim da etapa 4 | Abrir a Bancada (`?bancada`) num Android simples e num iPhone e mandar os números. Se gerar estiver lento, decidir o banco pequeno |
| Etapa 6 | Teste de mão num celular de 360 px: anotações de 10 px na Atkinson (decisão 22), teclas de 35 px, anel + negrito + fundo nos iguais num tabuleiro cheio |
| Antes da etapa 10 | Conferir se os celulares de teste aceitam `light-dark()` (iOS 17.5+, Chrome 123+; decisão 19) |
| Etapa 12 | A partida em celular real com os critérios da seção 4: cores das capas, sons de ouvido, música de outro app tocando |
